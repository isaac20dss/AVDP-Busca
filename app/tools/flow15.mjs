// Rodada 1.7, item C — Trecho e divisor de slides, no app real (SÓ com AVDP_DATA_DIR numa cópia do banco; nada vai
// para a TV: o trecho é projetado na janela escondida fora da tela).
//  1. Selecionar o texto com o mouse (arrastando, de um § a outro) vira o trecho sozinho, na palavra inteira.
//  2. A barra do trecho mostra a prévia: o texto de cada slide, na ordem; projetar o trecho manda esses slides.
//  3. Varredura: nenhum slide das mensagens começa com fechamento sozinho (`]`, `)`, `}`, `»`, aspas) — conta também
//     quantos começavam com o divisor antigo (HEAD), rodando os dois no Node com os mesmos parágrafos e o mesmo tamanho.
// Uso: node tools/cdp.mjs tools/flow15.mjs <pasta-de-prints> [arquivo slides.ts antigo para comparar]
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { chunkText } from '../src/lib/slides.ts'

export default async ({ main, shot }) => {
  const results = []
  const check = (name, ok, info = '') => {
    results.push(ok)
    console.log(`${ok ? 'OK ' : 'FALHOU'} ${name}${info ? ` — ${info}` : ''}`)
  }
  const sleep = (ms) => main.waitForTimeout(ms)
  const inv = (c, a = {}) => main.evaluate(([c, a]) => window.__TAURI_INTERNALS__.invoke(c, a), [c, a])
  await main.waitForFunction(() => window.__avdp && window.__avdpMsg && document.querySelector('.tabs'), null, { timeout: 60000 })
  const s0 = await main.evaluate(() => {
    const s = window.__avdp.getState()
    s.setModal(null)
    return { tab: s.tab, view: s.settings.msgView, open: s.projectionOpen }
  })
  try {
    await main.evaluate(() => {
      const s = window.__avdp.getState()
      s.setTab('mensagens')
      s.saveSettings({ msgView: 'paragrafos' })
    })
    // 1. seleção com o mouse
    const big = (await inv('msg_list', { q: { filter: '63-0324N', limit: 5, offset: 0 } })).rows[0]
    await main.evaluate((id) => window.__avdpMsg.getState().open(id), big.id)
    await main.waitForFunction(() => document.querySelectorAll('.reader-body .para p').length > 10, null, { timeout: 20000 })
    await sleep(500)
    // do meio da 2ª palavra do §(3º) até o meio de uma palavra do §(4º): arrasto de verdade com o mouse
    const pts = await main.evaluate(() => {
      const ps = [...document.querySelectorAll('.reader-body .para')].slice(2, 4)
      ps[0].scrollIntoView({ block: 'center' })
      const at = (el, wordIdx) => {
        const p = el.querySelector('p')
        const tn = document.createTreeWalker(p, NodeFilter.SHOW_TEXT).nextNode()
        const t = tn.textContent
        const words = [...t.matchAll(/\S+/g)]
        const w = words[Math.min(wordIdx, words.length - 1)]
        const r = document.createRange()
        r.setStart(tn, w.index + 1)
        r.setEnd(tn, w.index + 2)
        const b = r.getBoundingClientRect()
        return { x: b.left + 1, y: b.top + b.height / 2, word: w[0], seq: +el.dataset.seq }
      }
      return [at(ps[0], 1), at(ps[1], 3)]
    })
    await main.mouse.move(pts[0].x, pts[0].y)
    await main.mouse.down()
    await main.mouse.move((pts[0].x + pts[1].x) / 2, (pts[0].y + pts[1].y) / 2, { steps: 4 })
    await main.mouse.move(pts[1].x, pts[1].y, { steps: 4 })
    await main.mouse.up()
    await sleep(400)
    const bar = await main.evaluate(() => {
      const b = document.querySelector('.trecho-bar > span')
      const marked = [...document.querySelectorAll('.reader-body .trecho')].map((e) => e.textContent)
      return { bar: b?.textContent ?? '', marked, sel: String(window.getSelection()) }
    })
    const first = bar.marked[0] ?? ''
    const last = bar.marked[bar.marked.length - 1] ?? ''
    check(
      'Arrastar o mouse de um § a outro vira o trecho sozinho, na palavra inteira',
      bar.marked.length === 2 && first.startsWith(pts[0].word) && last.trimEnd().endsWith(pts[1].word) && bar.sel === '',
      `${bar.marked.length} pedaços; começa "${first.slice(0, 24)}…" termina "…${last.slice(-24)}" (palavras ${pts[0].word} / ${pts[1].word})`,
    )
    // 2. prévia
    const prev = await main.evaluate(() => [...document.querySelectorAll('.trecho-slides li .t')].map((e) => e.textContent))
    const nSlides = +(bar.bar.match(/(\d+) slides?/)?.[1] ?? -1)
    check('Prévia: um item por slide do trecho, com o texto', prev.length > 0 && prev.length === nSlides && prev.join(' ').startsWith(pts[0].word), `${prev.length} itens; barra diz ${nSlides}`)
    await shot('flow15-trecho-previa')
    await main.evaluate(() => window.__TAURI_INTERNALS__.invoke('capture_open'))
    await main.evaluate(() => window.__avdp.getState().setProjectionOpen(true))
    await main.click('.trecho-bar button.primary')
    await sleep(300)
    const live = await main.evaluate(() => window.__avdp.getState().live?.slides.map((s) => s.text))
    check('Projetar trecho manda exatamente os slides da prévia', JSON.stringify(live) === JSON.stringify(prev), `${live?.length} slides no ar`)
    await main.evaluate(() => window.__avdp.getState().endPresentation())
    // duplo clique numa palavra não vira trecho (continua "projetar daqui")
    await main.click('.trecho-bar button:not(.primary)')
    await sleep(200)
    const box = await main.evaluate(() => {
      const p = document.querySelectorAll('.reader-body .para p')[5]
      const r = p.getBoundingClientRect()
      return { x: r.left + 30, y: r.top + 8 }
    })
    await main.mouse.dblclick(box.x, box.y)
    await sleep(300)
    check('Duplo clique numa palavra não vira trecho', (await main.$$('.trecho-bar')).length === 0)
    await main.evaluate(() => window.__avdp.getState().endPresentation())

    // 3. varredura do divisor: mensagens com texto, parágrafos de verdade, tamanho de slide do tema
    const old = process.argv[4] ? await import(pathToFileURL(resolve(process.argv[4])).href) : null
    const size = await main.evaluate(async () => {
      const { chunkFor, mergeFor } = await import('/src/lib/fit.ts')
      return { chunk: chunkFor('message'), merge: mergeFor('message') }
    })
    // fechamento sozinho no começo do slide; a aspa reta só conta se há uma aberta antes no parágrafo
    const CLOSER = /^(?:[\])}»”’"][.,;:!?…]*)+(\s|$|[—–])/
    const lone = (c, k) => {
      const m = c[k].match(CLOSER)
      return !!m && (!m[0].includes('"') || c.slice(0, k).join(' ').split('"').length % 2 === 0)
    }
    const rows = (await inv('msg_list', { q: { filter: '', only_with_text: true, limit: 120, offset: 0 } })).rows
    let paras = 0
    let slides = 0
    let bad = 0
    let badOld = 0
    let example = ''
    for (const r of rows) {
      const g = await inv('msg_group', { id: r.id })
      const v = g.variants.find((x) => x.id === g.preferred_variant) ?? g.variants.find((x) => x.para_count > 0)
      if (!v) continue
      for (const p of await inv('msg_paragraphs', { variantId: v.id })) {
        paras++
        const now = chunkText(p.text, size.chunk)
        slides += now.length
        const nb = now.find((t, k) => k > 0 && lone(now, k))
        if (nb) {
          bad++
          console.log(`  ainda: ${g.code} §${p.num}: "…${now[now.indexOf(nb) - 1].slice(-40)}" | "${nb.slice(0, 40)}…"`)
        }
        if (old) {
          const was = old.chunkText(p.text, size.chunk)
          const b = was.find((t, k) => k > 0 && lone(was, k))
          if (b) {
            badOld++
            if (!example) example = `${g.code} §${p.num}: "…${was[was.indexOf(b) - 1].slice(-30)}" | "${b.slice(0, 30)}…"`
          }
        }
      }
    }
    check(
      'Varredura: nenhum slide começa com fechamento sozinho',
      bad === 0 && paras > 1000,
      `${rows.length} mensagens, ${paras} §, ${slides} slides (${size.chunk} letras/slide); agora ${bad}` + (old ? `; divisor antigo: ${badOld}${example ? ` (ex.: ${example})` : ''}` : ''),
    )
  } finally {
    await main.evaluate((o) => {
      const s = window.__avdp.getState()
      s.endPresentation()
      s.saveSettings({ msgView: o.view })
      s.setTab(o.tab)
    }, s0)
    if (!s0.open) {
      await inv('projection_close').catch(() => {})
      await main.evaluate(() => window.__avdp.getState().setProjectionOpen(false))
    }
  }
  const ok = results.filter(Boolean).length
  console.log(`\n${ok}/${results.length} verificações OK`)
}
