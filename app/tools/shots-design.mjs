// Fotos de todas as abas e janelas do operador (para comparar antes × depois de uma reforma visual).
// SÓ com AVDP_DATA_DIR numa cópia do banco; nada é projetado nem salvo.
// Uso: node tools/cdp.mjs tools/shots-design.mjs <pasta> <prefixo: antes|depois>
export default async ({ main, shot }) => {
  const pre = process.argv[4] || 'foto'
  const sleep = (ms) => main.waitForTimeout(ms)
  const st = (fn, arg) => main.evaluate(fn, arg)
  const inv = (c, a = {}) => main.evaluate(([c, a]) => window.__TAURI_INTERNALS__.invoke(c, a), [c, a])
  await main.waitForFunction(() => window.__avdp && window.__avdpMsg && document.querySelector('.tabs'), null, { timeout: 60000 })
  // VP=1366x768: tira as fotos nesse tamanho de janela (emulado; volta ao normal quando o script sai)
  if (process.env.VP) {
    const [width, height] = process.env.VP.split('x').map(Number)
    await main.setViewportSize({ width, height })
  }
  const s0 = await st(() => ({ tab: window.__avdp.getState().tab }))
  await st(() => window.__avdp.getState().setModal(null))
  const only = process.argv[5] // 'config': só as abas das Configurações
  try {
    if (only === 'config') {
      for (const tab of ['projecao', 'biblias', 'mensagens', 'atalhos', 'holyrics', 'sobre', 'creditos']) {
        await st(() => window.__avdp.getState().setModal(null))
        await sleep(80)
        await st((t) => window.__avdp.getState().setModal({ type: 'settings', tab: t }), tab)
        await sleep(450)
        await shot(`${pre}-config-${tab}`)
      }
      return
    }
    // Letras com uma música aberta
    await st(() => window.__avdp.getState().setTab('letras'))
    await sleep(400)
    await main.click('.result-list li').catch(() => {})
    await sleep(500)
    await shot(`${pre}-letras`)
    // Bíblia
    await st(() => window.__avdp.getState().setTab('biblia'))
    await sleep(700)
    await shot(`${pre}-biblia`)
    // Mensagens com uma mensagem aberta
    await st(() => window.__avdp.getState().setTab('mensagens'))
    const big = (await inv('msg_list', { q: { filter: '63-0324N', limit: 1, offset: 0 } })).rows[0]
    if (big) await st((id) => window.__avdpMsg.getState().open(id), big.id)
    await sleep(800)
    await shot(`${pre}-mensagens`)
    await st(() => window.__avdp.getState().saveSettings({ msgView: 'slides' }))
    await sleep(600)
    await shot(`${pre}-mensagens-slides`)
    await st(() => window.__avdp.getState().saveSettings({ msgView: 'paragrafos' }))
    // Textos, Mídia
    await st(() => window.__avdp.getState().setTab('textos'))
    await sleep(500)
    await shot(`${pre}-textos`)
    await st(() => window.__avdp.getState().setTab('midia'))
    await sleep(500)
    await shot(`${pre}-midia`)
    // janelas
    await st(() => window.__avdp.getState().setModal({ type: 'search' }))
    await sleep(300)
    await main.keyboard.type('graça')
    await sleep(900)
    await shot(`${pre}-busca-geral`)
    await st(() => window.__avdp.getState().setModal(null))
    for (const tab of ['projecao', 'biblias', 'mensagens', 'atalhos', 'holyrics', 'sobre', 'creditos']) {
      await st(() => window.__avdp.getState().setModal(null)) // a aba inicial só vale ao abrir a janela
      await sleep(80)
      await st((t) => window.__avdp.getState().setModal({ type: 'settings', tab: t }), tab)
      await sleep(450)
      await shot(`${pre}-config-${tab}`)
    }
    await st(() => window.__avdp.getState().setModal(null))
    const themes = await st(() => window.__avdp.getState().themes)
    if (themes[0]) {
      await st((t) => window.__avdp.getState().setModal({ type: 'theme', theme: t }), themes[0])
      await sleep(600)
      await shot(`${pre}-tema`)
      await st(() => window.__avdp.getState().setModal(null))
    }
    const song = await st(() => window.__avdp.getState().item)
    await st(() => window.__avdp.getState().setTab('letras'))
    await sleep(300)
    if (song?.kind === 'song') {
      await st(() => window.__avdp.getState().setTab('letras'))
      const full = await inv('song_get', { id: song.ref.id }).catch(() => null)
      if (full) {
        await st((s) => window.__avdp.getState().setModal({ type: 'song', song: s }), full)
        await sleep(500)
        await shot(`${pre}-editor-musica`)
        await st(() => window.__avdp.getState().setModal(null))
      }
    }
    await st(() => window.__avdp.getState().setModal({ type: 'text', id: 0 }))
    await sleep(400)
    await shot(`${pre}-editor-texto`)
    await st(() => window.__avdp.getState().setModal({ type: 'import', target: 'song' }))
    await sleep(400)
    await shot(`${pre}-importar`)
    await st(() => window.__avdp.getState().setModal(null))
  } finally {
    await st((b) => {
      const s = window.__avdp.getState()
      s.setModal(null)
      s.setTab(b.tab)
    }, s0)
  }
}
