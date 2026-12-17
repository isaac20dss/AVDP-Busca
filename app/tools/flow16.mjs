// Rodada 1.7, item E — pergunta do próprio app (Confirm.tsx) no lugar do confirm()/prompt() do WebView2.
// Nada é apagado nem gravado: toda pergunta é cancelada (Esc, Cancelar, clique fora).
// Uso (app de teste, AVDP_DATA_DIR numa cópia): node tools/cdp.mjs tools/flow16.mjs <pasta-de-prints>
export default async ({ main, shot }) => {
  const results = []
  const check = (name, ok, info = '') => {
    results.push(ok)
    console.log(`${ok ? 'OK ' : 'FALHOU'} ${name}${info ? ` — ${info}` : ''}`)
  }
  const sleep = (ms) => main.waitForTimeout(ms)
  let native = 0
  main.on('dialog', (d) => {
    native++
    d.dismiss()
  })
  await main.waitForFunction(() => window.__avdp && document.querySelector('.tabs'), null, { timeout: 60000 })
  const before = await main.evaluate(() => JSON.stringify(window.__avdp.getState().settings.hotkeys))
  await main.evaluate(() => window.__avdp.getState().setModal({ type: 'settings', tab: 'atalhos' }))
  await sleep(600)
  await main.click('button:has-text("Restaurar padrão")')
  await sleep(300)
  const box = await main.evaluate(() => ({
    msg: document.querySelector('.ask p')?.textContent,
    ok: document.querySelector('.ask button.primary')?.textContent,
    focus: document.activeElement?.textContent,
  }))
  check('Pergunta do app aparece com o verbo no botão e o foco nele', box.ok === 'Voltar' && box.focus === 'Voltar' && native === 0, JSON.stringify(box))
  await shot('flow16-pergunta')
  await main.keyboard.press('Escape')
  await sleep(250)
  check('Esc fecha só a pergunta; as Configurações ficam', !(await main.$('.ask')) && !!(await main.$('.settings')))
  await main.click('button:has-text("Restaurar padrão")')
  await sleep(250)
  await main.click('.ask button:has-text("Cancelar")')
  await sleep(250)
  await main.click('button:has-text("Restaurar padrão")')
  await sleep(250)
  await main.mouse.click(5, 5)
  await sleep(250)
  const after = await main.evaluate(() => JSON.stringify(window.__avdp.getState().settings.hotkeys))
  check('Cancelar e clique fora não fazem nada', !(await main.$('.ask')) && after === before && !!(await main.$('.settings')))
  await main.keyboard.press('Escape')
  await sleep(250)
  // prompt: nova lista de reprodução, cancelada
  const n0 = (await main.evaluate(() => window.__TAURI_INTERNALS__.invoke('playlists_list'))).length
  await main.evaluate(() => window.__avdp.getState().setTab('letras'))
  await sleep(400)
  const newBtn = await main.$('button[title="Nova lista"]')
  if (newBtn) {
    await newBtn.click()
    await sleep(300)
    const p = await main.evaluate(() => ({ v: document.querySelector('.ask input')?.value, focus: document.activeElement === document.querySelector('.ask input') }))
    check('Nova lista: campo do app com o nome sugerido e o foco nele', !!p.v && p.focus, JSON.stringify(p))
    await main.keyboard.press('Escape')
    await sleep(300)
    const n1 = (await main.evaluate(() => window.__TAURI_INTERNALS__.invoke('playlists_list'))).length
    check('Esc no nome da lista não cria nada', n1 === n0 && !(await main.$('.ask')), `${n0} → ${n1}`)
  } else console.log('(botão de nova lista não achado; pulado)')
  check('Nenhuma caixa nativa do WebView2 abriu', native === 0, `${native}`)
  console.log(`\n${results.filter(Boolean).length}/${results.length} verificações OK`)
}
