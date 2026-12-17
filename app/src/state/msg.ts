// Mensagem aberta no leitor: grupo (data), tradução escolhida, parágrafos.
import { create } from 'zustand'
import { api } from '../api'
import { ERAS_BOOK_CODE, ERAS_BOOK_ID, ERAS_BOOK_SHORT, ERAS_BOOK_TITLE, bookSlides, joinChapters, type BookChapter, type ChapterSrc } from '../lib/erasBook'
import { slideOptsFor } from '../lib/fit'
import { chunkIndexAt, firstHit } from '../lib/hits'
import { isBook, messageSlides, paraChunks, paraText } from '../lib/slides'
import { onProject, onStepPastEdge, useApp } from '../store'
import type { GroupInfo, Item, Paragraph } from '../types'

interface MsgStore {
  group: GroupInfo | null
  variantId: number | null
  paras: Paragraph[]
  /** Eras Completo aberto: os capítulos do livro (vazio em qualquer outra mensagem). */
  chapters: BookChapter[]
  /** Tradução mostrada ao lado para comparar. */
  compareId: number | null
  compareParas: Paragraph[]
  focusSeq: number | null
  /** Trecho escolhido no leitor (só parte da mensagem): a Prévia mostra e o Enter/Projetar põe no ar. */
  trecho: Item | null
  /** Busca para o leitor pôr no campo ao abrir (Eras abertas já na página: "60"). */
  pendingFind: string | null
  terms: string[]
  /** Como destacar no leitor: frases inteiras e se vale começo de palavra (segue a busca). */
  hl: { phrases: string[][]; prefix: boolean }
  loading: boolean
  open: (groupId: number, variantId?: number | null, focusSeq?: number | null, terms?: string[], project?: boolean, hl?: { phrases: string[][]; prefix: boolean }) => Promise<void>
  setVariant: (id: number) => Promise<void>
  setCompare: (id: number | null) => Promise<void>
  choose: (variantId: number) => Promise<void>
  /** Índice do primeiro slide de cada parágrafo (seq -> índice). */
  slideIndexOf: (seq: number) => number
}

/** Abertura mais recente: uma mensagem grande que termina de carregar depois não toma o lugar da última clicada. */
let openSeq = 0

export const useMsg = create<MsgStore>((set, get) => ({
  group: null,
  variantId: null,
  paras: [],
  chapters: [],
  compareId: null,
  compareParas: [],
  focusSeq: null,
  trecho: null,
  pendingFind: null,
  terms: [],
  hl: { phrases: [], prefix: true },
  loading: false,
  open: async (groupId, variantId = null, focusSeq = null, terms = [], project = false, hl = { phrases: [], prefix: true }) => {
    const mine = ++openSeq
    set({ loading: true })
    try {
      if (groupId === ERAS_BOOK_ID) {
        const book = await erasBook()
        if (mine !== openSeq) return
        if (!book.paras.length) return useApp.getState().toast('O livro das Eras não está no banco', 'info')
        set({ group: book.group, variantId: ERAS_BOOK_ID, paras: book.paras, chapters: book.chapters, focusSeq, terms, hl, compareId: null, compareParas: [] })
        return publish(project)
      }
      const group = await api.msgGroup(groupId)
      const withText = group.variants.filter((v) => v.para_count > 0)
      const vid = variantId ?? group.preferred_variant ?? withText[0]?.id ?? group.variants[0]?.id ?? null
      const paras = vid ? await loadParas(vid, group.variants.find((v) => v.id === vid)?.source) : []
      if (mine !== openSeq) return
      const keepCompare = get().group?.id === groupId ? get().compareId : null
      set({ group, variantId: vid, paras, chapters: [], focusSeq, terms, hl, compareId: keepCompare })
      publish(project)
    } catch (e) {
      useApp.getState().fail(e)
    } finally {
      if (mine === openSeq) set({ loading: false })
    }
  },
  setVariant: async (id) => {
    if (id === ERAS_BOOK_ID) return // o livro inteiro tem uma tradução só (não existe no banco)
    const paras = await loadParas(id, get().group?.variants.find((v) => v.id === id)?.source)
    // mantém o mesmo número de parágrafo ao trocar de tradução
    const cur = get().paras.find((p) => p.seq === get().focusSeq)
    const focus = cur ? paras.find((p) => p.num === cur.num)?.seq ?? null : null
    set({ variantId: id, paras, focusSeq: focus, compareId: get().compareId === id ? null : get().compareId })
    publish(false)
  },
  setCompare: async (id) => {
    set({ compareId: id, compareParas: id ? await loadParas(id, get().group?.variants.find((v) => v.id === id)?.source) : [] })
  },
  choose: async (variantId) => {
    const g = get().group
    if (!g) return
    await api.msgSetPreferred(g.id, variantId)
    set({ group: { ...g, preferred_variant: variantId, chosen: true } })
    useApp.getState().toast('Tradução escolhida para esta mensagem', 'ok')
  },
  slideIndexOf: (seq) => {
    const opt = slideOptsFor('message')
    let idx = 0
    for (const p of get().paras) {
      if (p.seq === seq) return idx
      idx += Math.max(1, messageSlides([p], { code: '', title: '' }, opt).length)
    }
    return 0
  },
}))

// parágrafos já lidos de cada tradução (as últimas 16): voltar a uma mensagem, trocar de tradução ou
// comparar não pede tudo de novo ao banco. Sai do cache quando o texto muda (correção, sincronização).
const paraCache = new Map<number, Promise<Paragraph[]>>()
export function rawParas(variantId: number): Promise<Paragraph[]> {
  let p = paraCache.get(variantId)
  if (p) {
    paraCache.delete(variantId)
    paraCache.set(variantId, p)
    return p
  }
  p = api.msgParagraphs(variantId)
  p.catch(() => paraCache.delete(variantId))
  paraCache.set(variantId, p)
  while (paraCache.size > 16) paraCache.delete(paraCache.keys().next().value!)
  return p
}
/** Tira do cache (uma tradução, ou todas). */
export function dropParas(variantId?: number) {
  if (variantId == null) paraCache.clear()
  else paraCache.delete(variantId)
  // pode ser um capítulo das Eras: o livro inteiro e o índice das páginas são lidos de novo
  erasSrc = null
  bookIndex = null
}
useApp.subscribe((s, prev) => {
  if (s.focusRequest !== prev.focusRequest && s.focusRequest?.kind === 'msg-data-changed') dropParas()
})

/**
 * Capítulos das Eras com o texto (tradução do livro), lidos uma vez. Cache próprio, fora do das 16 traduções do
 * leitor: abrir o livro inteiro não tira do cache as mensagens que o operador abriu.
 */
let erasSrc: Promise<ChapterSrc[]> | null = null
function erasChapters(): Promise<ChapterSrc[]> {
  if (!erasSrc) {
    erasSrc = (async () => {
      const rows = (await api.msgList({ collection: 'eras', only_with_text: true, limit: 100, offset: 0 })).rows
      const out = await Promise.all(
        rows.map(async (r): Promise<ChapterSrc | null> => {
          const g = await api.msgGroup(r.id)
          const v = g.variants.find((x) => x.id === g.preferred_variant && isBook(x.source)) ?? g.variants.find((x) => isBook(x.source) && x.para_count > 0)
          return v ? { groupId: g.id, variantId: v.id, code: g.code, title: v.title || g.title, paras: await api.msgParagraphs(v.id) } : null
        }),
      )
      return out.filter((x): x is ChapterSrc => !!x)
    })()
    erasSrc.catch(() => (erasSrc = null))
  }
  return erasSrc
}
/** O livro inteiro (grupo virtual + blocos + capítulos), montado dos capítulos sem cópia no banco. */
async function erasBook() {
  const { paras, chapters } = joinChapters(await erasChapters())
  const group: GroupInfo = {
    id: ERAS_BOOK_ID,
    code: ERAS_BOOK_CODE,
    date_key: '',
    year: 0,
    title: ERAS_BOOK_TITLE,
    local: '',
    preferred_variant: ERAS_BOOK_ID,
    chosen: true,
    variants: [{ id: ERAS_BOOK_ID, source: 'livro', superseded_by: null, translation: 'Livro', title: ERAS_BOOK_TITLE, local: '', para_count: paras.length, pdf_url: '', audio_url: '', page_url: '' }],
  }
  return { group, paras, chapters }
}

/** Onde começa uma página impressa do livro das Eras: capítulo e primeiro/último bloco dela. */
export interface BookPage {
  page: number
  groupId: number
  variantId: number
  code: string
  title: string
  seq: number
  lastSeq: number
}
let bookIndex: Promise<BookPage[]> | null = null
/** Páginas do livro das Eras em ordem (lidas uma vez dos 10 capítulos; refeitas quando o texto muda). */
export function bookPages(): Promise<BookPage[]> {
  if (!bookIndex) {
    bookIndex = (async () => {
      const byPage = new Map<number, BookPage>()
      for (const c of await erasChapters())
        for (const p of c.paras) {
          const n = p.page ?? 0
          if (n <= 0) continue
          const at = byPage.get(n)
          if (at) at.lastSeq = p.seq
          else byPage.set(n, { page: n, groupId: c.groupId, variantId: c.variantId, code: c.code, title: c.title, seq: p.seq, lastSeq: p.seq })
        }
      return [...byPage.values()].sort((a, b) => a.page - b.page)
    })()
    bookIndex.catch(() => (bookIndex = null))
  }
  return bookIndex
}
/**
 * Página `n` no livro: a página exata ou, quando nenhum bloco começa nela (página de figura, bloco que atravessa a
 * página), a anterior, cujo último bloco continua nela. `at` null = fora do livro (`min`..`max`).
 */
export function locatePage(idx: BookPage[], n: number): { at: BookPage | null; exact: boolean; min: number; max: number } {
  const min = idx[0]?.page ?? 0
  const max = idx[idx.length - 1]?.page ?? 0
  if (!idx.length || n < min || n > max) return { at: null, exact: false, min, max }
  const at = idx.findLast((x) => x.page <= n)!
  return { at, exact: at.page === n, min, max }
}
/** "eras 60", "eras pág 60", "eras p60": página do livro das Eras pedida na pesquisa (null = não é isso). */
export function erasPageQuery(q: string): number | null {
  const m = q.trim().match(/^eras\s*(?:p[áa]g(?:ina)?\.?\s*|p\s*)?(\d{1,4})$/i)
  return m ? +m[1] : null
}
/**
 * Abre as Eras na página procurada no leitor (grupo marcado): no livro inteiro (`whole`, "eras 60" no Ctrl+K e na
 * pesquisa) ou no capítulo onde ela está (Abrir da página de outro capítulo).
 */
export async function openBookPage(n: number, project = false, whole = false) {
  const loc = locatePage(await bookPages(), n)
  const app = useApp.getState()
  if (!loc.at) return app.toast(loc.max ? `O livro vai da pág. ${loc.min} à ${loc.max}` : 'O livro das Eras não está no banco', 'info')
  app.setTab('mensagens')
  useMsg.setState({ pendingFind: String(n) })
  const seq = loc.exact ? loc.at.seq : loc.at.lastSeq
  if (!whole) return useMsg.getState().open(loc.at.groupId, loc.at.variantId, seq, [], project)
  const { paras, chapters } = await erasBook()
  const c = chapters.findIndex((x) => x.groupId === loc.at!.groupId)
  await useMsg.getState().open(ERAS_BOOK_ID, null, paras.find((p) => p.ch === c && p.srcSeq === seq)?.seq ?? null, [], project)
}

/** Parágrafos da tradução, sem o número repetido no começo do texto (fica só no rodapé). No livro das
 * Eras cada linha é um bloco e os números do texto são do próprio livro (versículos, listas): ficam. */
async function loadParas(variantId: number, source?: string): Promise<Paragraph[]> {
  const ps = await rawParas(variantId)
  if (source === 'livro') return ps
  return ps.map((p) => ({ ...p, text: paraText(p.text, p.num) })).filter((p) => p.text.trim())
}

/** Item da mensagem aberta; com `only`, só esses parágrafos (trecho escolhido pelo operador). */
export function messageItem(only?: Paragraph[]): Item | null {
  const { group, variantId, chapters } = useMsg.getState()
  const paras = only ?? useMsg.getState().paras
  if (!group || !variantId) return null
  const v = group.variants.find((x) => x.id === variantId)
  const title = group.id === ERAS_BOOK_ID ? ERAS_BOOK_SHORT : v?.title || group.title
  const footer = useApp.getState().settings.msgFooter
  const info = { local: v?.local || group.local, translation: v?.translation, footer }
  return {
    kind: 'message',
    key: `message:${group.id}:${variantId}`,
    title,
    subtitle: `${group.code} · ${v?.translation ?? ''}`,
    // Eras Completo: cada slide com o código, o título e a página do capítulo de onde o bloco vem
    slides: group.id === ERAS_BOOK_ID ? bookSlides(paras, chapters, info, slideOptsFor('message')) : messageSlides(paras, { ...info, code: group.code, title, book: isBook(v?.source) }, slideOptsFor('message')),
    ref: { groupId: group.id, variantId },
  }
}

/** Pedaço de um parágrafo (caracteres from..to) que vai para o telão. */
export interface Piece {
  seq: number
  from: number
  to: number
}

/**
 * Slides de pedaços de parágrafos (o trecho escolhido ou a continuação depois dele), divididos como o resto da mensagem
 * (mesmo rodapé). `ref.stops[k]`: [seq, caractere] onde o slide k termina no parágrafo (o marcador "parou aqui").
 */
export function pieceItem(pieces: Piece[], tag: string, label: string, extra: Record<string, unknown>): Item | null {
  const { paras } = useMsg.getState()
  const o = slideOptsFor('message')
  const sub: Paragraph[] = []
  const stops: [number, number][] = []
  for (const pc of pieces) {
    const p = paras.find((x) => x.seq === pc.seq)
    if (!p) continue
    let [a, b] = [pc.from, Math.min(pc.to, p.text.length)]
    while (a < b && /\s/.test(p.text[a])) a++
    while (b > a && /\s/.test(p.text[b - 1])) b--
    if (a >= b) continue
    const text = p.text.slice(a, b)
    sub.push({ ...p, text })
    let pos = 0
    for (const c of paraChunks(text, o.chunkChars, o.mergeChars ?? 0)) {
      const at = text.indexOf(c, pos)
      pos = at < 0 ? text.length : at + c.length
      stops.push([p.seq, a + pos])
    }
  }
  const it = sub.length ? messageItem(sub) : null
  return it && { ...it, key: `${it.key}:${tag}`, subtitle: `${it.subtitle} · ${label}`, ref: { ...it.ref, ...extra, stops } }
}

// ---------- saída do trecho: → depois do último slide (← antes do primeiro) ----------
// trecho → resto do parágrafo depois do pedaço (slides "continuação") → parágrafo seguinte na mensagem inteira, e o
// simétrico com ←. O telão nunca pula texto nem repete o pedaço já projetado.

/** Último trecho que foi ao ar: a continuação volta para ele com ← (ou → vindo de antes dele). */
let lastTrecho: Item | null = null
onProject((item) => {
  if (item.kind === 'message' && item.ref.trecho) lastTrecho = item
})

/** O item no ar é o trecho (ou a continuação dele) da mensagem aberta: → no fim (← no começo) sai dele. */
export function msgContinues(item: Item | null): boolean {
  const st = useMsg.getState()
  return !!item && item.kind === 'message' && !!(item.ref.trecho || item.ref.part) && item.ref.variantId === st.variantId && item.ref.groupId === st.group?.id
}

function goWhole(seq: number, end: boolean): boolean {
  const st = useMsg.getState()
  const i = st.paras.findIndex((p) => p.seq === seq)
  if (i < 0) return false
  const item = messageItem()
  if (!item) return false
  // `end`: último slide do parágrafo anterior a `seq`; senão o 1º slide de `seq`
  const idx = end ? st.slideIndexOf(seq) - 1 : st.slideIndexOf(seq)
  if (idx < 0 || idx >= item.slides.length) return false
  const app = useApp.getState()
  app.openItem(item, idx)
  app.project(item, idx)
  return true
}

function goPart(pc: Piece, dir: 'after' | 'before'): boolean {
  const it = pieceItem([pc], `parte:${pc.seq}.${pc.from}-${pc.to}`, 'continuação', { part: { ...pc, dir } })
  if (!it) return false
  useApp.getState().project(it, dir === 'after' ? 0 : it.slides.length - 1)
  return true
}

/** Depois do caractere `off` do parágrafo `seq`: o resto dele, se houver; senão o parágrafo seguinte. */
function goAfter(seq: number, off: number): boolean {
  const { paras } = useMsg.getState()
  const i = paras.findIndex((p) => p.seq === seq)
  if (i < 0) return false
  if (paras[i].text.slice(off).trim()) return goPart({ seq, from: off, to: paras[i].text.length }, 'after')
  return i + 1 < paras.length && goWhole(paras[i + 1].seq, false)
}

/** Antes do caractere `off` do parágrafo `seq`: o começo dele, se houver; senão o fim do parágrafo anterior. */
function goBefore(seq: number, off: number): boolean {
  const { paras } = useMsg.getState()
  const i = paras.findIndex((p) => p.seq === seq)
  if (i < 0) return false
  if (paras[i].text.slice(0, off).trim()) return goPart({ seq, from: 0, to: off }, 'before')
  return goWhole(seq, true)
}

onStepPastEdge((item, delta) => {
  if (!msgContinues(item)) return false
  const app = useApp.getState()
  const tr = item.ref.trecho as { a: number; oa: number; b: number; ob: number } | undefined
  if (tr) {
    // trecho ainda escolhido no leitor: o 1º toque só avisa; depois do "Limpar", segue no 1º toque
    if (useMsg.getState().trecho?.key === item.key && !app.armEdge(item, delta)) return true
    return delta > 0 ? goAfter(tr.b, tr.ob) : goBefore(tr.a, tr.oa)
  }
  const part = item.ref.part as Piece & { dir: 'after' | 'before' }
  const back = lastTrecho && msgContinues(lastTrecho) ? lastTrecho : null
  // da continuação de volta ao trecho (← depois dele, → antes dele)
  if ((part.dir === 'after') !== delta > 0) {
    if (back) app.project(back, delta < 0 ? back.slides.length - 1 : 0)
    return true
  }
  return delta > 0 ? goAfter(part.seq, part.to) : goBefore(part.seq, part.from)
})

/** Slide da palavra procurada: o pedaço do parágrafo onde ela está (não o começo do parágrafo). */
export function hitSlide(seq: number, terms: string[], hl: { phrases: string[][]; prefix: boolean }): number {
  const st = useMsg.getState()
  const idx = st.slideIndexOf(seq)
  const p = st.paras.find((x) => x.seq === seq)
  if (!p) return idx
  const off = firstHit(p.text, terms, hl.phrases, hl.prefix)
  const o = slideOptsFor('message')
  return off > 0 ? idx + chunkIndexAt(p.text, paraChunks(p.text, o.chunkChars, o.mergeChars), off) : idx
}

function publish(project: boolean) {
  const item = messageItem()
  if (!item) return
  const st = useMsg.getState()
  const idx = st.focusSeq != null ? hitSlide(st.focusSeq, st.terms, st.hl) : 0
  const app = useApp.getState()
  app.openItem(item, idx)
  if (project) app.project(item, idx)
}

/** A divisão mudou (tamanho da letra do tema): refaz os slides da mensagem aberta, no mesmo parágrafo. */
export function republishMessage() {
  const item = messageItem()
  if (!item) return
  const st = useMsg.getState()
  useApp.getState().openItem(item, st.focusSeq != null ? st.slideIndexOf(st.focusSeq) : 0)
}
