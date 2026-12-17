// Rodada 1.7 (crítico de uso, CRITICO-USO.md) — achados 1, 2, 3, 4, 5, 7 e 8 no app real.
// SÓ com AVDP_DATA_DIR numa cópia do banco. Põe versículo e mensagem no ar (projeção da cópia) e encerra no fim.
// O 6 (sufixo "(de PC)") é testado no Rust: transfer::tests::origin_suffix_does_not_stack.
// Uso: node tools/cdp.mjs tools/flow22.mjs <pasta-de-prints>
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
  const liveKey = () => st(() => window.__avdp.getState().live?.key ?? null)
  try {
    // 4 + 2: "jo 3 16" com o mouse parado em cima de onde a lista nasce
    await main.keyboard.press('Control+k')
    await main.waitForSelector('.palette', { timeout: 4000 })
    const box = await st(() => {
      const r = document.querySelector('.palette').getBoundingClientRect()
      return { x: r.x + r.width / 2, y: r.y + 150 }
    })
    await main.mouse.move(box.x, box.y)
    await sleep(100)
    const t0 = Date.now()
    await main.fill('.palette-input input', 'jo 3 16')
    await main.waitForSelector('.palette-item', { timeout: 5000 })
    const dt = Date.now() - t0
    const first = await st(() => document.querySelector('.palette-item')?.textContent)
    check('4: referência "jo 3 16" aparece sem esperar a busca de texto (< 300 ms)', dt < 300 && /João 3:16/.test(first ?? ''), `${dt} ms · ${first?.slice(0, 30)}`)
    // a busca de texto chega e a lista cresce embaixo do mouse parado (build de desenvolvimento: pode levar segundos)
    await main.waitForFunction(() => document.querySelectorAll('.palette-item').length > 2, null, { timeout: 15000 }).catch(() => {})
    await sleep(300)
    const selIdx = await st(() => [...document.querySelectorAll('.palette-item')].findIndex((e) => e.classList.contains('sel')))
    const n = await main.locator('.palette-item').count()
    check('2: mouse parado não troca a seleção (fica no 1º item)', selIdx === 0 && n > 1, `sel=${selIdx} de ${n}`)
    await shot('flow22-busca-mouse-parado')
    // mexer o mouse de verdade ainda escolhe
    const third = await st(() => {
      const r = document.querySelectorAll('.palette-item')[2]?.getBoundingClientRect()
      return r && { x: r.x + 40, y: r.y + r.height / 2 }
    })
    if (third) {
      await main.mouse.move(third.x, third.y, { steps: 3 })
      await sleep(100)
    }
    const selMoved = await st(() => [...document.querySelectorAll('.palette-item')].findIndex((e) => e.classList.contains('sel')))
    check('2: mexer o mouse ainda escolhe o item embaixo dele', selMoved === 2, `sel=${selMoved}`)
    // Ctrl+Enter projeta o 1º (João 3:16): volta a seleção com a seta
    await main.keyboard.press('Home')
    for (let i = 0; i < 5; i++) await main.keyboard.press('ArrowUp')
    await main.keyboard.press('Control+Enter')
    await sleep(800)
    const k1 = await liveKey()
    check('Ctrl+Enter na busca projeta João 3:16', !!k1 && /verse|bible|43/.test(k1), String(k1))

    // 1: duplo Esc saindo da busca geral não encerra o telão
    await main.mouse.move(5, 300)
    await main.keyboard.press('Control+k')
    await main.waitForSelector('.palette', { timeout: 3000 })
    await main.keyboard.press('Escape')
    await sleep(80)
    await main.keyboard.press('Escape')
    await sleep(300)
    const k2 = await liveKey()
    check('1: duplo Esc rápido saindo do Ctrl+K não derruba o telão', k2 === k1, `antes=${k1} depois=${k2}`)
    // e um Esc sozinho depois da trava (0,4 s) ainda encerra, como sempre
    await sleep(500)
    await main.keyboard.press('Escape')
    await sleep(300)
    check('1: Esc sozinho (sem janela) continua encerrando a projeção', (await liveKey()) === null)

    // 3: trecho de Mensagens na Prévia, no Enter e no Projetar
    await st(() => {
      const s = window.__avdp.getState()
      s.setTab('mensagens')
      s.saveSettings({ msgView: 'paragrafos' })
    })
    const list = (await inv('msg_list', { q: { only_with_text: true, limit: 20, offset: 0 } })).rows
    let opened = false
    for (const m of list) {
      await st((id) => window.__avdpMsg.getState().open(id), m.id)
      await sleep(500)
      if (await st(() => window.__avdpMsg.getState().paras.length >= 8)) {
        opened = true
        break
      }
    }
    if (!opened) throw new Error('nenhuma mensagem com 8 parágrafos na cópia')
    await main.waitForFunction(() => document.querySelectorAll('.reader-body .para').length > 5, null, { timeout: 15000 })
    await st(() => {
      const rows = [...document.querySelectorAll('.reader-body .para')]
      rows[2].scrollIntoView({ block: 'center' })
      const text = (row) => document.createTreeWalker(row.querySelector('p:not(.cmp)'), NodeFilter.SHOW_TEXT).nextNode()
      const body = document.querySelector('.reader-body')
      body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, detail: 1 }))
      window.getSelection().setBaseAndExtent(text(rows[2]), 10, text(rows[3]), 30)
      body.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, detail: 1 }))
    })
    await sleep(400)
    const tr = await st(() => {
      const t = window.__avdpMsg.getState().trecho
      const pv = document.querySelector('.preview-panel')
      return { slides: t?.slides.length ?? 0, first: t?.slides[0]?.text.slice(0, 40) ?? '', head: pv.querySelector('.live-what')?.textContent ?? '', pv: pv.querySelector('.preview-frame')?.textContent ?? '' }
    })
    check('3: a Prévia mostra o começo do trecho', tr.slides > 0 && /Trecho/.test(tr.head) && tr.pv.includes(tr.first.slice(0, 20)), JSON.stringify(tr))
    await shot('flow22-trecho-previa')
    await main.keyboard.press('Enter')
    await sleep(500)
    const k3 = await st(() => {
      const s = window.__avdp.getState()
      return { key: s.live?.key ?? '', n: s.live?.slides.length ?? 0, text: s.live?.slides[s.liveIndex]?.text.slice(0, 40) ?? '' }
    })
    check('3: Enter projeta o trecho (não o parágrafo inteiro)', /:trecho:/.test(k3.key) && k3.n === tr.slides && k3.text === tr.first, JSON.stringify(k3))
    await st(() => window.__avdp.getState().endPresentation())
    await sleep(200)
    await main.click('.preview-panel .preview-go')
    await sleep(400)
    check('3: o botão Projetar da Prévia também projeta o trecho', /:trecho:/.test(await liveKey()))
    await st(() => window.__avdp.getState().endPresentation())
    // sem trecho, volta ao normal
    const x = await main.$('.trecho-bar button:not(.primary)')
    if (x) await x.click()
    await sleep(300)
    const back = await st(() => ({ trecho: !!window.__avdpMsg.getState().trecho, head: document.querySelector('.preview-panel .live-what')?.textContent ?? '' }))
    check('3: tirar o trecho devolve a Prévia ao slide do cursor', !back.trecho && !/Trecho/.test(back.head), JSON.stringify(back))

    // 7: no máximo 2 avisos simples de uma vez (Desfazer fica)
    await st(() => {
      const s = window.__avdp.getState()
      s.toasts.forEach((t) => s.dismissToast(t.id))
      s.toast('Aviso com ação', 'info', 6000, { label: 'Desfazer', run: () => {} })
      s.toast('Aviso 1', 'ok')
      s.toast('Aviso 2', 'ok')
      s.toast('Aviso 3', 'ok')
      s.toast('Aviso 4', 'ok')
    })
    await sleep(200)
    const ts = await st(() => window.__avdp.getState().toasts.map((t) => t.text))
    check('7: 4 avisos seguidos deixam 2 na tela, e o de Desfazer fica', ts.length === 2 && ts.includes('Aviso com ação') && ts.includes('Aviso 4'), JSON.stringify(ts))
    await st(() => window.__avdp.getState().toasts.forEach((t) => window.__avdp.getState().dismissToast(t.id)))

    // 8: favorito confirma com aviso
    await st(() => {
      window.__avdp.getState().setTab('biblia')
      window.__avdpBible?.getState().go(43, 3, 16)
    })
    await sleep(600)
    const favBtn = main.locator('.bible-center .toolbar button[title*="favoritos"]')
    if ((await favBtn.count()) && (await favBtn.isEnabled())) {
      const before = await favBtn.getAttribute('title')
      await favBtn.click()
      await sleep(200)
      const t1 = await st(() => window.__avdp.getState().toasts.map((t) => t.text).pop() ?? '')
      await favBtn.click() // volta como estava
      await sleep(200)
      const t2 = await st(() => window.__avdp.getState().toasts.map((t) => t.text).pop() ?? '')
      check('8: estrela avisa "Guardado"/"Tirado dos favoritos"', /favoritos: /.test(t1) && /favoritos: /.test(t2) && t1 !== t2, `${before} → ${t1} | ${t2}`)
    } else check('8: estrela avisa "Guardado"/"Tirado dos favoritos"', false, 'botão da estrela não achado (Bíblia aberta num capítulo?)')

    // 5: Importar liberado logo depois de colar
    await st(() => window.__avdp.getState().setModal({ type: 'import', target: 'song' }))
    await main.waitForSelector('.modal .import', { timeout: 3000 })
    await main.locator('.modal textarea').first().fill('Canção A\nlinha um\nlinha dois\n---\nCanção B\nlinha três')
    await sleep(200)
    const imp = await st(() => {
      const b = [...document.querySelectorAll('.modal-foot button.primary')].pop()
      return { disabled: b.disabled, label: b.textContent.trim(), hint: document.querySelector('.modal-foot .hint')?.textContent }
    })
    check('5: com texto colado, Importar já fica liberado (2)', !imp.disabled && /\(2\)/.test(imp.label), JSON.stringify(imp))
    await shot('flow22-importar-colado')
    await st(() => window.__avdp.getState().setModal(null))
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
