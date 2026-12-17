// Rodada 1.7 (noite, item 3) — seleção com o mouse no leitor de mensagens, casos da revisão (REVISAO-AD.md, achados 6–8).
// SÓ com AVDP_DATA_DIR numa cópia do banco; não projeta nada.
//  C2a: seleção na tradução comparada fica como está (para copiar) e não vira trecho.
//  C2b: arrasto que começa na margem (fora do texto, entre parágrafos) vira trecho a partir do parágrafo seguinte.
//  C2c: soltar o mouse fora do leitor (em outro painel) ainda vira trecho.
//  C2d: começo no fim de um § e fim no começo de outro não puxam palavra vizinha.
// Uso: node tools/cdp.mjs tools/flow19.mjs <pasta-de-prints>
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
    return { tab: s.tab, view: s.settings.msgView }
  })
  const state = () =>
    main.evaluate(() => ({
      marked: [...document.querySelectorAll('.reader-body .trecho')].map((e) => e.textContent),
      bar: !!document.querySelector('.trecho-bar'),
      sel: String(window.getSelection()),
    }))
  const clear = async () => {
    const x = await main.$('.trecho-bar button:not(.primary)')
    if (x) await x.click()
    await main.evaluate(() => window.getSelection().removeAllRanges())
    await sleep(150)
  }
  // seleção montada pela API do navegador + o mesmo mousedown/mouseup do arrasto (pontas exatas, sem depender de pixel)
  const selectAndRelease = (spec) =>
    main.evaluate((spec) => {
      const rows = [...document.querySelectorAll('.reader-body .para')]
      const text = (row) => document.createTreeWalker(row.querySelector('p:not(.cmp)'), NodeFilter.SHOW_TEXT).nextNode()
      const body = document.querySelector('.reader-body')
      // e.before: ponta na margem, logo antes do parágrafo (o contêiner dele, no índice dele)
      const pt = (e) => (e.before !== undefined ? [rows[e.before].parentNode, [...rows[e.before].parentNode.childNodes].indexOf(rows[e.before])] : e.cmp !== undefined ? [rows[e.row].querySelector('.cmp').firstChild, e.cmp] : [text(rows[e.row]), e.off === 'end' ? text(rows[e.row]).length : e.off])
      const [a, ao] = pt(spec.a)
      const [b, bo] = pt(spec.b)
      body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, detail: 1 }))
      window.getSelection().setBaseAndExtent(a, ao, b, bo)
      ;(spec.upOn === 'live' ? document.querySelector('.live-panel, .preview-panel, .topbar') : body).dispatchEvent(new MouseEvent('mouseup', { bubbles: true, detail: 1 }))
      return { texts: rows.slice(0, 8).map((r) => text(r)?.textContent ?? '') }
    }, spec)
  try {
    await main.evaluate(() => {
      const s = window.__avdp.getState()
      s.setTab('mensagens')
      s.saveSettings({ msgView: 'paragrafos' })
    })
    const multi = (await inv('msg_list', { q: { only_with_text: true, only_multi: true, limit: 20, offset: 0 } })).rows
    let opened = false
    for (const m of multi) {
      await main.evaluate((id) => window.__avdpMsg.getState().open(id), m.id)
      await sleep(500)
      const ok = await main.evaluate(async () => {
        const s = window.__avdpMsg.getState()
        const other = s.group?.variants.find((v) => v.id !== s.variantId && v.para_count > 5)
        if (!other || s.paras.length < 8) return false
        await s.setCompare(other.id)
        return true
      })
      if (ok) {
        opened = true
        break
      }
    }
    if (!opened) throw new Error('nenhuma mensagem com duas traduções e texto na cópia')
    await main.waitForFunction(() => document.querySelectorAll('.reader-body .para .cmp').length > 5, null, { timeout: 15000 })
    await main.evaluate(() => document.querySelectorAll('.reader-body .para')[2].scrollIntoView({ block: 'center' }))
    await sleep(300)

    // C2a
    await clear()
    await selectAndRelease({ a: { row: 2, cmp: 3 }, b: { row: 3, cmp: 10 } })
    await sleep(300)
    let s = await state()
    check('C2a: seleção na tradução comparada fica (para copiar) e não vira trecho', !s.bar && s.marked.length === 0 && s.sel.length > 0, JSON.stringify({ bar: s.bar, sel: s.sel.slice(0, 40) }))
    await shot('flow19-cmp')

    // C2b: começo na margem antes do 4º parágrafo (ponta fora de qualquer texto), fim no meio do 5º
    await clear()
    const fx = await selectAndRelease({ a: { before: 3 }, b: { row: 4, off: 12 } })
    await sleep(300)
    s = await state()
    check('C2b: arrasto que começa na margem vira trecho a partir do parágrafo seguinte', s.bar && s.marked.length === 2 && fx.texts[3].startsWith(s.marked[0].slice(0, 20)), JSON.stringify(s.marked.map((m) => m.slice(0, 30))))

    // C2c: soltar o mouse em outro painel
    await clear()
    await selectAndRelease({ a: { row: 2, off: 5 }, b: { row: 3, off: 20 }, upOn: 'live' })
    await sleep(300)
    s = await state()
    check('C2c: soltar o mouse fora do leitor ainda vira trecho', s.bar && s.marked.length === 2, `${s.marked.length} pedaços`)

    // C2d: do fim do 3º § ao começo do 6º = só o 4º e o 5º, inteiros
    await clear()
    await selectAndRelease({ a: { row: 2, off: 'end' }, b: { row: 5, off: 0 } })
    await sleep(300)
    s = await state()
    const want = [fx.texts[3], fx.texts[4]]
    check('C2d: ponta no fim de um § / começo de outro não puxa palavra vizinha', s.bar && s.marked.length === 2 && s.marked[0] === want[0] && s.marked[1].trimEnd() === want[1].trimEnd(), JSON.stringify(s.marked.map((m) => `${m.slice(0, 18)}…${m.slice(-12)}`)))
    await shot('flow19-limites')
    await clear()
  } finally {
    await main.evaluate(async (b) => {
      await window.__avdpMsg.getState().setCompare(null)
      const s = window.__avdp.getState()
      s.saveSettings({ msgView: b.view })
      s.setTab(b.tab)
    }, s0)
  }
  console.log(`\n${results.filter(Boolean).length}/${results.length} verificações OK`)
}
