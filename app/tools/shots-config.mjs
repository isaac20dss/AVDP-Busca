// Fotos e conferência das Configurações (rodada 1.7, item E): cada aba, a busca de opção e o Esc da busca.
// Uso (app de teste, AVDP_DATA_DIR numa cópia): node tools/cdp.mjs tools/shots-config.mjs <pasta> [prefixo]
export default async ({ main, shot }) => {
  const pre = process.argv[4] ?? 'config'
  const results = []
  const check = (name, ok, info = '') => {
    results.push(ok)
    console.log(`${ok ? 'OK ' : 'FALHOU'} ${name}${info ? ` — ${info}` : ''}`)
  }
  await main.waitForFunction(() => window.__avdp && document.querySelector('.tabs'), null, { timeout: 60000 })
  await main.evaluate(() => window.__avdp.getState().setModal({ type: 'settings', tab: 'projecao' }))
  await main.waitForTimeout(700)
  for (const t of ['Projeção', 'Mensagens', 'Holyrics']) {
    await main.click(`.settings-nav button:has-text("${t}")`)
    await main.waitForTimeout(500)
    await shot(`${pre}-${t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()}`)
  }
  const search = await main.$('.settings-search input')
  if (!search) return console.log('(sem busca de opção nesta versão)')
  const visible = () =>
    main.evaluate(() =>
      [...document.querySelectorAll('.settings-group:not([hidden])')].map((g) => ({
        tab: g.querySelector('.settings-group-title').textContent,
        rows: [...g.querySelector('.form').children].filter((c) => !c.hidden && c.tagName !== 'H3').map((c) => c.textContent.trim().slice(0, 50)),
      })),
    )
  for (const [q, tab, word] of [
    ['rodape', 'Projeção', 'Rodapé'],
    ['TOKEN', 'Holyrics', 'Token'],
    ['palco', 'Projeção', 'palco'],
    ['ctrl+b', 'Bíblias', ''],
  ]) {
    await search.fill(q)
    await main.waitForTimeout(900)
    const v = await visible()
    const g = v.find((x) => x.tab === tab)
    check(`Busca "${q}" acha em ${tab}`, !!g && g.rows.length > 0 && (!word || g.rows.some((r) => r.toLowerCase().includes(word.toLowerCase()))), v.map((x) => `${x.tab}: ${x.rows.length}`).join(' · '))
    if (q === 'rodape') await shot(`${pre}-busca-rodape`)
  }
  await search.fill('xyzqw')
  await main.waitForTimeout(500)
  check('Busca sem resultado diz que não achou', !!(await main.$('.settings-none')))
  await main.keyboard.press('Escape')
  await main.waitForTimeout(200)
  const after1 = await main.evaluate(() => ({ open: !!document.querySelector('.settings'), q: document.querySelector('.settings-search input')?.value }))
  check('1º Esc limpa a busca e não fecha', after1.open && after1.q === '', JSON.stringify(after1))
  await main.click('.settings-nav button:has-text("Créditos")')
  await main.waitForTimeout(300)
  check('Clicar numa aba com busca vazia abre a aba', !!(await main.$('.credits')))
  await main.focus('.settings-search input')
  await main.keyboard.press('Escape')
  await main.waitForTimeout(200)
  check('Esc com a busca vazia fecha as Configurações', !(await main.$('.settings')))
  console.log(`\n${results.filter(Boolean).length}/${results.length} verificações OK`)
}
