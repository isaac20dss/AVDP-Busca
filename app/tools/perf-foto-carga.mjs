// Rodada 1.7 (noite, item 3, suspeita A1 da REVISAO-AD): foto velha com a máquina sob carga? Ocupa todos os núcleos
// (um processo em laço por núcleo, baixa prioridade não: prioridade normal), projeta 40 slides diferentes seguidos no
// modo Holyrics (tema com imagem de fundo) e confere que cada foto que chega ao Holyrics SIMULADO é diferente da anterior
// (foto igual = pegou o quadro de antes). Fotos numa pasta temporária. Uso: node tools/cdp.mjs tools/perf-foto-carga.mjs <pasta>
import http from 'node:http'
import { createHash } from 'node:crypto'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir, cpus } from 'node:os'
import { spawn } from 'node:child_process'
import { join } from 'node:path'
export default async ({ main }) => {
  const inv = (c, a = {}) => main.evaluate(([c, a]) => window.__TAURI_INTERNALS__.invoke(c, a), [c, a])
  const lib = mkdtempSync(join(tmpdir(), 'avdp-stale-'))
  const shots = []
  const times = []
  let w = null
  const srv = http.createServer((q, r) => {
    let b = ''
    q.on('data', (c) => (b += c))
    q.on('end', () => {
      if (q.url.includes('ShowImage')) {
        const f = JSON.parse(b).file
        shots.push(createHash('md5').update(readFileSync(join(lib, f))).digest('hex'))
        w?.()
        w = null
      }
      r.end('{"status":"ok"}')
    })
  })
  await new Promise((r) => srv.listen(18093, '127.0.0.1', r))
  const orig = (await inv('get_settings')).holyrics ?? ''
  await inv('set_setting', { key: 'holyrics', value: JSON.stringify({ host: '127.0.0.1', port: 18093, token: 'x' }) })
  const dir0 = await main.evaluate(() => window.__avdp.getState().settings.holyricsImageDir)
  const burn = cpus().map(() => spawn(process.execPath, ['-e', 'for(;;){}'], { stdio: 'ignore' }))
  try {
    await main.evaluate((d) => { const s = window.__avdp.getState(); s.enterHolyricsMode(); s.saveSettings({ holyricsImageDir: d }) }, lib)
    await main.waitForTimeout(1500)
    const m = { kind: 'message', key: 'message:stale', title: 'S', ref: {}, slides: Array.from({ length: 40 }, (_, i) => ({ text: `Slide número ${i} ` + 'palavra '.repeat(i % 7 + 1), footer: '§' + i })) }
    for (let i = 0; i < 40; i++) {
      const t0 = Date.now()
      const got = new Promise((res) => { w = () => { times.push(Date.now() - t0); res() }; setTimeout(res, 5000) })
      await main.evaluate(([x, k]) => window.__avdp.getState().project(x, k), [m, i])
      await got
      await main.waitForTimeout(60 + (i % 5) * 40)
    }
    let dup = 0
    for (let i = 1; i < shots.length; i++) if (shots[i] === shots[i - 1]) dup++
    const ms = times.sort((a, b) => a - b)
    console.log(`carga em ${burn.length} núcleos: fotos ${shots.length}/40, iguais à anterior ${dup}; projetar→ShowImage mediana ${ms[20]} ms, pior ${ms[ms.length - 1]} ms`)
    console.log(dup === 0 && shots.length === 40 ? 'OK nenhuma foto velha sob carga' : 'FALHOU foto velha sob carga')
  } finally {
    for (const b of burn) b.kill()
    await main.evaluate((d) => { const s = window.__avdp.getState(); s.endPresentation(); s.saveSettings({ holyricsImageDir: d }) }, dir0)
    await inv('set_setting', { key: 'holyrics', value: orig })
    srv.close()
    rmSync(lib, { recursive: true, force: true })
  }
}
