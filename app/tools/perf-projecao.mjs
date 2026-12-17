// Régua da projeção normal: do "projetar" (project) até o quadro em que o slide novo aparece pintado na janela de
// projeção. A janela abre FORA DA TELA (capture_open, 1920×1080), então nada vai para a TV. Tema "Clássico escuro" (id 1,
// fundo com imagem) e o "Claro" (id 5, cor). Mediana de 11 slides; texto de tamanhos variados (a letra encolhe até caber).
// Uso: node tools/cdp.mjs tools/perf-projecao.mjs <pasta>     (SÓ com AVDP_DATA_DIR numa cópia do banco)
export default async ({ main, projection }) => {
  const sleep = (ms) => main.waitForTimeout(ms)
  await main.waitForFunction(() => window.__avdp && document.querySelector('.tabs'), null, { timeout: 60000 })
  const s0 = await main.evaluate(() => {
    const s = window.__avdp.getState()
    s.setModal(null)
    return { tk: s.settings.themeByKind, open: s.projectionOpen }
  })
  await main.evaluate(() => window.__TAURI_INTERNALS__.invoke('capture_open'))
  await main.evaluate(() => window.__avdp.getState().setProjectionOpen(true))
  let proj = null
  for (let i = 0; i < 50 && !proj; i++) {
    proj = projection()
    if (!proj) await sleep(200)
  }
  if (!proj) throw new Error('janela de projeção não abriu')
  await proj.waitForFunction(() => document.querySelector('.projection-root'), null, { timeout: 20000 })
  // vigia: a cada quadro, procura o marcador no slide de cima (visível) e guarda a hora do 1º quadro com ele
  await proj.evaluate(() => {
    window.__seen = {}
    const loop = () => {
      const layers = document.querySelectorAll('.projection-layer')
      const top = layers[layers.length - 1]
      const txt = top?.querySelector('.stage-text')
      if (txt && getComputedStyle(txt).visibility !== 'hidden') {
        const m = txt.textContent.match(/§M(\d+)§/)
        if (m && !(m[1] in window.__seen)) window.__seen[m[1]] = performance.timeOrigin + performance.now()
      }
      requestAnimationFrame(loop)
    }
    requestAnimationFrame(loop)
  })
  const base = 'Porque Deus amou o mundo de tal maneira que deu o seu Filho unigênito, para que todo aquele que nele crê não pereça, mas tenha a vida eterna. '
  let mark = 0
  const run = async (label, themeId) => {
    await main.evaluate((t) => {
      const s = window.__avdp.getState()
      s.saveSettings({ themeByKind: { ...s.settings.themeByKind, message: t } })
    }, themeId)
    await sleep(600)
    const slides = Array.from({ length: 12 }, (_, i) => ({ text: '', footer: '63-0324N · O Sétimo Selo · §' + i, n: i }))
    const m = { kind: 'message', key: 'message:perf-proj-' + themeId, title: 'Perf', ref: {}, slides }
    const ts = []
    for (let i = 0; i < 12; i++) {
      const k = ++mark
      // tamanhos diferentes: 1, 2 ou 3 frases (o ajuste da letra trabalha mais no texto longo)
      m.slides[i].text = `§M${k}§ ` + base.repeat(1 + (i % 3))
      const t0 = await main.evaluate(([x, i]) => {
        const t = performance.timeOrigin + performance.now()
        window.__avdp.getState().project(x, i)
        return t
      }, [m, i])
      let at = null
      for (let w = 0; w < 100 && at == null; w++) {
        at = await proj.evaluate((k) => window.__seen[k] ?? null, String(k))
        if (at == null) await sleep(20)
      }
      if (at == null) throw new Error(`slide ${k} não apareceu na projeção (cenário não rodou)`)
      ts.push(Math.round(at - t0))
      await sleep(250)
    }
    console.log(label, "ordem:", JSON.stringify(ts))
    const first = ts.shift()
    ts.sort((a, b) => a - b)
    console.log(`${label}: 1º ${first} ms · mediana ${ts[5]} ms · ${JSON.stringify(ts)}`)
    return ts[5]
  }
  try {
    const fade = await main.evaluate(() => window.__avdp.getState().settings.fadeMs)
    console.log(`transição (fadeMs) configurada: ${fade} ms — o slide aparece já no 1º quadro e termina de esmaecer depois disso`)
    await run('tema Clássico escuro (imagem)', 1)
    await run('tema Claro (cor)', 5)
  } finally {
    await main.evaluate((d) => {
      const s = window.__avdp.getState()
      s.endPresentation()
      s.saveSettings({ themeByKind: d.tk })
    }, s0)
    await sleep(500)
    await main.evaluate(() => window.__TAURI_INTERNALS__.invoke('projection_close')).catch(() => {})
    await main.evaluate(() => window.__avdp.getState().setProjectionOpen(false))
  }
}
