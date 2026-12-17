// Rodada 1.7 (noite, item 2) — Eras com "pág.", mensagens com o símbolo das Configurações, no app real
// (SÓ com AVDP_DATA_DIR numa cópia do banco; a projeção vai para a janela escondida fora da tela).
// Uso: node tools/cdp.mjs tools/flow17.mjs <pasta-de-prints> <zip de teste com um capítulo das Eras numerado "91-1">
export default async ({ main, shot }) => {
  const results = []
  const check = (name, ok, info = '') => {
    results.push(ok)
    console.log(`${ok ? 'OK ' : 'FALHOU'} ${name}${info ? ` — ${info}` : ''}`)
  }
  const sleep = (ms) => main.waitForTimeout(ms)
  const inv = (c, a = {}) => main.evaluate(([c, a]) => window.__TAURI_INTERNALS__.invoke(c, a), [c, a])
  await main.waitForFunction(() => window.__avdp && window.__avdpMsg && document.querySelector('.tabs'), null, { timeout: 60000 })
  const s0 = await main.evaluate(() => ({ tab: window.__avdp.getState().tab, footer: window.__avdp.getState().settings.msgFooter, open: window.__avdp.getState().projectionOpen }))
  const zip = process.argv[4]
  try {
    const before = await inv('msg_stats')
    const livro0 = before.by_source.find((x) => x[0] === 'livro')?.[1] ?? 0
    const rep = await inv('msg_import_books', { path: zip })
    const after = await inv('msg_stats')
    const livro1 = after.by_source.find((x) => x[0] === 'livro')?.[1] ?? 0
    check('Reimportar o capítulo põe a página sem duplicar', rep.eras_chapters === 1 && livro1 === livro0 && after.book_no_page === before.book_no_page - 1, `livro ${livro0}→${livro1}; sem página ${before.book_no_page}→${after.book_no_page}`)

    await main.evaluate(() => window.__avdp.getState().saveSettings({ msgFooter: '{codigo} · {titulo} · par. {num}' }))
    await main.evaluate(() => window.__avdp.getState().setTab('mensagens'))
    const g = (await inv('msg_list', { q: { filter: 'ERAS-03', limit: 5, offset: 0 } })).rows[0]
    await main.evaluate((id) => window.__avdpMsg.getState().open(id), g.id)
    await main.waitForFunction(() => document.querySelectorAll('.reader-body .para').length > 10, null, { timeout: 20000 })
    await sleep(400)
    const marks = await main.evaluate(() => [...document.querySelectorAll('.reader-body .pnum')].slice(0, 8).map((e) => e.textContent))
    check('Leitor das Eras: "pág." na margem, só onde a página começa', marks[0] === 'pág. 91' && marks[1] === '' && marks.includes('pág. 92'), JSON.stringify(marks))
    await shot('flow17-eras-leitor')
    await main.evaluate(() => window.__TAURI_INTERNALS__.invoke('capture_open'))
    await main.evaluate(() => window.__avdp.getState().setProjectionOpen(true))
    const eras = await main.evaluate(() => {
      const s = window.__avdp.getState()
      return { footer: s.item?.slides[2]?.footer, label: s.item?.slides[2]?.label }
    })
    check('Telão das Eras: rodapé e rótulo com "pág."', /· pág\. 91$/.test(eras.footer ?? '') && eras.label?.startsWith('pág. 91'), JSON.stringify(eras))
    const m = (await inv('msg_list', { q: { filter: '63-0324N', limit: 5, offset: 0 } })).rows[0]
    await main.evaluate((id) => window.__avdpMsg.getState().open(id), m.id)
    await main.waitForFunction(() => document.querySelectorAll('.reader-body .para').length > 10, null, { timeout: 20000 })
    await sleep(300)
    const msg = await main.evaluate(() => {
      const s = window.__avdp.getState()
      const sl = s.item?.slides.find((x) => /^§\d/.test(x.label))
      return { footer: sl?.footer, label: sl?.label, pnum: document.querySelectorAll('.reader-body .pnum')[3]?.textContent }
    })
    check('Mensagem comum: rodapé com o símbolo configurado ("par."), leitor com o número', /· par\. \d+$/.test(msg.footer ?? '') && /^\d+$/.test(msg.pnum ?? ''), JSON.stringify(msg))
  } finally {
    await main.evaluate((o) => {
      const s = window.__avdp.getState()
      s.endPresentation()
      s.saveSettings({ msgFooter: o.footer })
      s.setTab(o.tab)
    }, s0)
    if (!s0.open) {
      await inv('projection_close').catch(() => {})
      await main.evaluate(() => window.__avdp.getState().setProjectionOpen(false))
    }
  }
  console.log(`\n${results.filter(Boolean).length}/${results.length} verificações OK`)
}
