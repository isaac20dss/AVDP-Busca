// Régua do 1º slide depois do Esc: Esc tira a projeção; o próximo "projetar" mostra o slide. Mede do project() até o
// slide aparecer na janela de projeção (consulta a cada ~10 ms pelo CDP). Abre em JANELA COMUM (monitor = nenhum,
// 960×540) — rode só com a TV desligada/desconectada. Mediana de 7. SÓ com AVDP_DATA_DIR numa cópia do banco.
// Uso: node tools/cdp.mjs tools/perf-reabrir.mjs <pasta>
export default async ({ main, pages }) => {
  // a janela é recriada depois do Esc: pega a mais nova que ainda está aberta
  const projection = () => pages().filter((p) => p.url().includes('projection') && !p.isClosed()).pop()
  const sleep = (ms) => main.waitForTimeout(ms)
  await main.waitForFunction(() => window.__avdp && document.querySelector('.tabs'), null, { timeout: 60000 })
  const s0 = await main.evaluate(() => {
    const s = window.__avdp.getState()
    s.setModal(null)
    const o = { monitor: s.settings.monitor, auto: s.settings.autoOpenProjection }
    s.saveSettings({ monitor: null, autoOpenProjection: true })
    return o
  })
  const m = { kind: 'message', key: 'message:perf-reabrir', title: 'Perf', ref: {}, slides: Array.from({ length: 8 }, (_, i) => ({ text: `§R${i}§ Porque Deus amou o mundo de tal maneira.`, footer: '§' + i })) }
  const seen = async (k) => {
    const p = projection()
    if (!p) return false
    return p
      .evaluate((k) => {
        const l = document.querySelectorAll('.projection-layer')
        const t = l[l.length - 1]?.querySelector('.stage-text')
        return !!t && getComputedStyle(t).visibility !== 'hidden' && t.textContent.includes(`§R${k}§`) && document.visibilityState === 'visible'
      }, k)
      .catch(() => false)
  }
  const ts = []
  try {
    for (let i = 0; i < 8; i++) {
      const t0 = Date.now()
      await main.evaluate(([x, k]) => window.__avdp.getState().project(x, k), [m, i])
      let ok = false
      while (!ok && Date.now() - t0 < 10000) {
        ok = await seen(i)
        if (!ok) await new Promise((r) => setTimeout(r, 8))
      }
      if (!ok) throw new Error(`slide ${i} não apareceu (cenário não rodou): ${pages().map((p) => p.url() + (p.isClosed() ? ' fechada' : '')).join(', ')}`)
      ts.push(Date.now() - t0)
      await sleep(300)
      await main.evaluate(() => window.__avdp.getState().endPresentation())
      // espera o esmaecimento e a janela sair
      await sleep((await main.evaluate(() => window.__avdp.getState().settings.fadeMs)) + 600)
    }
    const first = ts.shift()
    ts.sort((a, b) => a - b)
    console.log(`1º slide depois do Esc: 1ª vez ${first} ms · mediana ${ts[3]} ms · ${JSON.stringify(ts)}`)
  } finally {
    await main.evaluate((o) => {
      const s = window.__avdp.getState()
      s.endPresentation()
      s.saveSettings({ monitor: o.monitor, autoOpenProjection: o.auto })
    }, s0)
  }
}
