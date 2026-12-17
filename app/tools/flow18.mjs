// Rodada 1.7 (noite, item 3) — corridas do modo Holyrics apontadas na revisão (REVISAO-AD.md, achados 1, 2 e 3),
// contra um Holyrics SIMULADO que pode demorar a responder (o de verdade não é tocado; fotos numa pasta temporária).
//  B1a: Esc com o "fechar" do Holyrics demorando e outro slide projetado logo depois: a foto nova não pode sumir do disco.
//  B1b: Esc logo depois de projetar (foto em andamento): o slide não pode voltar ao Holyrics depois do Esc nem sobrar no disco.
//  B2:  foto no ar e, sem Esc, versículo pelo Holyrics (ShowVerse): a foto anterior sai do disco.
//  A11: abrir a projeção em janela depois da janela da foto (fora da tela) traz ela de volta para a tela.
//  B3:  com o AVDP já aberto, a 2ª instância com --holyrics limpa as sobras de uma queda (outro processo), não a foto no ar.
// Uso: node tools/cdp.mjs tools/flow18.mjs <pasta-de-prints>   (AVDP_EXE=<avdp-busca.exe do tauri dev> para o B3)
import http from 'node:http'
import { spawn } from 'node:child_process'
import { mkdtempSync, readdirSync, existsSync, rmSync, writeFileSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

export default async ({ main, projection }) => {
  const inv = (cmd, args = {}) => main.evaluate(([c, a]) => window.__TAURI_INTERNALS__.invoke(c, a), [cmd, args])
  const st = (fn, arg) => main.evaluate(fn, arg)
  const results = []
  const check = (name, ok, info = '') => {
    results.push(ok)
    console.log(`${ok ? 'OK ' : 'FALHOU'} ${name}${info ? ` — ${info}` : ''}`)
  }
  const sleep = (ms) => main.waitForTimeout(ms)
  await main.waitForFunction(() => window.__avdp && document.querySelector('.tabs'), null, { timeout: 60000 })
  await st(() => window.__avdp.getState().setModal(null))

  const got = []
  const delay = {}
  const server = http.createServer((req, res) => {
    let body = ''
    req.on('data', (c) => (body += c))
    req.on('end', () => {
      const action = new URL(req.url, 'http://x').pathname.replace('/api/', '')
      got.push({ action, data: body ? JSON.parse(body) : {}, at: Date.now() })
      setTimeout(() => {
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify({ status: 'ok', data: null }))
      }, delay[action] ?? 0)
    })
  })
  await new Promise((r) => server.listen(18092, '127.0.0.1', r))
  const lib = mkdtempSync(join(tmpdir(), 'avdp-holyrics-img-'))
  const live = join(lib, 'AVDP ao vivo')
  const fotos = () => (existsSync(live) ? readdirSync(live).sort() : [])
  const orig = await inv('get_settings')
  const before = await st(() => {
    const s = window.__avdp.getState()
    return { tab: s.tab, via: s.settings.bibleViaHolyrics, dir: s.settings.holyricsImageDir, mode: s.holyricsMode }
  })
  const msg = { kind: 'message', key: 'message:teste:18', title: 'Teste', ref: {}, slides: [{ text: 'Um', footer: 'x' }, { text: 'Dois', footer: 'x' }, { text: 'Três', footer: 'x' }] }
  const last = (a) => [...got].reverse().find((g) => g.action === a)
  try {
    await inv('set_setting', { key: 'holyrics', value: JSON.stringify({ host: '127.0.0.1', port: 18092, token: 'teste-simulado' }) })
    await st((d) => window.__avdp.getState().saveSettings({ bibleViaHolyrics: false, holyricsImageDir: d }), lib)
    await st(() => window.__avdp.getState().enterHolyricsMode())
    await sleep(1500)

    // B1a
    await st((m) => window.__avdp.getState().project(m, 0), msg)
    await sleep(900)
    delay.CloseCurrentPresentation = 500
    got.length = 0
    await st((m) => {
      const s = window.__avdp.getState()
      s.endPresentation()
      setTimeout(() => s.project(m, 1), 30)
    }, msg)
    await sleep(1800)
    const shown = last('ShowImage')?.data.file?.split('/').pop()
    check('B1a: Esc + outro slide logo depois: a foto no ar continua no disco', !!shown && fotos().includes(shown), `no ar ${shown}; disco ${JSON.stringify(fotos())}; ordem ${got.map((g) => g.action).join(',')}`)
    delete delay.CloseCurrentPresentation
    await st(() => window.__avdp.getState().endPresentation())
    await sleep(800)

    // B1b
    got.length = 0
    await st((m) => {
      const s = window.__avdp.getState()
      s.project(m, 2)
      setTimeout(() => s.endPresentation(), 15)
    }, msg)
    await sleep(1800)
    const order = got.map((g) => g.action)
    const lastClose = order.lastIndexOf('CloseCurrentPresentation')
    const lastShow = order.lastIndexOf('ShowImage')
    check('B1b: Esc com a foto em andamento: nada volta ao Holyrics depois do Esc e o disco fica limpo', lastClose >= 0 && lastShow < lastClose && fotos().length === 0, `ordem ${order.join(',')}; disco ${JSON.stringify(fotos())}`)

    // B2
    await st(() => window.__avdp.getState().saveSettings({ bibleViaHolyrics: true }))
    await st((m) => window.__avdp.getState().project(m, 0), msg)
    await sleep(900)
    const had = fotos().length
    got.length = 0
    const verse = { kind: 'verse', key: 'verse:teste18', title: 'João 3:16', ref: {}, slides: [{ text: 'Porque Deus…', footer: 'João 3:16', ref: { book: 43, chapter: 3, verse: 16 } }] }
    await st((v) => window.__avdp.getState().project(v, 0), verse)
    await sleep(900)
    check('B2: foto no ar e depois versículo pelo Holyrics: a foto sai do disco', had === 1 && got.some((g) => g.action === 'ShowVerse') && fotos().length === 0, `antes ${had}; depois ${JSON.stringify(fotos())}`)
    await st(() => window.__avdp.getState().endPresentation())
    await st(() => window.__avdp.getState().saveSettings({ bibleViaHolyrics: false }))
    await sleep(600)

    // B3
    if (process.env.AVDP_EXE) {
      await st((m) => window.__avdp.getState().project(m, 1), msg)
      await sleep(900)
      const onAir = fotos()
      mkdirSync(live, { recursive: true })
      writeFileSync(join(live, 'slide-99999-1.jpg'), 'sobra de uma queda')
      const p = spawn(process.env.AVDP_EXE, ['--holyrics'], { env: process.env, stdio: 'ignore' })
      const code = await new Promise((r) => {
        p.on('exit', r)
        setTimeout(() => r('não saiu'), 15000)
      })
      await sleep(700)
      check('B3: 2ª instância com --holyrics limpa a sobra de outro processo e mantém a foto no ar', code === 0 && !fotos().includes('slide-99999-1.jpg') && onAir.length === 1 && fotos().includes(onAir[0]), `saída ${code}; antes ${JSON.stringify(onAir)} + sobra; depois ${JSON.stringify(fotos())}`)
      await st(() => window.__avdp.getState().endPresentation())
      await sleep(600)
    } else console.log('(sem AVDP_EXE: B3 pulado)')

    // A11: a janela da foto mora fora da tela; abrir a projeção "Em janela" depois disso traz ela para a tela
    await inv('capture_open')
    await sleep(400)
    await inv('projection_open', { monitor: null })
    await sleep(600)
    const pos = await projection()?.evaluate(() => [window.screenX, window.screenY])
    check('A11: projeção em janela depois da foto do Holyrics aparece na tela', !!pos && pos[0] > -10000 && pos[1] > -10000, JSON.stringify(pos))
    await inv('projection_close')
  } finally {
    await inv('set_setting', { key: 'holyrics', value: orig.holyrics ?? '' })
    await st((b) => {
      const s = window.__avdp.getState()
      s.endPresentation()
      s.saveSettings({ bibleViaHolyrics: b.via, holyricsImageDir: b.dir })
      window.__avdp.setState({ holyricsMode: b.mode })
      s.setTab(b.tab)
      document.title = 'AVDP Busca'
    }, before)
    await sleep(700)
    await inv('projection_close').catch(() => {})
    await st(() => window.__avdp.setState({ projectionOpen: false }))
    await new Promise((r) => server.close(r))
    rmSync(lib, { recursive: true, force: true })
  }
  console.log(`\n${results.filter(Boolean).length}/${results.length} verificações OK`)
}
