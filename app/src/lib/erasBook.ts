// Livro das Eras inteiro ("Uma Exposição das Sete Eras da Igreja - Completo"): os 10 capítulos (ERAS-01 a ERAS-10)
// juntados na hora, sem cópia no banco. Núcleo sem IO: quem lê os capítulos é o state/msg.ts.
// Contrato: docs/rodada-1.7/CONTRATO-ERAS-COMPLETO.md · teste: tools/erasBook.test.mjs
import type { Paragraph, Slide } from '../types'
import { messageSlides, type SlideOptions } from './slides.ts'

/** Id do livro inteiro no leitor. Negativo: nunca vai ao Rust (toda chamada usa o id do capítulo real). */
export const ERAS_BOOK_ID = -1
export const ERAS_BOOK_CODE = 'ERAS'
export const ERAS_BOOK_TITLE = 'Uma Exposição das Sete Eras da Igreja - Completo'
/** Nome curto do livro inteiro nos cabeçalhos da prévia e do ao vivo (o título longo corta antes do capítulo). */
export const ERAS_BOOK_SHORT = 'Eras Completo'

export interface EraInfo {
  /** 1ª a 7ª era. */
  n: number
  name: string
  /** Como no quadro do livro ("53–170"; Laodiceia "1906–"). */
  periodo: string
  /** Só quando o livro diz (Laodicéia: o quadro deixa sem nome). */
  mensageiro?: string
}

/**
 * Nome curto (indicador "Éfeso · pág. 63") e a era de cada capítulo. Fonte: o quadro das 7 eras do próprio livro
 * (folha 6 do PDF) e o texto de cada capítulo para o nome inteiro do mensageiro ("Martinho Lutero", "João Wesley").
 */
const INFO: Record<string, { short: string; era?: EraInfo }> = {
  'ERAS-01': { short: 'Revelação' },
  'ERAS-02': { short: 'Patmos' },
  'ERAS-03': { short: 'Éfeso', era: { n: 1, name: 'Éfeso', periodo: '53–170', mensageiro: 'Paulo' } },
  'ERAS-04': { short: 'Esmirna', era: { n: 2, name: 'Esmirna', periodo: '170–312', mensageiro: 'Irineu' } },
  'ERAS-05': { short: 'Pérgamo', era: { n: 3, name: 'Pérgamo', periodo: '312–606', mensageiro: 'Martin' } },
  'ERAS-06': { short: 'Tiatira', era: { n: 4, name: 'Tiatira', periodo: '606–1520', mensageiro: 'Columba' } },
  'ERAS-07': { short: 'Sardes', era: { n: 5, name: 'Sardes', periodo: '1520–1750', mensageiro: 'Martinho Lutero' } },
  'ERAS-08': { short: 'Filadélfia', era: { n: 6, name: 'Filadélfia', periodo: '1750–1906', mensageiro: 'João Wesley' } },
  'ERAS-09': { short: 'Laodicéia', era: { n: 7, name: 'Laodicéia', periodo: '1906–' } },
  'ERAS-10': { short: 'Resumo' },
}
export const chapterInfo = (code: string) => INFO[code] ?? { short: code }

/** Capítulo como vem do banco (tradução do livro). */
export interface ChapterSrc {
  groupId: number
  variantId: number
  code: string
  title: string
  paras: Paragraph[]
}

/** Capítulo dentro do livro: onde começa e termina (seq global) e as páginas dele. */
export interface BookChapter {
  /** Número do capítulo no livro (ERAS-03 → 3). */
  n: number
  groupId: number
  variantId: number
  code: string
  title: string
  short: string
  era?: EraInfo
  first: number
  last: number
  /** Primeira e última página impressa ([0, 0] = sem página). */
  pages: [number, number]
}

const chapterNo = (code: string) => +(code.match(/(\d+)$/)?.[1] ?? 0)

/**
 * Junta os capítulos em ordem: seq global (único no livro); o num continua o do capítulo ("§60" = bloco 60 de cada
 * capítulo). Cada bloco guarda o capítulo (`ch`) e o seq nele (`srcSeq`), para tudo que sai apontar para o capítulo real.
 */
export function joinChapters(src: ChapterSrc[]): { paras: Paragraph[]; chapters: BookChapter[] } {
  const paras: Paragraph[] = []
  const chapters: BookChapter[] = []
  for (const c of [...src].filter((x) => x.paras.length).sort((a, b) => chapterNo(a.code) - chapterNo(b.code))) {
    const ch = chapters.length
    const first = paras.length
    for (const p of c.paras) paras.push({ ...p, seq: paras.length, ch, srcSeq: p.seq })
    const pages = c.paras.map((p) => p.page ?? 0).filter((n) => n > 0)
    chapters.push({
      n: chapterNo(c.code),
      groupId: c.groupId,
      variantId: c.variantId,
      code: c.code,
      title: c.title,
      ...chapterInfo(c.code),
      first,
      last: paras.length - 1,
      pages: pages.length ? [Math.min(...pages), Math.max(...pages)] : [0, 0],
    })
  }
  return { paras, chapters }
}

/** Capítulo do bloco `seq` (global); null fora do livro. */
export function chapterAt(chapters: BookChapter[], seq: number): BookChapter | null {
  return chapters.find((c) => seq >= c.first && seq <= c.last) ?? null
}

/** Slides de blocos do livro (todos ou um trecho): cada um com o código, o título e a página do capítulo de onde vem. */
export function bookSlides(paras: Paragraph[], chapters: BookChapter[], info: { local?: string; translation?: string; footer?: string }, opt: SlideOptions): Slide[] {
  const out: Slide[] = []
  for (let i = 0; i < paras.length; ) {
    const ch = paras[i].ch
    let j = i
    while (j < paras.length && paras[j].ch === ch) j++
    const c = ch != null ? chapters[ch] : undefined
    // rótulo com o capítulo ("Éfeso · pág. 51"): a prévia e o ao vivo dizem de relance de onde é o slide
    const short = c ? chapterInfo(c.code).short : ''
    for (const s of messageSlides(paras.slice(i, j), { ...info, code: c?.code ?? ERAS_BOOK_CODE, title: c?.title ?? ERAS_BOOK_TITLE, book: true }, opt))
      out.push(short ? { ...s, label: `${short} · ${s.label}` } : s)
    i = j
  }
  return out
}
