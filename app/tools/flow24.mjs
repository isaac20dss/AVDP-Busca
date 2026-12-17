// Rodada 1.7 (Eras Completo, BRIEF-ERAS-COMPLETO.md): o livro das Eras inteiro como uma entrada só.
// SÓ com AVDP_DATA_DIR numa cópia do banco COMPLETO (as Eras com página do livro). Projeta e encerra no fim; tira da
// lista o item que põe. Uso: node tools/cdp.mjs tools/flow24.mjs <pasta-de-prints>
export default async ({ main, shot }) => {
  const results = []
  const check = (name, ok, info = '') => {
    results.push(ok)
    console.log(`${ok ? 'OK ' : 'FALHOU'} ${name}${info ? ` — ${info}` : ''}`)
  }
  const sleep = (ms) => main.waitForTimeout(ms)
  const st = (fn, arg) => main.evaluate(fn, arg)
  await main.waitForFunction(() => window.__avdp && window.__avdpMsg && document.querySelector('.tabs'), null, { timeout: 60000 })
  await main.setViewportSize({ width: 1366, height: 768 })
  const s0 = await st(() => {
    const s = window.__avdp.getState()
    s.setModal(null)
    return { tab: s.tab, view: s.settings.msgView, list: s.playlist.length }
  })
  const count = () => st(() => document.querySelector('.find-count')?.textContent ?? '')
  const where = () => st(() => document.querySelector('.book-where')?.textContent ?? '')
  // a busca roda com o texto "atrasado" (useDeferredValue): espera o contador mudar, com prazo
  const find = async (q) => {
    const before = await count()
    await main.fill('.find-bar input', q)
    await main.waitForFunction((b) => (document.querySelector('.find-count')?.textContent ?? '') !== b, before, { timeout: 5000 }).catch(() => {})
    await sleep(300)
  }
  const openBook = async () => {
    await main.locator('li.book-line').click()
    await main.waitForFunction(() => window.__avdpMsg.getState().group?.id === -1 && document.querySelectorAll('.reader-body .chapter-head').length >= 10, null, { timeout: 20000 })
  }
  try {
    await st(() => {
      const s = window.__avdp.getState()
      s.setTab('mensagens')
      s.saveSettings({ msgView: 'paragrafos' })
    })
    await sleep(400)
    await main.locator('.pane.left button', { hasText: 'Mensagens' }).first().click()
    await main.locator('button', { hasText: /^Eras$/ }).first().click()
    await main.waitForSelector('li.book-line', { timeout: 10000 })
    await sleep(300)
    const first = await st(() => document.querySelector('.result-list li')?.textContent ?? '')
    check('o Completo é a 1ª entrada das Eras', /Uma Exposição das Sete Eras da Igreja - Completo/.test(first), first.slice(0, 70))
    const badge = await st(() => {
      const b = document.querySelector('li.book-line .badge').getBoundingClientRect()
      const t = document.querySelector('li.book-line .r-sub .muted').getBoundingClientRect()
      return { h: Math.round(b.height), mid: Math.round(b.top + b.height / 2 - (t.top + t.height / 2)), text: document.querySelector('li.book-line .badge').textContent }
    })
    check('selo "Livro completo": pílula pequena na linha do "10 capítulos"', badge.h >= 16 && badge.h <= 20 && Math.abs(badge.mid) <= 2 && badge.text === 'Livro completo', JSON.stringify(badge))
    await shot('depois-lista-eras')

    // abrir: medida (a 1ª lê os 10 capítulos; a 2ª é a que o operador sente no culto)
    let t0 = await st(() => performance.now())
    await openBook()
    const frame = () => st(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(performance.now())))))
    const open1 = Math.round((await frame()) - t0)
    await main.locator('.result-list li', { hasText: 'ERAS-01' }).first().click()
    await main.waitForFunction(() => window.__avdpMsg.getState().group?.code === 'ERAS-01', null, { timeout: 10000 })
    await sleep(300)
    t0 = await st(() => performance.now())
    await openBook()
    const open2 = Math.round((await frame()) - t0)
    console.log(`medida: abrir o Completo ${open1} ms (1ª vez) · ${open2} ms (de novo)`)
    await sleep(300)

    const heads = await st(() => [...document.querySelectorAll('.chapter-head')].map((h) => h.textContent))
    check('abre com as 10 divisórias de capítulo, em ordem', heads.length === 10 && /^Capítulo 1/.test(heads[0]) && /^Capítulo 10/.test(heads[9]), `${heads.length}`)
    check('divisória da era: era, período e mensageiro do livro', /3ª era · Pérgamo/.test(heads[4]) && /312–606/.test(heads[4]) && /mensageiro: Martin/.test(heads[4]), heads[4])
    check('Laodicéia sem mensageiro (o livro não diz); Patmos sem era', /7ª era · Laodicéia/.test(heads[8]) && !/mensageiro/.test(heads[8]) && !/era ·/.test(heads[1]), `${heads[8]} | ${heads[1]}`)
    const top = await st(() => {
      const b = document.querySelector('.reader-body').getBoundingClientRect()
      const h = document.querySelector('.chapter-head').getBoundingClientRect()
      return h.top >= b.top - 1 && h.top < b.top + 60
    })
    check('abre do começo, com a abertura do capítulo 1 à vista', top)
    await shot('depois-aberto')
    check('o cabeçalho diz que é o livro completo (o título longo corta)', (await st(() => document.querySelector('.center-title > span')?.textContent)) === 'Livro completo · 10 capítulos')

    // indicador muda ao rolar
    const w0 = await where()
    await st(() => document.querySelector('.reader-body').scrollBy(0, 40000))
    await sleep(500)
    const w1 = await where()
    check('o indicador do topo muda ao rolar', /^Cap\. 1 · Revelação · pág\. 1$/.test(w0) && w1 !== w0 && /· pág\. \d+$/.test(w1), `${w0} → ${w1}`)

    // rolar: quadros longos (o que engasga a mão do operador)
    const scroll = await st(
      () =>
        new Promise((done) => {
          const body = document.querySelector('.reader-body')
          body.scrollTop = 0
          let last = performance.now()
          let worst = 0
          let long = 0
          let n = 0
          const step = () => {
            const now = performance.now()
            const d = now - last
            last = now
            if (n > 0) {
              worst = Math.max(worst, d)
              if (d > 50) long++
            }
            body.scrollBy(0, 400)
            if (++n < 120) requestAnimationFrame(step)
            else done({ worst: Math.round(worst), long })
          }
          requestAnimationFrame(step)
        }),
    )
    console.log(`medida: rolar 120 quadros × 400 px — pior quadro ${scroll.worst} ms, quadros acima de 50 ms: ${scroll.long}`)
    check('rolar sem engasgo (nenhum quadro acima de 100 ms)', scroll.worst <= 100, `${scroll.worst} ms`)

    // sumário: 10 capítulos, o atual aceso; clicar leva ao começo do capítulo e põe o 1º bloco na prévia
    await main.click('.book-where')
    await main.waitForSelector('.book-toc', { timeout: 3000 })
    const toc = await st(() => ({ n: document.querySelectorAll('.book-toc [role="menuitem"]').length, cur: document.querySelector('.book-toc [aria-current="true"]')?.textContent ?? '', focus: document.activeElement?.getAttribute('aria-current') === 'true' }))
    check('sumário com os 10 capítulos e a parte atual acesa (com o foco)', toc.n === 10 && !!toc.cur && toc.focus, `${toc.n} · ${toc.cur.slice(0, 40)}`)
    await shot('depois-sumario')
    await main.keyboard.press('Escape')
    await sleep(200)
    check('Esc fecha o sumário', !(await main.$('.book-toc')))
    await main.click('.book-where')
    await main.locator('.book-toc button', { hasText: 'Éfeso' }).click()
    await sleep(700)
    const cap3 = await st(() => {
      const b = document.querySelector('.reader-body').getBoundingClientRect()
      const h = document.querySelector('[data-chapter="3"]').getBoundingClientRect()
      const s = window.__avdpMsg.getState()
      return { top: Math.round(h.top - b.top), focus: s.paras.find((p) => p.seq === s.focusSeq), first: s.chapters[2]?.first }
    })
    check('clicar no capítulo leva ao começo dele (abertura no alto, 1º bloco na prévia)', cap3.top >= -2 && cap3.top < 40 && cap3.focus?.seq === cap3.first && /^Cap\. 3 · Éfeso · pág\. 51$/.test(await where()), `${cap3.top} px · ${await where()}`)
    await shot('depois-capitulo-3')

    // página e busca no livro inteiro
    await find('60')
    const c60 = await count()
    const pg60 = await st(() => [...new Set([...document.querySelectorAll('.para.pg')].map((e) => window.__avdpMsg.getState().paras[+e.dataset.seq].page))])
    check('"60" vai à pág. 60 dentro do Completo, sem "outro capítulo"', /^pág\. 60 · \d+ blocos?$/.test(c60) && JSON.stringify(pg60) === '[60]' && !(await main.$('.find-where')), c60)
    await shot('depois-pag-60')
    await find('30')
    check('pág. 30 (antes era "está em outro capítulo") fica no livro', (await count()).startsWith('pág. 30 · ') && !(await main.$('.find-where')), await count())
    await find('84')
    check('pág. sem bloco próprio (84) cai no bloco que continua nela', (await count()) === 'pág. 84 · no bloco da 83', await count())
    await find('500')
    check('página fora do livro: "O livro vai da pág. 1 à 340"', (await count()) === 'O livro vai da pág. 1 à 340', await count())
    await find('Wesley')
    const cw = await count()
    check('palavra procura no livro inteiro e o contador diz o capítulo', /^1\/\d+ · \S+/.test(cw) && +cw.split('/')[1].split(' ')[0] > 3, cw)
    await find('estrela')
    await sleep(400)
    const fp = await st(() => {
      const s = window.__avdpMsg.getState()
      return s.paras.find((p) => p.seq === s.focusSeq)?.page
    })
    check('busca no meio da tela: o indicador diz a página do resultado (a mesma da prévia)', (await where()).endsWith(`· pág. ${fp}`), `${await where()} · foco na pág. ${fp}`)
    // várias palavras: o bloco com só parte delas não é resultado, mas a palavra que tem continua realçada (como na 1.6.0)
    await find('estrela anjo')
    const hl = await st(() => {
      const rows = [...document.querySelectorAll('.reader-body .para')]
      const part = rows.filter((r) => !r.classList.contains('match') && r.querySelector('mark'))
      const res = rows.filter((r) => r.classList.contains('match'))
      return { resultados: res.length, comMarca: res.filter((r) => r.querySelector('mark')).length, parciaisRealcadas: part.length, exemplo: part[0]?.querySelector('mark')?.textContent ?? '' }
    })
    check('várias palavras: bloco com só uma delas mantém o realce dela', hl.resultados > 0 && hl.comMarca === hl.resultados && hl.parciaisRealcadas > 10, JSON.stringify(hl))
    const partRow = main.locator('.reader-body .para:not(.match):has(mark)').first()
    await partRow.evaluate((e) => e.scrollIntoView({ block: 'center' }))
    await sleep(400)
    await shot('depois-realce-varias-palavras')
    await find('')

    // projetar um bloco do cap. 5: rodapé do ERAS-05
    const c5 = await st(() => window.__avdpMsg.getState().chapters.find((c) => c.code === 'ERAS-05'))
    const row = main.locator(`.reader-body [data-seq="${c5.first + 4}"]`)
    await row.scrollIntoViewIfNeeded()
    await row.click()
    await sleep(200)
    await row.dblclick()
    await sleep(500)
    const air = await st(() => {
      const s = window.__avdp.getState()
      return { footer: s.live?.slides[s.liveIndex]?.footer ?? '', key: s.live?.key }
    })
    check('projetar um bloco do cap. 5 mostra o rodapé do ERAS-05', /^ERAS-05 · A Era da Igreja de Pérgamo · pág\. \d+$/.test(air.footer), air.footer)
    await shot('depois-projetando-cap5')
    const pv = await st(() => document.querySelector('.live-what')?.textContent ?? '')
    check('a prévia diz o capítulo e a página do slide', /^Eras Completo · Pérgamo · pág\. \d+ \(/.test(pv), pv)

    // adicionar à lista guarda o capítulo e o bloco reais
    await main.locator('.center-head button', { hasText: 'Lista' }).click()
    await sleep(300)
    const added = await st(() => {
      const p = window.__avdp.getState().playlist
      return { n: p.length, last: p[p.length - 1] }
    })
    const ref = JSON.parse(added.last?.ref ?? '{}')
    check('adicionar à lista guarda o capítulo real (ERAS-05, tradução e bloco dele)', added.n === s0.list + 1 && ref.groupId === c5.groupId && ref.variantId === c5.variantId && ref.seq === 4 && /^ERAS-05 /.test(added.last.label), `${JSON.stringify(ref)} · ${added.last?.label.slice(0, 50)}`)

    // trecho que atravessa capítulos (botão Trecho: clique no começo e no fim): cada slide com o rodapé do seu capítulo
    const c4 = await st(() => window.__avdpMsg.getState().chapters.find((c) => c.code === 'ERAS-04'))
    await main.locator('.center-head button', { hasText: 'Trecho' }).click()
    for (const [seq, dx] of [
      [c4.last, 30],
      [c5.first, 80],
    ]) {
      // no centro do leitor: embaixo fica o aviso "Adicionado à lista" e o clique cairia nele
      const el = main.locator(`.reader-body [data-seq="${seq}"] p`)
      await el.evaluate((e) => e.scrollIntoView({ block: 'center' }))
      await sleep(350)
      const bb = await el.boundingBox()
      await main.mouse.click(bb.x + dx, bb.y + 10)
      await sleep(250)
    }
    await sleep(300)
    const tr = await st(() => (window.__avdpMsg.getState().trecho?.slides ?? []).map((s) => s.footer.split(' · ')[0]))
    check('trecho que atravessa o fim do cap. 4 e o começo do 5: rodapé de cada capítulo', tr[0] === 'ERAS-04' && tr[tr.length - 1] === 'ERAS-05', JSON.stringify(tr))
    await main.locator('.trecho-bar button', { hasText: 'Limpar' }).click().catch(() => {})

    // modo Slides: a divisória acompanha o texto dentro do cartão
    await st(() => window.__avdp.getState().saveSettings({ msgView: 'slides' }))
    await sleep(900)
    const al = await st(() => {
      const h = document.querySelector('.chapter-head h2')?.getBoundingClientRect().left
      const t = document.querySelector('.reader-body .chunk p, .reader-body .chunk')
      const r = document.createRange()
      const tn = [...t.querySelectorAll('*'), t].flatMap((e) => [...e.childNodes]).find((n) => n.nodeType === 3 && n.textContent.trim())
      r.selectNodeContents(tn)
      return { h, t: r.getBoundingClientRect().left }
    })
    check('modo Slides: a divisória alinha com o texto do cartão (até 2 px)', Math.abs(al.h - al.t) <= 2, JSON.stringify(al))
    await shot('depois-modo-slides')
    await st(() => window.__avdp.getState().saveSettings({ msgView: 'paragrafos' }))
    await sleep(600)

    // Ctrl+K "eras 120": abre o Completo na pág. 120
    await main.keyboard.press('Control+k')
    await main.waitForSelector('.palette', { timeout: 3000 })
    await main.fill('.palette-input input', 'eras 120')
    await main.waitForSelector('.palette-item', { timeout: 5000 })
    await sleep(300)
    const sub = await st(() => document.querySelector('.palette-item')?.textContent ?? '')
    check('Ctrl+K "eras 120" diz o capítulo antes do Enter', /Cap\. 4 · A Era da Igreja de Esmirna · abrir no livro completo/.test(sub), sub)
    await shot('depois-ctrl-k')
    await main.keyboard.press('Enter')
    await main.waitForFunction(() => (document.querySelector('.find-count')?.textContent ?? '').startsWith('pág. 120 · '), null, { timeout: 8000 }).catch(() => {})
    await sleep(500)
    check('Ctrl+K "eras 120" abre o Completo na pág. 120', (await st(() => window.__avdpMsg.getState().group?.id)) === -1 && (await count()).startsWith('pág. 120 · ') && /^Cap\. 4 · Esmirna · pág\. 120$/.test(await where()), `${await count()} · ${await where()}`)
  } finally {
    await st((b) => {
      const s = window.__avdp.getState()
      s.setModal(null)
      s.endPresentation()
      const p = s.playlist
      if (p.length > b.list) s.removeFromPlaylist(p.length - 1)
      s.saveSettings({ msgView: b.view })
      s.setTab(b.tab)
    }, s0)
  }
  console.log(`\n${results.filter(Boolean).length}/${results.length} verificações OK`)
}
