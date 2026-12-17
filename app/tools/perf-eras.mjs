// Régua do Eras Completo no app de PRODUÇÃO (sem os atalhos de teste): abrir o livro, busca de palavra e rolagem rápida.
// Abre o exe sozinho numa cópia do banco, mede e fecha a árvore dele em qualquer saída.
//   node tools/perf-eras.mjs <exe> <pasta-de-dados-de-teste>/br.avdp.busca
// Última linha: JSON plano {métrica: número} (para o regua-ab.mjs da skill otimizar-projetos).
import { spawn, spawnSync } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright-core'

const [exe, dataDir] = process.argv.slice(2)
if (!exe || !dataDir) throw new Error('uso: node tools/perf-eras.mjs <exe> <cópia>/br.avdp.busca')
if (!/scratchpad|ClaudeTmp|teste-dados/i.test(dataDir)) throw new Error(`pasta de dados não parece de teste: ${dataDir}`)
const port = 9300 + Math.floor(Math.random() * 300)
const child = spawn(exe, [], {
  env: { ...process.env, AVDP_DATA_DIR: dataDir, WEBVIEW2_USER_DATA_FOLDER: mkdtempSync(join(tmpdir(), 'avdp-wv-')), WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS: `--remote-debugging-port=${port}` },
  stdio: 'ignore',
})
const kill = () => spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' })
process.on('exit', kill)
process.on('SIGINT', () => process.exit(130))
const deadline = (p, ms, step) => Promise.race([p, new Promise((_, r) => setTimeout(() => r(new Error(`prazo estourado: ${step}`)), ms))])
const med = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)]

let browser
for (let i = 0; i < 60 && !browser; i++) {
  browser = await chromium.connectOverCDP(`http://127.0.0.1:${port}`).catch(() => null)
  if (!browser) await new Promise((r) => setTimeout(r, 500))
}
if (!browser) throw new Error('o app não abriu a porta de depuração')
let main
for (let i = 0; i < 40 && !main; i++) {
  main = browser.contexts().flatMap((c) => c.pages()).find((p) => /tauri\.localhost|localhost/.test(p.url()) && !/projection|stage/.test(p.url()))
  if (!main) await new Promise((r) => setTimeout(r, 250))
}
if (!main) throw new Error('sem a página do app')
await deadline(main.waitForFunction(() => document.readyState === 'complete' && document.querySelector('.tabs'), null, { timeout: 60000 }), 65000, 'página do app')
const info = await main.evaluate(() => window.__TAURI_INTERNALS__.invoke('app_info'))
if (!/scratchpad|ClaudeTmp|teste-dados/i.test(info.data_dir)) throw new Error(`o app abriu dados que não são de teste: ${info.data_dir}`)
await main.setViewportSize({ width: 1366, height: 768 })
const r = {}

// abrir o livro pela lista das Eras
await main.locator('.tabs button', { hasText: 'Mensagens' }).first().click()
await main.locator('.pane.left button', { hasText: 'Mensagens' }).first().click()
await main.locator('button', { hasText: /^Eras$/ }).first().click()
await deadline(main.waitForSelector('li.book-line', { timeout: 20000 }), 21000, 'entrada do livro')
await main.waitForTimeout(800)
const openBook = () =>
  main.evaluate(async () => {
    const t = performance.now()
    document.querySelector('li.book-line').click()
    while (document.querySelectorAll('.reader-body .chapter-head').length < 10 && performance.now() - t < 20000) await new Promise((res) => setTimeout(res, 5))
    await new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)))
    return performance.now() - t
  })
r.abrir_1a_ms = Math.round(await deadline(openBook(), 25000, 'abrir 1ª'))
const opens = []
for (let i = 0; i < 3; i++) {
  await main.locator('.result-list li', { hasText: 'ERAS-01' }).first().click()
  await main.waitForFunction(() => document.querySelectorAll('.reader-body .chapter-head').length === 0, null, { timeout: 10000 })
  await main.waitForTimeout(400)
  opens.push(await deadline(openBook(), 25000, 'abrir de novo'))
}
r.abrir_ms = Math.round(med(opens))
await main.waitForTimeout(600)

// busca de palavra no livro inteiro: do texto no campo até o contador "1/N · capítulo" e 2 quadros
const search = (q) =>
  main.evaluate(async (q) => {
    const input = document.querySelector('.find-bar input')
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set
    set.call(input, '')
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)))
    await new Promise((res) => setTimeout(res, 200))
    let worst = 0
    const po = new PerformanceObserver((l) => l.getEntries().forEach((e) => (worst = Math.max(worst, e.duration))))
    po.observe({ type: 'long-animation-frame' })
    const t = performance.now()
    set.call(input, q)
    input.dispatchEvent(new Event('input', { bubbles: true }))
    const c = () => document.querySelector('.find-count')?.textContent ?? ''
    while (!/^1\/\d+/.test(c()) && performance.now() - t < 10000) await new Promise((res) => setTimeout(res, 2))
    await new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)))
    const ms = performance.now() - t
    await new Promise((res) => setTimeout(res, 50))
    po.disconnect()
    return { ms, worst, count: c() }
  }, q)
const runs = []
for (let i = 0; i < 5; i++) runs.push(await deadline(search('estrela'), 15000, 'busca'))
// confere que a busca rodou de verdade no livro inteiro (o contador diz o capítulo e há resultados em vários)
if (!runs.every((x) => /^1\/(\d+) · \S/.test(x.count) && +x.count.split('/')[1].split(' ')[0] > 10)) throw new Error(`a busca não achou no livro inteiro: ${runs.map((x) => x.count)}`)
r.busca_palavra_ms = Math.round(med(runs.map((x) => x.ms)))
r.busca_pior_quadro_ms = Math.round(med(runs.map((x) => x.worst)))
console.log(`busca "estrela": ${runs.map((x) => Math.round(x.ms)).join(' ')} ms · ${runs[0].count}`)
// digitar letra a letra (o operador digita; cada letra refaz a busca)
r.digitar_ms = Math.round(
  await deadline(
    main.evaluate(async () => {
      const input = document.querySelector('.find-bar input')
      const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set
      set.call(input, '')
      input.dispatchEvent(new Event('input', { bubbles: true }))
      await new Promise((res) => setTimeout(res, 300))
      const t = performance.now()
      for (const s of ['e', 'es', 'est', 'estr', 'estre', 'estrel', 'estrela']) {
        set.call(input, s)
        input.dispatchEvent(new Event('input', { bubbles: true }))
        await new Promise((res) => requestAnimationFrame(res))
      }
      while (!/^1\/\d+/.test(document.querySelector('.find-count')?.textContent ?? '') && performance.now() - t < 10000) await new Promise((res) => setTimeout(res, 2))
      await new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)))
      return performance.now() - t
    }),
    20000,
    'digitar',
  ),
)
await main.evaluate(() => {
  const input = document.querySelector('.find-bar input')
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, '')
  input.dispatchEvent(new Event('input', { bubbles: true }))
})
await main.waitForTimeout(500)

// rolagem rápida: 3 × (120 quadros × 400 px) do começo do livro; intervalo entre quadros
const scrolls = []
for (let k = 0; k < 3; k++) {
  scrolls.push(
    await deadline(
      main.evaluate(
        () =>
          new Promise((done) => {
            const body = document.querySelector('.reader-body')
            body.scrollTop = 0
            setTimeout(() => {
              const where0 = document.querySelector('.book-where')?.textContent
              const ds = []
              let last = performance.now()
              let n = 0
              const step = () => {
                const now = performance.now()
                if (n > 0) ds.push(now - last)
                last = now
                body.scrollBy(0, 400)
                if (++n < 120) requestAnimationFrame(step)
                else
                  setTimeout(() => {
                    ds.sort((a, b) => a - b)
                    done({ p95: ds[Math.floor(ds.length * 0.95)], worst: ds[ds.length - 1], over50: ds.filter((d) => d > 50).length, top: body.scrollTop, moved: document.querySelector('.book-where')?.textContent !== where0 })
                  }, 300)
              }
              requestAnimationFrame(step)
            }, 400)
          }),
      ),
      30000,
      'rolar',
    ),
  )
}
if (!scrolls.every((s) => s.top > 30000 && s.moved)) throw new Error(`a rolagem não andou: ${JSON.stringify(scrolls)}`)
r.rolar_p95_ms = Math.round(med(scrolls.map((s) => s.p95)))
r.rolar_pior_ms = Math.round(med(scrolls.map((s) => s.worst)))
r.rolar_acima50 = med(scrolls.map((s) => s.over50))
await browser.close().catch(() => {})
kill()
console.log(JSON.stringify(r))
process.exit(0)
