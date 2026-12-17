// Rodada 1.7 (noite, item 5) — auditoria de UX (AUDITORIA-UX.md) no app real. SÓ com AVDP_DATA_DIR numa cópia do banco.
// A projeção fica na janela escondida FORA da tela (capture_open): nada vai para a TV nem cobre a tela.
// Uso: node tools/cdp.mjs tools/flow20.mjs <pasta-de-prints>
export default async ({ main, shot }) => {
  const results = []
  const check = (name, ok, info = '') => {
    results.push(ok)
    console.log(`${ok ? 'OK ' : 'FALHOU'} ${name}${info ? ` — ${info}` : ''}`)
  }
  const sleep = (ms) => main.waitForTimeout(ms)
  const inv = (c, a = {}) => main.evaluate(([c, a]) => window.__TAURI_INTERNALS__.invoke(c, a), [c, a])
  const st = (fn, arg) => main.evaluate(fn, arg)
  await main.waitForFunction(() => window.__avdp && window.__avdpMsg && document.querySelector('.tabs'), null, { timeout: 60000 })
  const s0 = await st(() => {
    const s = window.__avdp.getState()
    s.setModal(null)
    return { tab: s.tab, monitor: s.settings.monitor, themeByKind: s.settings.themeByKind, playlistId: s.playlistId }
  })
  const ask = () => st(() => {
    const a = document.querySelector('.ask')
    if (!a) return null
    const ok = a.querySelector('button[type=submit]')
    return { msg: a.querySelector('p').textContent, ok: ok.textContent, okClass: ok.className, focus: document.activeElement?.textContent }
  })
  const toastBtn = (label) => main.click(`.toast button.toast-action:has-text("${label}")`)
  const msg = { kind: 'message', key: 'message:flow20', title: 'Teste 20', ref: {}, slides: [{ text: 'Um', footer: 'x' }, { text: 'Dois', footer: 'x' }, { text: 'Três', footer: 'x' }] }
  const tmpTexts = []
  try {
    await inv('capture_open')
    await st(() => window.__avdp.getState().setProjectionOpen(true))
    await sleep(500)

    // 7. rótulos dos cortes de tela
    const labels = await st(() => [...document.querySelectorAll('.live-controls .bl-label')].filter((e) => e.offsetWidth > 0).map((e) => e.textContent))
    check('7: F8 Fundo / F9 Limpo / F10 Preto / Esc Sair visíveis na tela larga', labels.join() === 'Fundo,Limpo,Preto,Sair', JSON.stringify(labels))
    await shot('flow20-topbar')

    // 6. Esc: duplo Esc ao fechar uma janela não derruba o telão; Esc sozinho encerra na hora, com Retomar
    await st((m) => window.__avdp.getState().project(m, 1), msg)
    await st(() => window.__avdp.getState().setModal({ type: 'settings' }))
    await sleep(300)
    await main.keyboard.press('Escape')
    await main.keyboard.press('Escape')
    await sleep(200)
    const stillLive = await st(() => ({ modal: !!window.__avdp.getState().modal, live: !!window.__avdp.getState().live }))
    check('6: Esc duplo ao fechar Configurações fecha só a janela; o telão continua', !stillLive.modal && stillLive.live, JSON.stringify(stillLive))
    await sleep(500)
    await main.keyboard.press('Escape')
    await sleep(200)
    const ended = await st(() => ({ live: !!window.__avdp.getState().live, toast: [...document.querySelectorAll('.toast')].map((t) => t.textContent).join(' | ') }))
    check('6: Esc encerra na hora e avisa "Projeção encerrada · Retomar"', !ended.live && /Projeção encerrada.*Retomar/.test(ended.toast), ended.toast)
    await shot('flow20-retomar')
    await toastBtn('Retomar')
    await sleep(200)
    const back = await st(() => ({ title: window.__avdp.getState().live?.title, i: window.__avdp.getState().liveIndex }))
    check('6/15: Retomar no aviso volta o mesmo slide', back.title === 'Teste 20' && back.i === 1, JSON.stringify(back))
    // 15: × fecha o aviso
    await st(() => window.__avdp.getState().toast('Aviso de teste', 'error'))
    await sleep(150)
    await main.click('.toast.error .toast-x')
    await sleep(150)
    check('15: × fecha o aviso na hora', !(await st(() => [...document.querySelectorAll('.toast')].some((t) => t.textContent.includes('Aviso de teste')))))

    // 8. trocar o tema pelo Ao vivo avisa e desfaz
    const before = await st(() => window.__avdp.getState().settings.themeByKind.message)
    await main.click('.theme-strip .theme-thumb:not(.on):not(.add)')
    await sleep(200)
    const t8 = await st(() => ({ now: window.__avdp.getState().settings.themeByKind.message, toast: [...document.querySelectorAll('.toast')].map((t) => t.textContent).join(' | ') }))
    await toastBtn('Desfazer')
    await sleep(200)
    const after = await st(() => window.__avdp.getState().settings.themeByKind.message)
    check('8: tema trocado pelo Ao vivo avisa ("Tema de Mensagens") e Desfazer volta', t8.now !== before && /Tema de Mensagens/.test(t8.toast) && after === before, `${before}→${t8.now}→${after}; ${t8.toast}`)
    const cut = await st(() => {
      const strip = document.querySelector('.theme-strip').getBoundingClientRect()
      return [...document.querySelectorAll('.theme-strip .theme-thumb')].filter((b) => {
        const r = b.getBoundingClientRect()
        // atravessa a borda: parte dentro, parte fora
        return (r.left < strip.left - 1 && r.right > strip.left + 1) || (r.left < strip.right - 1 && r.right > strip.right + 1)
      }).length
    })
    const rows = await st(() => new Set([...document.querySelectorAll('.theme-strip .theme-thumb')].map((b) => Math.round(b.getBoundingClientRect().top))).size)
    const docScroll = await st(() => document.scrollingElement.scrollHeight - document.scrollingElement.clientHeight)
    check('13: miniaturas numa linha só e a janela não rola inteira', rows === 1 && docScroll <= 0, `${rows} linha(s); sobra ${docScroll}px`)
    check('13: nenhuma miniatura de tema cortada na borda', cut === 0, `${cut} cortadas`)
    await st(() => window.__avdp.getState().endPresentation())
    await sleep(100)

    // 9. tirar item da lista: aviso com Desfazer; ícones próprios
    await st((m) => window.__avdp.getState().addToPlaylist(m, 'Teste 20 (flow20)', { id: 0 }), msg)
    await sleep(400)
    const n0 = await st(() => window.__avdp.getState().playlist.length)
    await main.click('.playlist-items li:last-child .icon-btn')
    await sleep(200)
    const n1 = await st(() => window.__avdp.getState().playlist.length)
    await toastBtn('Desfazer')
    await sleep(200)
    const n2 = await st(() => window.__avdp.getState().playlist.length)
    const icons = await st(() => [...document.querySelectorAll('.playlist-head .icon-btn')].slice(0, 2).map((b) => b.querySelector('path').getAttribute('d').slice(0, 8)))
    check('9: tirar item avisa com Desfazer e volta; desfazer/refazer com ícone próprio', n1 === n0 - 1 && n2 === n0 && icons[0].startsWith('M9 14') && icons[1].startsWith('M15 14'), `${n0}→${n1}→${n2}; ${JSON.stringify(icons)}`)
    await st(() => window.__avdp.getState().removeFromPlaylist(window.__avdp.getState().playlist.length - 1))
    await sleep(300)

    // 1 + 5. excluir lista: pergunta com a quantidade, botão vermelho, foco em Cancelar; Esc cancela
    await main.click('.playlist-head .icon-btn.danger')
    await sleep(250)
    const a5 = await ask()
    check('5: excluir lista diz quantos itens; 1: botão vermelho e foco em Cancelar', !!a5 && /com \d+ ite(m|ns)\?/.test(a5.msg) && a5.okClass.includes('danger') && a5.focus === 'Cancelar', JSON.stringify(a5))
    await shot('flow20-excluir-lista')
    await main.keyboard.press('Escape')
    await sleep(200)
    check('1: Esc na pergunta cancela (a lista continua)', !(await ask()) && (await st(() => window.__avdp.getState().playlistId)) === s0.playlistId)

    // 3. monitor principal com a projeção aberta pede confirmação
    const mons = await inv('monitors_list')
    const prim = mons.find((m) => m.primary)
    if (prim) {
      await inv('capture_open')
      await st(() => window.__avdp.getState().setProjectionOpen(true))
      // começa "Em janela" (sem mover nada: só o valor salvo), para a escolha do principal ser uma mudança
      await st(() => window.__avdp.getState().saveSettings({ monitor: null }))
      await sleep(150)
      await main.selectOption('.monitor-select', String(prim.index))
      await sleep(250)
      const a3 = await ask()
      await main.keyboard.press('Escape')
      await sleep(200)
      const mon = await st(() => window.__avdp.getState().settings.monitor)
      check('3: levar a projeção aberta para o monitor principal pergunta antes; cancelar não muda', !!a3 && /monitor principal/.test(a3.msg) && mon === null, JSON.stringify({ msg: a3?.msg, mon }))
    } else console.log('(sem monitor principal na lista: 3 pulado)')

    // 4. editor com texto digitado: Esc pergunta; Esc na pergunta mantém o editor
    await st(() => window.__avdp.getState().setModal({ type: 'text', id: 0 }))
    await sleep(300)
    await main.fill('.modal input', 'Título que não pode sumir')
    await main.keyboard.press('Escape')
    await sleep(250)
    const a4 = await ask()
    await main.keyboard.press('Escape')
    await sleep(200)
    const still = await st(() => window.__avdp.getState().modal?.type)
    check('4: Esc no editor com texto pergunta "Descartar…"; cancelar mantém o editor', !!a4 && a4.ok === 'Descartar' && a4.focus === 'Cancelar' && still === 'text', JSON.stringify({ a4, still }))
    await main.click('.modal-foot button:has-text("Cancelar")')
    await sleep(200)
    // sem nada digitado, Esc fecha direto
    await st(() => window.__avdp.getState().setModal({ type: 'text', id: 0 }))
    await sleep(300)
    await main.keyboard.press('Escape')
    await sleep(200)
    check('4: editor sem mudança fecha com Esc sem perguntar', !(await ask()) && !(await st(() => window.__avdp.getState().modal)))

    // 10. busca geral: "Buscando…" antes da resposta, nunca "Nada encontrado" piscando
    await st(() => window.__avdp.getState().setModal({ type: 'search' }))
    await sleep(250)
    await main.keyboard.type('zzqx')
    const early = await st(() => document.querySelector('.palette-list li.empty')?.textContent ?? '')
    await sleep(900)
    const late = await st(() => document.querySelector('.palette-list li.empty')?.textContent ?? '')
    check('10: busca geral mostra "Buscando…" e só depois "Nada encontrado"', early === 'Buscando…' && late === 'Nada encontrado.', `${early} → ${late}`)
    await st(() => window.__avdp.getState().setModal(null))
    await sleep(500)

    // 11. Textos: Ctrl+F, ×, ↓/Enter (dois textos de teste, apagados no fim)
    for (const t of ['Flow20 primeiro', 'Flow20 segundo']) tmpTexts.push(await inv('text_save', { doc: { id: 0, title: t, body: `${t}: texto de teste.`, source: '' } }))
    await st(() => window.__avdp.getState().setTab('textos'))
    await sleep(400)
    await main.keyboard.press('Control+f')
    await sleep(150)
    const focused = await st(() => document.activeElement?.getAttribute('aria-label'))
    await main.keyboard.type('flow20', { delay: 60 })
    await sleep(500)
    const typed = await st(() => document.activeElement?.value)
    const hasX = (await main.$$('.panel .search-row .clear')).length === 1
    const nDocs = await st(() => document.querySelectorAll('.result-list li[role=option]').length)
    if (nDocs > 1) await main.keyboard.press('ArrowDown')
    await main.keyboard.press('Enter')
    await sleep(400)
    const opened = await st(() => ({ sel: document.querySelector('.result-list li.sel .r-title')?.textContent, item: window.__avdp.getState().item?.title }))
    check('11: Textos com Ctrl+F, × para limpar e ↓/Enter para abrir', focused === 'Buscar textos' && hasX && nDocs > 0 && typed === 'flow20' && opened.sel === opened.item, JSON.stringify({ focused, typed, hasX, nDocs, ...opened }))
    // 12. rótulo do botão ao lado de Projetar
    const lbl = await st(() => document.querySelector('.slides-view .toolbar button.primary + button')?.textContent.trim())
    check('12: botão ao lado de Projetar com rótulo ("Começar" fora do ar)', lbl === 'Começar', lbl)
    await main.click('.panel .search-row .clear')
    // Letras: depois do Ctrl+F, digitar não apaga a letra anterior (o campo era selecionado de novo a cada letra)
    await st(() => window.__avdp.getState().setTab('letras'))
    await sleep(400)
    await main.keyboard.press('Control+f')
    await main.keyboard.type('graca', { delay: 60 })
    await sleep(300)
    const songQ = await st(() => document.activeElement?.value)
    check('Letras e Textos: Ctrl+F e digitar guarda todas as letras', songQ === 'graca', songQ)
    await main.keyboard.press('Escape')

    // 14. traduções: aviso em linha, recolhível
    const multi = (await inv('msg_list', { q: { only_with_text: true, only_multi: true, limit: 50, offset: 0 } })).rows
    await st(() => window.__avdp.getState().setTab('mensagens'))
    let found = false
    for (const m of multi) {
      await st((id) => window.__avdpMsg.getState().open(id), m.id)
      await sleep(350)
      if (await st(() => !!document.querySelector('.choice-hint'))) {
        found = true
        break
      }
    }
    if (found) {
      const banner = (await main.$$('.banner.choice')).length
      await shot('flow20-traducoes')
      await main.click('.choice-hint button')
      await sleep(150)
      const gone = (await main.$$('.choice-hint')).length === 0 && (await main.$$('.tr-actions button.primary')).length === 1
      check('14: aviso de traduções em linha (sem faixa), dispensável; o botão de escolher fica', banner === 0 && gone)
    } else console.log('(nenhuma mensagem com traduções sem escolha na cópia: 14 pulado)')

    // 16. rótulos na importação de Bíblia
    await st(() => window.__avdp.getState().setModal({ type: 'settings', tab: 'biblias' }))
    await sleep(400)
    const lab = await st(() => [...document.querySelectorAll('.row3 label')].map((l) => l.firstChild.textContent.trim()))
    check('16: importação de Bíblia com rótulos visíveis', lab.join() === 'Sigla,Nome da versão,Licença / origem', JSON.stringify(lab))
    await st(() => window.__avdp.getState().setModal(null))
  } finally {
    for (const id of tmpTexts) await inv('text_delete', { id }).catch(() => {})
    await st((b) => {
      const s = window.__avdp.getState()
      s.endPresentation()
      s.setModal(null)
      s.saveSettings({ monitor: b.monitor, themeByKind: b.themeByKind })
      s.setTab(b.tab)
    }, s0)
    await sleep(500)
    await inv('projection_close').catch(() => {})
    await st(() => window.__avdp.setState({ projectionOpen: false, toasts: [] }))
  }
  console.log(`\n${results.filter(Boolean).length}/${results.length} verificações OK`)
}
