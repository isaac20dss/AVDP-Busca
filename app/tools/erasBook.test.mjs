// Teste do livro das Eras inteiro (src/lib/erasBook.ts) sem abrir o app: node tools/erasBook.test.mjs
// (Node 23.6+ lê o .ts direto). Contrato: docs/rodada-1.7/CONTRATO-ERAS-COMPLETO.md.
import assert from 'node:assert/strict'
import { ERAS_BOOK_ID, bookSlides, chapterAt, chapterInfo, joinChapters } from '../src/lib/erasBook.ts'

let ok = 0
const t = (name, fn) => {
  fn()
  ok++
  console.log(`ok  ${name}`)
}

const para = (seq, page, text) => ({ id: 1000 * page + seq, num: seq + 1, seq, page, text })
// três capítulos, vindos fora de ordem do banco (como o msg_list pode devolver)
const src = [
  { groupId: 1338, variantId: 2165, code: 'ERAS-10', title: 'Um Resumo das Eras', paras: [para(0, 327, 'Resumo um.'), para(1, 328, 'Resumo dois.')] },
  { groupId: 1331, variantId: 2158, code: 'ERAS-03', title: 'A Era da Igreja de Éfeso', paras: [para(0, 51, 'Éfeso um.'), para(1, 51, 'Éfeso dois.'), para(2, 60, 'Éfeso três.')] },
  { groupId: 1330, variantId: 2157, code: 'ERAS-02', title: 'A Visão de Patmos', paras: [para(0, 29, 'Patmos um.')] },
  { groupId: 1335, variantId: 2162, code: 'ERAS-07', title: 'A Era da Igreja de Sardes', paras: [] },
]
const book = joinChapters(src)
const opt = { maxLines: 0, titleSlide: false, chunkChars: 420, autoChunk: true }

t('id virtual negativo (nunca vai ao Rust)', () => assert.ok(ERAS_BOOK_ID < 0))

t('capítulos em ordem pelo código; capítulo sem texto fica de fora', () => {
  assert.deepEqual(
    book.chapters.map((c) => c.code),
    ['ERAS-02', 'ERAS-03', 'ERAS-10'],
  )
  assert.deepEqual(
    book.chapters.map((c) => c.n),
    [2, 3, 10],
  )
})

t('seq global e contínuo; num, página e texto do capítulo preservados; origem certa', () => {
  assert.deepEqual(
    book.paras.map((p) => p.seq),
    [0, 1, 2, 3, 4, 5],
  )
  assert.deepEqual(
    book.paras.map((p) => p.num),
    [1, 1, 2, 3, 1, 2],
  )
  assert.deepEqual(
    book.paras.map((p) => p.page),
    [29, 51, 51, 60, 327, 328],
  )
  const efeso3 = book.paras[3]
  assert.equal(efeso3.text, 'Éfeso três.')
  assert.equal(efeso3.srcSeq, 2)
  assert.equal(book.chapters[efeso3.ch].variantId, 2158)
  assert.equal(efeso3.id, 60002) // id do banco não muda
})

t('faixa de cada capítulo: primeiro/último bloco e páginas', () => {
  const [p, e, r] = book.chapters
  assert.deepEqual([p.first, p.last, p.pages], [0, 0, [29, 29]])
  assert.deepEqual([e.first, e.last, e.pages], [1, 3, [51, 60]])
  assert.deepEqual([r.first, r.last, r.pages], [4, 5, [327, 328]])
})

t('capítulo de um bloco: começo, meio, fim e fora', () => {
  assert.equal(chapterAt(book.chapters, 0).code, 'ERAS-02')
  assert.equal(chapterAt(book.chapters, 2).code, 'ERAS-03')
  assert.equal(chapterAt(book.chapters, 3).code, 'ERAS-03')
  assert.equal(chapterAt(book.chapters, 5).code, 'ERAS-10')
  assert.equal(chapterAt(book.chapters, 6), null)
  assert.equal(chapterAt(book.chapters, -1), null)
})

t('slides do livro: rodapé do capítulo de cada bloco, com pág.', () => {
  const s = bookSlides(book.paras, book.chapters, { footer: '{codigo} · {titulo} · §{num}' }, opt)
  assert.equal(s.length, 6)
  assert.equal(s[0].footer, 'ERAS-02 · A Visão de Patmos · pág. 29')
  assert.equal(s[3].footer, 'ERAS-03 · A Era da Igreja de Éfeso · pág. 60')
  assert.equal(s[5].footer, 'ERAS-10 · Um Resumo das Eras · pág. 328')
  assert.equal(s[3].label, 'Éfeso · pág. 60') // crítico #5: o rótulo diz o capítulo (prévia e ao vivo)
})

t('trecho que atravessa capítulos: cada pedaço com o rodapé do seu capítulo', () => {
  const sub = [
    { ...book.paras[3], text: 'três.' },
    { ...book.paras[4], text: 'Resumo' },
  ]
  const s = bookSlides(sub, book.chapters, {}, opt)
  assert.deepEqual(
    s.map((x) => x.footer.split(' · ')[0]),
    ['ERAS-03', 'ERAS-10'],
  )
})

t('quadro das eras (folha 6 do livro): 7 eras em ordem; Laodiceia sem mensageiro', () => {
  const eras = ['ERAS-03', 'ERAS-04', 'ERAS-05', 'ERAS-06', 'ERAS-07', 'ERAS-08', 'ERAS-09'].map((c) => chapterInfo(c).era)
  assert.deepEqual(
    eras.map((e) => e.n),
    [1, 2, 3, 4, 5, 6, 7],
  )
  assert.deepEqual(
    eras.map((e) => e.periodo),
    ['53–170', '170–312', '312–606', '606–1520', '1520–1750', '1750–1906', '1906–'],
  )
  assert.deepEqual(
    eras.map((e) => e.mensageiro ?? null),
    ['Paulo', 'Irineu', 'Martin', 'Columba', 'Martinho Lutero', 'João Wesley', null],
  )
  assert.equal(chapterInfo('ERAS-03').short, 'Éfeso')
})

t('capítulo que não é era (Patmos, Resumo) não tem período nem mensageiro; código desconhecido não quebra', () => {
  assert.equal(chapterInfo('ERAS-02').era, undefined)
  assert.equal(chapterInfo('ERAS-10').short, 'Resumo')
  assert.equal(chapterInfo('ERAS-99').short, 'ERAS-99')
})

t('livro vazio (Eras não importadas)', () => {
  const v = joinChapters([])
  assert.deepEqual([v.paras.length, v.chapters.length], [0, 0])
})

console.log(`\nerasBook: ${ok}/${ok} OK`)
