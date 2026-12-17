// Rodada 1.7 (crítico visual) — o que dá para medir dos 15 achados, no app real.
// SÓ com AVDP_DATA_DIR numa cópia do banco; não projeta nada (F10 só muda o estado e volta).
// Uso: node tools/cdp.mjs tools/flow21.mjs <pasta-de-prints>
export default async ({ main, shot }) => {
  const results = []
  const check = (name, ok, info = '') => {
    results.push(ok)
    console.log(`${ok ? 'OK ' : 'FALHOU'} ${name}${info ? ` — ${info}` : ''}`)
  }
  const sleep = (ms) => main.waitForTimeout(ms)
  const st = (fn, arg) => main.evaluate(fn, arg)
  await main.waitForFunction(() => window.__avdp && document.querySelector('.tabs'), null, { timeout: 60000 })
  const s0 = await st(() => ({ tab: window.__avdp.getState().tab, blank: window.__avdp.getState().blank }))
  try {
    // 1: barra de cima inteira de 1280 px para cima (Projetar e a engrenagem à vista)
    for (const [w, h] of [[1280, 720], [1366, 768], [1440, 900], [1920, 1080]]) {
      await main.setViewportSize({ width: w, height: h })
      await sleep(300)
      const r = await st(() => {
        const t = document.querySelector('.topbar')
        const last = [...t.querySelectorAll('.live-controls > *')].pop().getBoundingClientRect()
        return { sw: t.scrollWidth, iw: innerWidth, gearRight: Math.round(last.right) }
      })
      check(`1: barra de cima cabe em ${w}×${h}`, r.sw <= r.iw && r.gearRight <= r.iw, JSON.stringify(r))
    }
    await main.setViewportSize({ width: 1366, height: 768 })
    await sleep(300)

    // 2: F10 ligado continua vermelho com o mouse em cima
    await st(() => window.__avdp.getState().setTab('letras'))
    await st(() => window.__avdp.setState({ blank: 'black' }))
    await sleep(200)
    const btn = main.locator('.live-controls .blank-btn.on')
    await btn.hover()
    await sleep(250)
    const bg = await btn.evaluate((e) => getComputedStyle(e).backgroundColor)
    // rgb(r, g, b) ou color(srgb r g b) (o color-mix devolve o 2º): vermelho = r alto, g e b baixos
    const ch = bg.startsWith('color(') ? bg.match(/[\d.]+/g).slice(0, 3).map((x) => +x * 255) : bg.match(/\d+/g).slice(0, 3).map(Number)
    check('2: F10 ligado fica vermelho com o mouse em cima', ch[0] > 160 && ch[1] < 120 && ch[2] < 120, bg)
    await shot('flow21-f10-hover')
    await st((b) => window.__avdp.setState({ blank: b }), s0.blank)
    await main.mouse.move(5, 300)

    // 9: vazio de Textos fala de texto (sem texto aberto: outro flow pode ter deixado um)
    await st(() => window.__avdp.setState((s) => ({ tabItems: { ...s.tabItems, textos: undefined } })))
    await st(() => window.__avdp.getState().setTab('textos'))
    await sleep(300)
    const empty = await st(() => document.querySelector('.center-empty p')?.textContent)
    check('9: Textos vazio fala de texto, não de música', /texto/.test(empty ?? '') && !/música/.test(empty ?? ''), empty)

    // 7: nome da lista inteiro no seletor
    const pl = await st(() => {
      const sel = document.querySelector('.playlist-head select')
      const c = document.createElement('canvas').getContext('2d')
      const cs = getComputedStyle(sel)
      c.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`
      const text = sel.selectedOptions[0]?.text ?? ''
      return { text, need: Math.ceil(c.measureText(text).width) + 6 + 2 + 20, have: Math.floor(sel.getBoundingClientRect().width) }
    })
    check('7: nome da lista cabe no seletor (texto + seta)', pl.have >= pl.need, JSON.stringify(pl))

    // 15: caixa de marcar com o desenho do app (marcada = destaque, desmarcada = campo)
    await st(() => window.__avdp.getState().setModal({ type: 'settings', tab: 'projecao' }))
    await sleep(500)
    const cb = await st(() =>
      [...document.querySelectorAll('.settings input[type="checkbox"]')].slice(0, 6).map((e) => ({ on: e.checked, app: getComputedStyle(e).appearance, bg: getComputedStyle(e).backgroundColor }))
    )
    const accent = await st(() => getComputedStyle(document.querySelector('button.primary')).backgroundColor)
    check('15: caixas de marcar sem o desenho nativo, cor do app nos dois estados', cb.length > 1 && cb.every((c) => c.app === 'none' && (c.on ? c.bg === accent : c.bg !== accent)), JSON.stringify(cb.slice(0, 3)))

    // 5: Abrir projeção do tamanho do texto
    const bw = await st(() => {
      const b = [...document.querySelectorAll('.settings-body .form > button')].find((x) => /projeção/.test(x.textContent))
      return b && [Math.round(b.getBoundingClientRect().width), Math.round(b.parentElement.getBoundingClientRect().width)]
    })
    check('5: "Abrir projeção" não estica na largura toda', !!bw && bw[0] < bw[1] / 2, JSON.stringify(bw))

    // 12: com busca, nenhum item do menu parece escolhido (nem o que está sob o mouse)
    await main.locator('.settings-nav button.meta').last().hover()
    await main.fill('.settings-search input', 'rodape')
    await sleep(300)
    const nav = await st(() =>
      [...document.querySelectorAll('.settings-nav button')].map((b) => ({ on: b.classList.contains('on'), border: getComputedStyle(b).borderColor }))
    )
    check('12: busca nas Configurações não deixa aba destacada', nav.every((n) => !n.on && (n.border === 'rgba(0, 0, 0, 0)' || n.border === 'transparent')), JSON.stringify(nav.filter((n) => n.on || n.border !== 'rgba(0, 0, 0, 0)')))
    await shot('flow21-config-busca')

    // 8: com janela aberta, o aviso vai para o topo (não para em cima do rodapé da janela)
    await st(() => window.__avdp.getState().toast('Aviso de teste', 'info'))
    await sleep(250)
    const tp = await st(() => {
      const t = document.querySelector('.toast').getBoundingClientRect()
      const m = document.querySelector('.modal').getBoundingClientRect()
      return { toastTop: Math.round(t.top), toastBottom: Math.round(t.bottom), modalTop: Math.round(m.top), modalBottom: Math.round(m.bottom) }
    })
    check('8: aviso com janela aberta fica no topo, longe do rodapé da janela', tp.toastBottom < tp.modalBottom - 100, JSON.stringify(tp))
    await shot('flow21-aviso-topo')
  } finally {
    await st((b) => {
      const s = window.__avdp.getState()
      s.setModal(null)
      s.setTab(b.tab)
    }, s0)
  }
  console.log(`\n${results.filter(Boolean).length}/${results.length} verificações OK`)
}
