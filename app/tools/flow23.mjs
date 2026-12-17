// Rodada 1.7 (Eras por página, BRIEF-ERAS-PAGINA.md): nas Eras "60" vai para a página 60 e marca os blocos dela.
// SÓ com AVDP_DATA_DIR numa cópia do banco COMPLETO (as Eras com página do livro). Projeta um bloco e encerra no fim.
// Uso: node tools/cdp.mjs tools/flow23.mjs <pasta-de-prints>
export default async ({ main, shot }) => {
  const results = []
  const check = (name, ok, info = '') => {
    results.push(ok)
    console.log(`${ok ? 'OK ' : 'FALHOU'} ${name}${info ? ` — ${info}` : ''}`)
  }
  const sleep = (ms) => main.waitForTimeout(ms)
  const st = (fn, arg) => main.evaluate(fn, arg)
  const inv = (c, a = {}) => main.evaluate(([c, a]) => window.__TAURI_INTERNALS__.invoke(c, a), [c, a])
  await main.waitForFunction(() => window.__avdp && window.__avdpMsg && document.querySelector('.tabs'), null, { timeout: 60000 })
  const s0 = await st(() => {
    const s = window.__avdp.getState()
    s.setModal(null)
    return { tab: s.tab, view: s.settings.msgView }
  })
  const count = () => st(() => document.querySelector('.find-count')?.textContent ?? '')
  const pgRows = () =>
    st(() => {
      const body = document.querySelector('.reader-body')
      const rows = [...body.querySelectorAll('.para.pg')]
      const b = body.getBoundingClientRect()
      const r = rows[0]?.getBoundingClientRect()
      const paras = window.__avdpMsg.getState().paras
      return { n: rows.length, pages: [...new Set(rows.map((e) => paras.find((p) => p.seq === +e.dataset.seq)?.page))], firstVisible: !!r && r.top >= b.top - 1 && r.top < b.bottom - 40 }
    })
  const blocksOf = (page) => st((n) => window.__avdpMsg.getState().paras.filter((p) => p.page === n).length, page)
  const openCode = async (code) => {
    const g = (await inv('msg_list', { q: { filter: code, only_with_text: true, limit: 5, offset: 0, collection: 'eras' } })).rows.find((r) => r.code === code)
    await st((id) => window.__avdpMsg.getState().open(id), g.id)
    await main.waitForFunction((c) => window.__avdpMsg.getState().group?.code === c && document.querySelectorAll('.reader-body .para').length > 20, code, { timeout: 15000 })
    await sleep(300)
  }
  const find = async (q) => {
    await main.fill('.find-bar input', q)
    await sleep(450)
  }
  try {
    await st(() => {
      const s = window.__avdp.getState()
      s.setTab('mensagens')
      s.saveSettings({ msgView: 'paragrafos' })
    })
    await openCode('ERAS-03')
    const tab = await st(() => document.querySelector('.tr-tab.on small')?.textContent ?? '')
    check('etiqueta do capítulo: "Eras · pág. 51–89 · 139 blocos"', tab.includes('Eras · pág. 51–89 · 139 blocos'), tab)
    const ph = await st(() => document.querySelector('.find-bar input').placeholder)
    check('placeholder das Eras fala de página', /nº da página/.test(ph), ph)

    // "60" = página 60: 1º bloco dela no alto, grupo com todos os blocos da página
    const n60 = await blocksOf(60)
    await find('60')
    let g = await pgRows()
    let c = await count()
    check('"60" marca todos os blocos da pág. 60 como grupo', g.n === n60 && n60 > 1 && g.pages.length === 1 && g.pages[0] === 60, `${g.n} de ${n60} · ${JSON.stringify(g.pages)}`)
    check('o 1º bloco da pág. 60 fica à vista', g.firstVisible)
    check(`contador "pág. 60 · ${n60} blocos"`, c === `pág. 60 · ${n60} blocos`, c)
    const prev = await st(() => window.__avdp.getState().cursor)
    await shot('depois-eras-60')

    // ↑/↓ e Enter/Shift+Enter: página seguinte/anterior
    await main.press('.find-bar input', 'ArrowDown')
    await sleep(350)
    g = await pgRows()
    check('↓ vai para a pág. 61', g.pages[0] === 61 && /^pág\. 61 · /.test(await count()), await count())
    await main.press('.find-bar input', 'Shift+Enter')
    await sleep(350)
    check('Shift+Enter volta para a pág. 60', (await pgRows()).pages[0] === 60)
    check('a Prévia vai para o começo da página', (await st(() => window.__avdp.getState().cursor)) === prev)

    // variações e saídas
    for (const q of ['pág 60', 'pag. 60', 'p60']) {
      await find(q)
      check(`"${q}" também é a pág. 60`, (await count()).startsWith('pág. 60 · '), await count())
    }
    await find('§60')
    c = await count()
    const f60 = await st(() => {
      const s = window.__avdpMsg.getState()
      return s.paras.find((p) => p.seq === s.focusSeq)?.num
    })
    check('"§60" continua sendo o bloco 60 (sem grupo)', c === '1/1' && f60 === 60 && (await pgRows()).n === 0, `${c} · bloco ${f60}`)
    await find('84')
    c = await count()
    check('pág. sem bloco próprio (84) cai no bloco que continua nela', c === 'pág. 84 · no bloco da 83' && (await pgRows()).n === 1, c)
    await find('500')
    check('página que não existe: "O livro vai da pág. 1 à 340"', (await count()) === 'O livro vai da pág. 1 à 340', await count())

    // página de outro capítulo: diz onde está e abre já nela
    await find('30')
    await main.waitForSelector('.find-where', { timeout: 5000 }).catch(() => {})
    const w = await st(() => document.querySelector('.find-where')?.textContent ?? '')
    check('pág. 30 (outro capítulo) diz onde está e oferece Abrir', /pág\. 30 está em A Visão de Patmos/.test(w) && /Abrir/.test(w), w)
    await shot('depois-outro-capitulo')
    await main.click('.find-where button')
    await main.waitForFunction(() => window.__avdpMsg.getState().group?.code === 'ERAS-02', null, { timeout: 10000 })
    await sleep(600)
    g = await pgRows()
    check('Abrir leva ao ERAS-02 já na pág. 30, com o grupo marcado', g.pages[0] === 30 && g.n === (await blocksOf(30)) && g.firstVisible && (await count()).startsWith('pág. 30 · '), `${JSON.stringify(g)} · ${await count()}`)

    // Esc no campo: limpa, fica no campo, não mexe no telão
    await st(() => window.__avdp.getState().project(window.__avdp.getState().item, 0))
    await sleep(300)
    const k0 = await st(() => window.__avdp.getState().live?.key ?? null)
    await main.press('.find-bar input', 'Escape')
    await main.keyboard.press('Escape')
    await sleep(250)
    const esc = await st(() => ({ v: document.querySelector('.find-bar input').value, focus: document.activeElement === document.querySelector('.find-bar input'), live: window.__avdp.getState().live?.key ?? null }))
    check('Esc limpa a busca, o foco fica no campo e o telão continua', esc.v === '' && esc.focus && !!k0 && esc.live === k0, JSON.stringify(esc))
    await st(() => window.__avdp.getState().endPresentation())
    // clicar no campo escolhe o texto todo
    await find('77')
    await main.click('.reader-body .para >> nth=3')
    await main.click('.find-bar input')
    const sel = await st(() => {
      const i = document.querySelector('.find-bar input')
      return [i.selectionStart, i.selectionEnd, i.value.length]
    })
    check('clicar no campo escolhe o texto (digitar já substitui)', sel[0] === 0 && sel[1] === sel[2] && sel[2] > 0, JSON.stringify(sel))

    // atalho de fora: Ctrl+K "eras 120" e pesquisa de Mensagens "eras 200"
    await main.keyboard.press('Control+k')
    await main.waitForSelector('.palette', { timeout: 3000 })
    await main.fill('.palette-input input', 'eras 120')
    await main.waitForSelector('.palette-item', { timeout: 5000 })
    await shot('depois-ctrl-k')
    await main.keyboard.press('Enter')
    // desde o Eras Completo (BRIEF-ERAS-COMPLETO.md), "eras N" abre o livro inteiro na página
    await main.waitForFunction(() => window.__avdpMsg.getState().group?.id === -1, null, { timeout: 10000 })
    await sleep(900)
    check('Ctrl+K "eras 120" abre o livro completo na pág. 120', (await count()).startsWith('pág. 120 · ') && (await pgRows()).firstVisible, await count())
    await main.locator('.pane.left button', { hasText: 'Pesquisar' }).first().click()
    await sleep(200)
    await main.fill('.pane.left input.search', 'eras pág 200')
    await main.press('.pane.left input.search', 'Enter')
    await main.waitForFunction(() => window.__avdpMsg.getState().group?.id === -1 && document.querySelector('.find-bar input')?.value === '200', null, { timeout: 10000 })
    await sleep(900)
    check('pesquisa "eras pág 200" + Enter abre o livro completo na pág. 200', (await count()).startsWith('pág. 200 · '), await count())
    await main.fill('.pane.left input.search', '')

    // mensagem comum: número = parágrafo (nada muda)
    const list = (await inv('msg_list', { q: { only_with_text: true, limit: 60, offset: 0 } })).rows
    let opened = false
    for (const m of list) {
      if (m.code.startsWith('ERAS')) continue
      await st((id) => window.__avdpMsg.getState().open(id), m.id)
      await sleep(400)
      if (await st(() => window.__avdpMsg.getState().paras.some((p) => p.num === 60))) {
        opened = true
        break
      }
    }
    if (!opened) throw new Error('nenhuma mensagem comum com §60 na cópia')
    await find('60')
    const m60 = await st(() => {
      const s = window.__avdpMsg.getState()
      return { num: s.paras.find((p) => p.seq === s.focusSeq)?.num, pg: document.querySelectorAll('.para.pg').length, ph: document.querySelector('.find-bar input').placeholder }
    })
    check('mensagem comum: "60" continua sendo o parágrafo 60', (await count()) === '1/1' && m60.num === 60 && m60.pg === 0 && /§nº/.test(m60.ph), JSON.stringify(m60))
    await find('')
  } finally {
    await st((b) => {
      const s = window.__avdp.getState()
      s.setModal(null)
      s.endPresentation()
      s.saveSettings({ msgView: b.view })
      s.setTab(b.tab)
    }, s0)
  }
  console.log(`\n${results.filter(Boolean).length}/${results.length} verificações OK`)
}
