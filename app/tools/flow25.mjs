// Rodada 1.7 (BRIEF-TRECHO-CONTINUAR.md) — Trecho: dica, saída com dois toques e "Limpar" que mostra onde parou.
// SÓ com AVDP_DATA_DIR numa cópia do banco (projeta numa janela de teste).
//  T1: a dica de seleção aparece com o trecho, some com × e some sozinha no 3º trecho.
//  T2: último slide do trecho + 1 toque fica (aviso); 2º toque vai ao resto do parágrafo; depois, ao parágrafo seguinte,
//      sem pular nem repetir texto; o rodapé da continuação é o do parágrafo (§ nas mensagens).
//  T3: trecho que termina no fim do parágrafo vai direto ao seguinte.
//  T4: "Limpar" mostra "parou aqui" no lugar certo, → continua dali num toque só e ← volta ao trecho.
//  T5: o mesmo nas Eras (rodapé com pág.).
//  T6: Bíblia: dica, dois toques no fim do trecho, "parou aqui" depois do Limpar e → seguindo num toque.
// Uso: node tools/cdp.mjs tools/flow25.mjs <pasta-de-prints>
export default async ({ main, shot }) => {
  const results = []
  const check = (name, ok, info = '') => {
    results.push(ok)
    console.log(`${ok ? 'OK ' : 'FALHOU'} ${name}${info ? ` — ${info}` : ''}`)
  }
  const sleep = (ms) => main.waitForTimeout(ms)
  const inv = (c, a = {}) => main.evaluate(([c, a]) => window.__TAURI_INTERNALS__.invoke(c, a), [c, a])
  await main.waitForFunction(() => window.__avdp && window.__avdpMsg && window.__avdpBible && document.querySelector('.tabs'), null, { timeout: 60000 })
  await main.setViewportSize({ width: 1366, height: 768 }).catch(() => {})
  const norm = (s) => s.replace(/\s+/g, ' ').trim()
  const live = () =>
    main.evaluate(() => {
      const s = window.__avdp.getState()
      const sl = s.live?.slides[s.liveIndex]
      return { key: s.live?.key ?? '', i: s.liveIndex, n: s.live?.slides.length ?? 0, text: sl?.text ?? '', footer: sl?.footer ?? '', stops: s.live?.ref.stops ?? null }
    })
  const step = (d) => main.evaluate((d) => window.__avdp.getState().step(d), d)
  const toLast = () => main.evaluate(() => { const s = window.__avdp.getState(); s.project(s.live, s.live.slides.length - 1) })
  const aviso = () => main.evaluate(() => ({ bar: document.querySelector('.trecho-fim')?.textContent ?? '', next: document.querySelector('.live-panel .next-text')?.textContent ?? '' }))
  const clickLimpar = () => main.evaluate(() => [...document.querySelectorAll('.trecho-bar button, .banner.sel button')].find((b) => b.textContent.trim() === 'Limpar')?.click())
  // seleção pela API do navegador + o mesmo mousedown/mouseup do arrasto (pontas exatas, sem depender de pixel)
  const selectIn = (seq, a, b) =>
    main.evaluate(
      ([seq, a, b]) => {
        const row = document.querySelector(`.reader-body [data-seq="${seq}"]`)
        row.scrollIntoView({ block: 'center' })
        const t = document.createTreeWalker(row.querySelector('p:not(.cmp)'), NodeFilter.SHOW_TEXT).nextNode()
        const body = document.querySelector('.reader-body')
        body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, detail: 1 }))
        window.getSelection().setBaseAndExtent(t, a, t, b === 'end' ? t.length : b)
        body.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, detail: 1 }))
      },
      [seq, a, b],
    )
  /** Parágrafo com texto bastante para um pedaço no meio e um resto de 2+ slides, e um parágrafo depois dele. */
  const pickPara = () =>
    main.evaluate(() => {
      const ps = window.__avdpMsg.getState().paras
      const i = ps.findIndex((p, k) => k > 0 && k + 1 < ps.length && p.text.length > 700 && !p.text.slice(0, 200).includes('\n'))
      return i < 0 ? null : { seq: ps[i].seq, num: ps[i].num, text: ps[i].text, next: { seq: ps[i + 1].seq, text: ps[i + 1].text } }
    })
  /** Começo do slide no ar no item da mensagem inteira, para o parágrafo `seq` (o que o divisor normal faz). */
  const wholeAt = (seq) =>
    main.evaluate((seq) => {
      const m = window.__avdpMsg.getState()
      const it = window.__avdp.getState().item
      return { key: it?.key ?? '', idx: m.slideIndexOf(seq), footer: it?.slides[m.slideIndexOf(seq)]?.footer ?? '' }
    }, seq)
  const wordEnd = (t, o) => {
    while (o < t.length && /[\p{L}\p{N}]/u.test(t[o])) o++
    return o
  }

  /** T2–T4 numa mensagem aberta (mensagens normais e Eras). */
  const exitChecks = async (tag, footerRe) => {
    const P = await pickPara()
    if (!P) return check(`${tag}: há parágrafo longo para o teste`, false)
    await main.evaluate(() => document.querySelector('.trecho-bar') && [...document.querySelectorAll('.trecho-bar button')].find((b) => /Limpar|Cancelar/.test(b.textContent))?.click())
    // T2: pedaço no meio do parágrafo (palavras inteiras), com resto depois
    const a = P.text.indexOf(' ', 40) + 1
    const b = P.text.indexOf(' ', 200)
    await selectIn(P.seq, a, b)
    await sleep(250)
    await main.evaluate(() => document.querySelector('.trecho-bar button.primary')?.click())
    await sleep(250)
    let L = await live()
    check(`${tag} T2: o trecho foi ao ar`, L.key.includes(':trecho:'), L.key)
    await toLast()
    const trechoKey = L.key
    await main.evaluate(() => document.activeElement?.blur())
    await main.keyboard.press('ArrowRight')
    await sleep(200)
    L = await live()
    const av = await aviso()
    check(`${tag} T2: 1º → no último slide do trecho fica e avisa`, L.key === trechoKey && L.i === L.n - 1 && av.bar === 'Fim do trecho · → de novo continua' && av.next === av.bar, `${L.i + 1}/${L.n} · barra "${av.bar}" · ao vivo "${av.next}"`)
    if (tag === 'Mensagens') await shot('trecho-fim-aviso')
    await main.click('.live-nav button:last-child')
    await sleep(250)
    L = await live()
    const end = wordEnd(P.text, b)
    const rest = norm(P.text.slice(end))
    check(`${tag} T2: 2º toque vai ao resto do parágrafo, sem repetir o pedaço`, L.key.includes(':parte:') && L.i === 0 && rest.startsWith(norm(L.text).slice(0, 40)), `"${norm(L.text).slice(0, 40)}…"`)
    const W = await wholeAt(P.seq)
    check(`${tag} T2: rodapé da continuação = o do parágrafo`, L.footer === W.footer && footerRe.test(L.footer), L.footer)
    // percorre a continuação: o texto dela é o resto inteiro, e o toque seguinte cai no 1º slide do parágrafo seguinte
    let seen = norm(L.text)
    for (let k = 0; k < 80; k++) {
      await step(1)
      await sleep(60)
      const x = await live()
      if (!x.key.includes(':parte:')) {
        L = x
        break
      }
      seen += ' ' + norm(x.text)
    }
    const N = await wholeAt(P.next.seq)
    check(`${tag} T2: a continuação passa o resto inteiro e segue no parágrafo seguinte`, seen === rest && L.key === N.key && L.i === N.idx && norm(P.next.text).startsWith(norm(L.text).slice(0, 30)), `resto ${rest.length} car. visto ${seen.length} · ao vivo ${L.key.split(':').slice(0, 3).join(':')} slide ${L.i}`)

    // T3: trecho até o fim do parágrafo: o 2º toque vai direto ao seguinte
    await clickLimpar()
    await selectIn(P.seq, a, 'end')
    await sleep(250)
    await main.evaluate(() => document.querySelector('.trecho-bar button.primary')?.click())
    await sleep(200)
    await toLast()
    await step(1)
    await step(1)
    await sleep(200)
    L = await live()
    check(`${tag} T3: trecho até o fim do parágrafo vai direto ao seguinte`, L.key === N.key && L.i === N.idx, `${L.key.split(':').slice(0, 3).join(':')} slide ${L.i} (esperado ${N.idx})`)

    // T4: "Limpar" com o trecho no ar: "parou aqui" no fim do slide no ar; → continua num toque; ← volta ao trecho
    await clickLimpar()
    const b2 = P.text.indexOf(' ', 90)
    await selectIn(P.seq, a, b2)
    await sleep(250)
    await main.evaluate(() => document.querySelector('.trecho-bar button.primary')?.click())
    await sleep(200)
    await toLast()
    L = await live()
    const tKey = L.key
    const stop = L.stops?.[L.i]
    await clickLimpar()
    await sleep(300)
    const mk = await main.evaluate((seq) => {
      const row = document.querySelector(`.reader-body [data-seq="${seq}"]`)
      return { here: !!row?.querySelector('.stop-here'), read: row?.querySelector('.read')?.textContent ?? '', bar: !!document.querySelector('.trecho-bar'), vis: (() => { const r = row?.querySelector('.stop-here')?.getBoundingClientRect(); const b = document.querySelector('.reader-body').getBoundingClientRect(); return !!r && r.top >= b.top && r.bottom <= b.bottom })() }
    }, P.seq)
    check(`${tag} T4: "Limpar" mostra "parou aqui" no fim do slide no ar, à vista`, mk.here && mk.vis && !mk.bar && stop?.[0] === P.seq && mk.read === P.text.slice(0, stop[1]), `parou no car. ${stop?.[1]} · esmaecido ${mk.read.length} car.`)
    if (tag === 'Mensagens') await shot('trecho-parou-aqui')
    await step(1)
    await sleep(200)
    L = await live()
    check(`${tag} T4: depois do Limpar, → continua dali num toque`, L.key.includes(':parte:') && norm(P.text.slice(stop?.[1] ?? 0)).startsWith(norm(L.text).slice(0, 40)), `"${norm(L.text).slice(0, 40)}…"`)
    await step(-1)
    await sleep(200)
    L = await live()
    check(`${tag} T4: ← volta ao último slide do trecho`, L.key === tKey && L.i === L.n - 1, `${L.key.includes(':trecho:') ? 'trecho' : L.key} ${L.i + 1}/${L.n}`)
    await main.evaluate(() => window.__avdp.getState().endPresentation?.())
  }

  try {
    await main.evaluate(() => {
      const s = window.__avdp.getState()
      s.setModal(null)
      s.setTab('mensagens')
      s.saveSettings({ msgView: 'paragrafos', tipTrechoMsg: 0, tipTrechoBible: 0 })
    })
    const rows = (await inv('msg_list', { q: { only_with_text: true, only_multi: false, limit: 40, offset: 0 } })).rows
    let ok = false
    for (const m of rows) {
      await main.evaluate((id) => window.__avdpMsg.getState().open(id), m.id)
      await sleep(600)
      if (await pickPara()) {
        ok = true
        break
      }
    }
    check('abriu uma mensagem com parágrafo longo', ok)

    // T1: dica
    const P = await pickPara()
    await selectIn(P.seq, P.text.indexOf(' ', 40) + 1, P.text.indexOf(' ', 120))
    await sleep(300)
    let tip = await main.evaluate(() => document.querySelector('.trecho-bar .trecho-tip')?.textContent ?? '')
    check('T1: dica de seleção aparece na barra do Trecho', tip.includes('selecione com o mouse o pedaço que quer projetar'), tip)
    await shot('trecho-dica')
    await main.click('.trecho-bar .trecho-tip button')
    await sleep(200)
    tip = await main.evaluate(() => ({ el: !!document.querySelector('.trecho-bar .trecho-tip'), n: window.__avdp.getState().settings.tipTrechoMsg }))
    check('T1: × fecha a dica e ela fica lembrada', !tip.el && tip.n >= 3, JSON.stringify(tip))
    await main.evaluate(() => window.__avdp.getState().saveSettings({ tipTrechoMsg: 2 }))
    await clickLimpar()
    await selectIn(P.seq, P.text.indexOf(' ', 60) + 1, P.text.indexOf(' ', 150))
    await sleep(300)
    tip = await main.evaluate(() => ({ el: !!document.querySelector('.trecho-bar .trecho-tip'), n: window.__avdp.getState().settings.tipTrechoMsg }))
    check('T1: a dica some sozinha no 3º trecho', !tip.el && tip.n === 3, JSON.stringify(tip))

    // rodapé no modelo da cópia do banco: "§12" (padrão) ou "par. 12"
    await exitChecks('Mensagens', /(§|par\. )\d+/)

    // T5: Eras Completo (rodapé com a página)
    await main.evaluate(() => window.__avdpMsg.getState().open(-1))
    await main.waitForFunction(() => window.__avdpMsg.getState().paras.length > 1000, null, { timeout: 20000 })
    await sleep(800)
    await exitChecks('Eras', /pág\. \d+/)

    // T6: Bíblia
    await main.evaluate(() => {
      const s = window.__avdp.getState()
      s.setTab('biblia')
      window.__avdpBible.getState().go(46, 13, 1)
    })
    await main.waitForFunction(() => window.__avdpBible.getState().verses.length > 8 && !window.__avdpBible.getState().loading, null, { timeout: 20000 })
    await sleep(400)
    tip = await main.evaluate(() => document.querySelector('.trecho-tip.alone')?.textContent ?? '')
    check('Bíblia T1: dica de como escolher o trecho', tip.includes('Shift+clique'), tip)
    await main.evaluate(() => {
      const b = window.__avdpBible.getState()
      b.clearSel()
      b.pick(4, 'range')
      window.__avdpBible.setState({ anchor: 4 })
      window.__avdpBible.getState().pick(7, 'range')
    })
    await sleep(200)
    const sel = await main.evaluate(() => window.__avdpBible.getState().sel.join())
    await main.evaluate(() => window.__avdpBible.getState().projectSelection())
    await sleep(200)
    await toLast()
    let L = await live()
    const bKey = L.key
    await step(1)
    await sleep(200)
    L = await live()
    const bav = await aviso()
    check('Bíblia T2: 1º → no fim do trecho fica e avisa', sel === '4,5,6,7' && L.key === bKey && bav.bar === 'Fim do trecho · → de novo continua', `sel ${sel} · "${bav.bar}"`)
    await shot('trecho-biblia-aviso')
    await step(1)
    await sleep(300)
    L = await live()
    const v8 = await main.evaluate(() => window.__avdp.getState().live?.slides[window.__avdp.getState().liveIndex]?.ref?.verse)
    check('Bíblia T2: 2º toque segue no versículo 8', !L.key.includes(':sel:') && v8 === 8, `${L.footer} · v. ${v8}`)
    // Limpar com o trecho no ar: "parou aqui" no versículo no ar, → segue num toque
    await main.evaluate(() => {
      const b = window.__avdpBible.getState()
      b.clearSel()
      b.pick(4, 'range')
      window.__avdpBible.setState({ anchor: 4 })
      window.__avdpBible.getState().pick(5, 'range')
      window.__avdpBible.getState().projectSelection()
    })
    await sleep(200)
    await toLast()
    await clickLimpar()
    await sleep(300)
    const bm = await main.evaluate(() => ({ stop: document.querySelector('.verse-row .stop-here')?.closest('.verse-row')?.querySelector('.vnum')?.textContent ?? '', read: [...document.querySelectorAll('.verse-row.read .vnum')].map((e) => e.textContent).join() }))
    check('Bíblia T4: "Limpar" mostra "parou aqui" no versículo no ar e esmaece o lido', bm.stop === '5' && bm.read === '4', JSON.stringify(bm))
    await shot('trecho-biblia-parou-aqui')
    await step(1)
    await sleep(300)
    const v = await main.evaluate(() => window.__avdp.getState().live?.slides[window.__avdp.getState().liveIndex]?.ref?.verse)
    check('Bíblia T4: depois do Limpar, → segue no versículo 6 num toque', v === 6, `v. ${v}`)
    await main.evaluate(() => window.__avdp.getState().endPresentation?.())
  } catch (e) {
    check('flow25 sem erro', false, String(e).slice(0, 300))
  }
  const n = results.filter(Boolean).length
  console.log(`${n}/${results.length} verificações OK`)
}
