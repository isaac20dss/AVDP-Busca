// Centro na aba Mensagens: leitor com parágrafos numerados, procurar dentro da mensagem,
// escolha/comparação de traduções e projeção.
import { Fragment, memo, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { api } from '../api'
import { chunkFor, mergeFor } from '../lib/fit'
import { chunkIndexAt, firstHit } from '../lib/hits'
import { keysFor, prettyCombo } from '../lib/hotkeys'
import { ERAS_BOOK_ID, type BookChapter } from '../lib/erasBook'
import { addCurrentToPlaylist } from '../lib/open'
import { chunkText, isBook, paraChunks, paraMark } from '../lib/slides'
import { textSimilarity, translationName } from '../lib/translations'
import { bookPages, dropParas, locatePage, msgContinues, openBookPage, pieceItem, rawParas, republishMessage, useMsg } from '../state/msg'
import { guardEsc, useApp } from '../store'
import type { Item, Paragraph } from '../types'
import { Highlight } from './Marked'
import { Icon } from './icons'
import { useShallow } from 'zustand/react/shallow'
import { confirm } from './Confirm'

const SOURCE_LABEL: Record<string, string> = { local: 'banco local', cbb: 'Busca CBB', tdf: 'Tabernáculo da Fé', hub: 'MessageHub', livro: 'livro', import: 'importada' }

const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/**
 * Texto sem acento e em minúsculas de cada parágrafo, e as palavras dele: feito na 1ª busca e guardado enquanto a lista
 * de parágrafos for a mesma (no livro das Eras inteiro, 1.372 blocos, refazer isto a cada letra custava ~90 ms).
 */
const foldCache = new WeakMap<Paragraph[], { text: string[]; words: string[][] }>()
function foldIndex(paras: Paragraph[]) {
  let x = foldCache.get(paras)
  if (!x) {
    const text = paras.map((p) => fold(p.text))
    x = { text, words: text.map((t) => t.split(/[^\p{L}\p{N}]+/u)) }
    foldCache.set(paras, x)
  }
  return x
}
/** Linhas sem nenhuma das palavras não recebem os termos (o realce delas não muda e o `memo` evita redesenhar 1.372 linhas). */
const NO_TERMS: string[] = []
const NO_PHRASES: string[][] = []

/**
 * Parágrafos que batem com o texto procurado: palavras (todas), "frase exata" ou §número. `lit`: os que têm ao menos uma
 * das palavras (ou todas as da frase, mesmo com pontuação no meio): só eles recebem o realce. Com várias palavras, o bloco
 * com só parte delas não é resultado, mas a palavra que ele tem continua realçada.
 */
function findMatches(paras: Paragraph[], q: string): { seqs: number[]; lit: Set<number> | null; terms: string[]; phrases: string[][]; byNumber: boolean } {
  const t = q.trim()
  if (!t) return { seqs: [], lit: null, terms: [], phrases: [], byNumber: false }
  const num = t.match(/^§?\s*(\d{1,4})$/)
  if (num) {
    const n = +num[1]
    return { seqs: paras.filter((p) => p.num === n).map((p) => p.seq), lit: null, terms: [], phrases: [], byNumber: true }
  }
  const phrase = t.match(/^"(.+)"$/)
  if (phrase) {
    const f = fold(phrase[1])
    const { text, words } = foldIndex(paras)
    const ph = f.split(/[^\p{L}\p{N}]+/u).filter(Boolean)
    const lit = new Set(paras.filter((_, i) => ph.every((w) => words[i].some((x) => x.startsWith(w)))).map((p) => p.seq))
    return { seqs: paras.filter((_, i) => text[i].includes(f)).map((p) => p.seq), lit, terms: [], phrases: [fold(phrase[1]).split(/\s+/)], byNumber: false }
  }
  const ws = fold(t).split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 0)
  const { words } = foldIndex(paras)
  const seqs: number[] = []
  const lit = new Set<number>()
  paras.forEach((p, i) => {
    const has = ws.map((w) => words[i].some((x) => x.startsWith(w)))
    if (has.some(Boolean)) lit.add(p.seq)
    if (has.every(Boolean)) seqs.push(p.seq)
  })
  return { seqs, lit, terms: ws, phrases: [], byNumber: false }
}

/** Nas Eras: "60", "pág 60", "pag. 60" ou "p60" = página impressa 60 ("§60" continua sendo o bloco 60). */
function pageQuery(q: string): number | null {
  const m = q.trim().match(/^(?:p[áa]g(?:ina)?\.?\s*|p\s*)?(\d{1,4})$/i)
  return m ? +m[1] : null
}

/** Páginas deste capítulo das Eras, em ordem, com os blocos (seq) de cada uma. */
function pagesOf(paras: Paragraph[]): { pages: number[]; groups: number[][] } {
  const pages: number[] = []
  const groups: number[][] = []
  for (const p of paras) {
    const n = p.page ?? 0
    if (n > 0 && pages[pages.length - 1] !== n) {
      pages.push(n)
      groups.push([])
    }
    groups[groups.length - 1]?.push(p.seq)
  }
  return { pages, groups }
}

/** Posição (caractere do texto) do ponto clicado dentro do parágrafo; -1 = fora do texto. */
function offsetAt(el: HTMLElement, x: number, y: number): number {
  const r = document.caretRangeFromPoint?.(x, y)
  if (!r || !el.contains(r.startContainer)) return -1
  const pre = document.createRange()
  pre.setStart(el, 0)
  pre.setEnd(r.startContainer, r.startOffset)
  return pre.toString().length
}

/** Posição (caractere do texto) de um ponto da seleção dentro do <p> do parágrafo; -1 = fora dele. */
function offsetOf(el: HTMLElement, node: Node, off: number): number {
  if (!el.contains(node)) return -1
  const pre = document.createRange()
  pre.setStart(el, 0)
  pre.setEnd(node, off)
  return pre.toString().length
}

/** Pedaço do parágrafo (slide) onde está o ponto clicado: mesma divisão do telão. */
function chunkAt(text: string, parts: string[], el: HTMLElement, x: number, y: number): number {
  if (parts.length < 2) return 0
  const off = offsetAt(el, x, y)
  return off < 0 ? 0 : chunkIndexAt(text, parts, off)
}

/** Começo da palavra em `o` (o trecho não começa no meio de palavra). */
function wordStart(t: string, o: number): number {
  o = Math.max(0, Math.min(o, t.length))
  while (o > 0 && !/\s/.test(t[o - 1])) o--
  return o
}
/** Fim da palavra em `o`, com a pontuação grudada nela. */
function wordEnd(t: string, o: number): number {
  o = Math.max(0, Math.min(o, t.length))
  while (o < t.length && !/\s/.test(t[o])) o++
  return o
}

/** Ponta do trecho escolhido: parágrafo (seq) e caractere dentro dele. */
interface TrechoPos {
  seq: number
  off: number
}

interface RowActions {
  select: (seq: number, slide: number) => void
  projectSlide: (slide: number) => void
  projectFrom: (seq: number) => void
  startEdit: (seq: number, text: string) => void
  /** Escolhendo o trecho: o clique marca o começo ou o fim (true = tratado). */
  pick: (seq: number, off: number) => boolean
}

interface RowProps {
  /** Número na margem: "12" nas mensagens, "pág. 91" nas Eras (só onde a página começa). */
  mark: string
  p: Paragraph
  start: number
  parts: string[]
  focus: boolean
  live: boolean
  match: boolean
  terms: string[]
  phrases: string[][]
  prefix: boolean
  /** Texto da tradução comparada (null = sem esse parágrafo; undefined = sem comparação). */
  cmp: string | null | undefined
  act: { current: RowActions }
  /** Parte deste parágrafo que está no trecho escolhido (caracteres ra..rb); -1 = nenhuma. */
  ra?: number
  rb?: number
  /** Onde a projeção parou dentro deste parágrafo (caractere; -1 = não é aqui): marcador "parou aqui". */
  stop?: number
  /** Eras: lugar do bloco no grupo da página procurada ('first' | 'mid' | 'last' | 'one'; vazio = fora). */
  pg?: string
}

/** Classes comuns do bloco: começo de página das Eras (fio) e grupo da página procurada (trilho). */
const rowCls = (mark: string, pg = '') => `${mark.startsWith('pág. ') ? ' page-start' : ''}${pg ? ` pg pg-${pg}` : ''}`

const CompareCell = ({ cmp, num }: { cmp: string | null | undefined; num: number }) =>
  cmp === undefined ? null : <p className="cmp">{cmp ?? <em className="hint">(sem parágrafo {num})</em>}</p>

/** Parágrafo inteiro. Memorizado: mover a prévia ou o ao vivo só redesenha os parágrafos que mudam. */
const ParaView = memo(function ParaView({ p, mark, start, parts, focus, live, match, terms, phrases, prefix, cmp, act, ra = -1, rb = -1, stop = -1, pg }: RowProps) {
  const hl = (text: string) => <Highlight text={text} terms={terms} phrases={phrases} prefix={prefix} />
  return (
    <div
      data-seq={p.seq}
      className={`para${focus ? ' focus' : ''}${live ? ' live' : ''}${match ? ' match' : ''}${rowCls(mark, pg)}`}
      // Ctrl + duplo clique não seleciona a palavra (o duplo clique comum continua podendo copiar texto)
      onMouseDown={(e) => (e.ctrlKey || e.metaKey) && e.detail > 1 && e.preventDefault()}
      onClick={(e) => {
        const el = e.currentTarget.querySelector('p')
        // 2º clique de um duplo clique escolhendo o trecho: não conta como nova ponta
        if (e.detail > 1 && act.current.pick(-1, -1)) return
        const off = el ? offsetAt(el, e.clientX, e.clientY) : -1
        if (act.current.pick(p.seq, off)) return
        act.current.select(p.seq, start + (el ? chunkAt(p.text, parts, el, e.clientX, e.clientY) : 0))
      }}
      onDoubleClick={(e) => {
        if (act.current.pick(-1, -1)) return
        // Ctrl + duplo clique numa palavra: projeta o slide (pedaço do parágrafo) onde ela está
        const el = e.currentTarget.querySelector('p')
        if ((e.ctrlKey || e.metaKey) && el) {
          window.getSelection()?.removeAllRanges()
          act.current.projectSlide(start + chunkAt(p.text, parts, el, e.clientX, e.clientY))
        } else act.current.projectFrom(p.seq)
      }}
    >
      <PNum mark={mark} />
      <p>
        {ra < 0 && stop >= 0 ? (
          <>
            <span className="read">{hl(p.text.slice(0, stop))}</span>
            <StopHere />
            {hl(p.text.slice(stop))}
          </>
        ) : ra < 0 ? (
          hl(p.text)
        ) : (
          <>
            {hl(p.text.slice(0, ra))}
            <span className={`trecho${rb <= ra ? ' start' : ''}`}>{hl(p.text.slice(ra, rb))}</span>
            {hl(p.text.slice(Math.max(ra, rb)))}
          </>
        )}
      </p>
      <CompareCell cmp={cmp} num={p.num} />
    </div>
  )
})

/** Parágrafo dividido como vai para o telão. `cur`/`air`: slide da prévia/no ar dentro dele (-1 = outro). */
const ParaSlides = memo(function ParaSlides({ p, mark, start, parts, focus, live, match, cur, air, terms, phrases, prefix, cmp, act, pg }: RowProps & { cur: number; air: number }) {
  return (
    <div data-seq={p.seq} className={`para by-slides${focus ? ' focus' : ''}${live ? ' live' : ''}${match ? ' match' : ''}${rowCls(mark, pg)}`}>
      <PNum mark={mark} />
      <div className="chunks">
        {parts.map((t, k) => {
          const s = start + k
          return (
            <div
              key={k}
              className={`chunk${s === cur ? ' cur' : ''}${s === air ? ' on-air' : ''}`}
              onMouseDown={(e) => e.detail > 1 && e.preventDefault()}
              onClick={() => act.current.select(p.seq, s)}
              onDoubleClick={() => act.current.projectSlide(s)}
            >
              {parts.length > 1 && (
                <span className="chunk-n">
                  {k + 1}/{parts.length}
                </span>
              )}
              <p>
                <Highlight text={t} terms={terms} phrases={phrases} prefix={prefix} />
              </p>
            </div>
          )
        })}
      </div>
      <CompareCell cmp={cmp} num={p.num} />
    </div>
  )
})

/** Marcador de onde a projeção parou (depois de "Limpar" o trecho): → continua dali. */
export const StopHere = () => (
  <span className="stop-here" title="A projeção parou aqui: → continua daqui">
    parou aqui
  </span>
)

/** Número na margem; "pág. 91" das Eras sai em letra menor e com a dica "página 91 do livro". */
function PNum({ mark }: { mark: string }) {
  return mark.startsWith('pág. ') ? (
    <span className="pnum page" title={`página ${mark.slice(5)} do livro`}>
      {mark}
    </span>
  ) : (
    <span className="pnum">{mark}</span>
  )
}

/** Parágrafo no modo de edição (clique abre a caixa de texto). */
const EditTarget = memo(function EditTarget({ p, mark, act }: { p: Paragraph; mark: string; act: { current: RowActions } }) {
  return (
    <div data-seq={p.seq} className="para edit-target" onClick={() => act.current.startEdit(p.seq, p.text)} title="Clique para corrigir este parágrafo">
      <PNum mark={mark} />
      <p>{p.text}</p>
    </div>
  )
})

/*
 * Eras Completo — constraint brief (design-combo, Modo A, sobre docs/rodada-1.7/CONTRATO-ERAS-COMPLETO.md):
 *  primário   o texto do livro (os blocos, como em qualquer capítulo);
 *  secundário onde se está: divisória de cada capítulo e o indicador "Éfeso · pág. 63" no lugar das abas de tradução;
 *  terciário  o sumário (abre do indicador, sob demanda).
 *  Ação primária: a mesma de sempre (Projetar); as peças novas não acrescentam outra.
 *  Tokens: --text, --text-2, --muted, --accent, --line, --line-2, --panel2, --r, --r-xl, --ease; título do capítulo na
 *  serifa do leitor (Merriweather), o resto na letra da interface; números em tabular-nums. Movimento: só opacity e
 *  transform, até 160 ms, nada com movimento reduzido.
 */

/** Abertura de capítulo no livro inteiro: número, título e páginas; nas eras, a era, o período e o mensageiro. */
const ChapterHead = memo(function ChapterHead({ c, slides }: { c: BookChapter; slides: boolean }) {
  return (
    <div className={`chapter-head${slides ? ' in-slides' : ''}`} data-chapter={c.n}>
      <p className="ch-kicker">
        <span>Capítulo {c.n}</span>
        {c.pages[0] > 0 && (
          <span className="ch-pages">
            pág. {c.pages[0]}–{c.pages[1]}
          </span>
        )}
      </p>
      <h2>{c.title}</h2>
      {c.era && (
        <p className="ch-era">
          <span className="ch-era-n">
            {c.era.n}ª era · {c.era.name}
          </span>
          <span>
            {c.era.periodo}
            {c.era.mensageiro && ` · mensageiro: ${c.era.mensageiro}`}
          </span>
        </p>
      )}
    </div>
  )
})

/**
 * Livro inteiro: "Éfeso · pág. 63" (onde se está lendo) e o sumário que abre dele. Componente próprio: guarda o
 * estado e escuta a rolagem sozinho, para o leitor de 1.372 linhas não redesenhar a cada página que passa.
 */
function BookNav({ chapters, bodyRef, onGo, meta }: { chapters: BookChapter[]; bodyRef: { current: HTMLDivElement | null }; onGo: (c: BookChapter) => void; meta: string }) {
  const [at, setAt] = useState<{ ch: number; page: number } | null>(null)
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const focusSeq = useMsg((s) => s.focusSeq)
  // onde se está: o bloco da prévia (foco) enquanto ele aparece no leitor, para indicador, foco e prévia dizerem a mesma
  // página (a busca põe o resultado no meio da tela); fora disso, o bloco a 1/4 da altura (busca binária, 1 por quadro)
  useEffect(() => {
    const body = bodyRef.current
    if (!body) return
    let raf = 0
    const track = () => {
      if (raf) return
      raf = requestAnimationFrame(() => {
        raf = 0
        const view = body.getBoundingClientRect()
        const f = focusSeq != null ? body.querySelector<HTMLElement>(`[data-seq="${focusSeq}"]`)?.getBoundingClientRect() : null
        if (f && f.bottom > view.top + 24 && f.top < view.bottom - 24) return here(focusSeq!)
        const rows = body.querySelectorAll<HTMLElement>('[data-seq]')
        if (!rows.length) return
        const top = view.top + view.height / 4
        let lo = 0
        let hi = rows.length - 1
        let hit = 0
        while (lo <= hi) {
          const mid = (lo + hi) >> 1
          if (rows[mid].getBoundingClientRect().bottom > top) {
            hit = mid
            hi = mid - 1
          } else lo = mid + 1
        }
        here(+rows[hit].dataset.seq!)
      })
    }
    const here = (seq: number) => {
      const p = useMsg.getState().paras[seq]
      if (p?.ch != null) setAt((a) => (a?.ch === p.ch && a?.page === (p.page ?? 0) ? a : { ch: p.ch!, page: p.page ?? 0 }))
    }
    track()
    body.addEventListener('scroll', track, { passive: true })
    return () => {
      body.removeEventListener('scroll', track)
      cancelAnimationFrame(raf)
    }
  }, [bodyRef, chapters, focusSeq])
  // aberto: clique fora fecha; o capítulo atual recebe o foco (setas andam, Enter abre)
  useEffect(() => {
    if (!open) return
    const list = ref.current
    ;(list?.querySelector<HTMLElement>('.book-toc [aria-current="true"]') ?? list?.querySelector<HTMLElement>('.book-toc button'))?.focus()
    const down = (e: MouseEvent) => !list?.contains(e.target as Node) && setOpen(false)
    document.addEventListener('mousedown', down)
    return () => document.removeEventListener('mousedown', down)
  }, [open])
  const keys = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape' && open) {
      // fecha só o sumário; um 2º Esc logo em seguida não chega ao telão
      e.preventDefault()
      e.stopPropagation()
      guardEsc()
      setOpen(false)
      ref.current?.querySelector<HTMLElement>('.book-where')?.focus()
      return
    }
    const items = [...(ref.current?.querySelectorAll<HTMLElement>('.book-toc button') ?? [])]
    if (!items.length || !['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return
    e.preventDefault()
    const k = items.indexOf(document.activeElement as HTMLElement)
    const next = e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1 : (k + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length
    items[next].focus()
  }
  const here = at ? chapters[at.ch] : null
  return (
    <div className="translations book-nav">
      <div className="toc-wrap" ref={ref} onKeyDown={keys}>
        <button className={`book-where${open ? ' on' : ''}`} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)} title="Sumário: ir para o começo de um capítulo">
          <Icon name="book" />
          {here ? (
            <span>
              <span className="bw-cap">Cap. {here.n} · </span>
              <b>{here.short}</b>
              {at!.page > 0 && <span className="bw-page"> · pág. {at!.page}</span>}
            </span>
          ) : (
            <span>Sumário</span>
          )}
          <Icon name="chevron" size={14} className="bw-chev" />
        </button>
        {open && (
          <ul className="book-toc" role="menu" aria-label="Sumário do livro">
            {chapters.map((c, k) => (
              <li key={c.code} role="none" className={k > 0 && !!c.era !== !!chapters[k - 1].era ? 'toc-sep' : undefined}>
                <button
                  role="menuitem"
                  aria-current={k === at?.ch ? 'true' : undefined}
                  onClick={() => {
                    setOpen(false)
                    onGo(c)
                  }}
                >
                  <span className="toc-n">{c.n}</span>
                  <span className="toc-t">
                    {c.title}
                    {c.era && (
                      <small>
                        {c.era.n}ª era · {c.era.periodo}
                        {c.era.mensageiro ? ` · ${c.era.mensageiro}` : ''}
                      </small>
                    )}
                  </span>
                  {c.pages[0] > 0 && (
                    <span className="toc-p">
                      pág. {c.pages[0]}–{c.pages[1]}
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <span className="book-meta">{meta}</span>
    </div>
  )
}

export function MessageReader() {
  const { item, live, liveIndex, cursor, setCursor, project, settings, saveSettings, toast, fail, focusRequest, edgeArmed } = useApp(useShallow((s) => ({ item: s.item, live: s.live, liveIndex: s.liveIndex, cursor: s.cursor, setCursor: s.setCursor, project: s.project, settings: s.settings, saveSettings: s.saveSettings, toast: s.toast, fail: s.fail, focusRequest: s.focusRequest, edgeArmed: s.edgeArmed })))
  const { group, variantId, paras, compareId, compareParas, focusSeq, terms, hl, setVariant, setCompare, choose, loading } = useMsg(useShallow((s) => ({ group: s.group, variantId: s.variantId, paras: s.paras, compareId: s.compareId, compareParas: s.compareParas, focusSeq: s.focusSeq, terms: s.terms, hl: s.hl, setVariant: s.setVariant, setCompare: s.setCompare, choose: s.choose, loading: s.loading })))
  // edição do texto (corrigir erro de escrita, palavras grudadas, juntar parágrafo partido)
  const [editing, setEditing] = useState(false)
  const [editSeq, setEditSeq] = useState<number | null>(null)
  const [draft, setDraft] = useState('')
  const [saving, setSaving] = useState(false)
  const bodyRef = useRef<HTMLDivElement>(null)
  /** Arrasto começou no leitor: o soltar do mouse vale em qualquer lugar da janela. */
  const dragging = useRef(false)
  /** Mensagens em que o aviso "escolha a tradução" foi dispensado (até fechar o app). */
  const [hintOff, setHintOff] = useState<Set<number>>(() => new Set())
  const findRef = useRef<HTMLInputElement>(null)
  const [findText, setFind] = useState('')
  // a busca roda com o texto "atrasado": digitar nunca espera o resultado (o React larga o cálculo da letra anterior)
  const find = useDeferredValue(findText)
  const [findIdx, setFindIdx] = useState(0)
  const isLive = !!item && live?.key === item.key && item.kind === 'message'
  const isOpen = item?.kind === 'message'
  /** Livro das Eras: número na busca = página impressa; blocos agrupados por página. */
  const book = isBook(group?.variants.find((v) => v.id === variantId)?.source)
  /** Eras Completo (o livro inteiro): blocos dos 10 capítulos, cada um com a origem. */
  const whole = group?.id === ERAS_BOOK_ID
  const chapters = useMsg((s) => s.chapters)
  /** Capítulo que abre em cada bloco (seq do 1º bloco → capítulo). */
  const headAt = useMemo(() => new Map(chapters.map((c) => [c.first, c])), [chapters])
  /** Capítulo e seq reais do bloco (no livro inteiro, o do capítulo de onde ele vem). */
  const realOf = (seq: number) => {
    const p = paras.find((x) => x.seq === seq)
    const c = whole && p?.ch != null ? chapters[p.ch] : null
    return c ? { variantId: c.variantId, seq: p!.srcSeq ?? seq } : variantId != null ? { variantId, seq } : null
  }
  const bySlides = settings.msgView === 'slides'
  /** Próxima rolagem até o parágrafo em foco: 'none' (clique), 'nearest' (setas) ou centro (padrão). */
  const nextScroll = useRef<'none' | 'nearest' | null>(null)
  const act = useRef<RowActions>(null!)
  // trecho: o operador marca a palavra onde o slide começa e a palavra onde termina (pregador lê só uma parte)
  const [picking, setPicking] = useState(false)
  const [trA, setTrA] = useState<TrechoPos | null>(null)
  const [trB, setTrB] = useState<TrechoPos | null>(null)
  const pickedAt = useRef(0)
  useEffect(() => {
    setPicking(false)
    setTrA(null)
    setTrB(null)
  }, [variantId, group?.id])

  // pedaços de cada parágrafo como vão para o telão (divisão pelo tamanho da letra do tema), e o primeiro slide de cada um
  // depende do tema das mensagens (tamanho da letra, margens, tolerância) e das configurações: refaz quando mudam
  const themes = useApp((s) => s.themes)
  const chunk = useMemo(() => chunkFor('message'), [themes, settings]) // eslint-disable-line react-hooks/exhaustive-deps
  // pedaço curto (menos que a tolerância) vai junto com o vizinho no mesmo slide
  const merge = useMemo(() => mergeFor('message'), [themes, settings, chunk]) // eslint-disable-line react-hooks/exhaustive-deps
  const parts = useMemo(
    () =>
      paras.map((p) => {
        const c = paraChunks(p.text, chunk, merge)
        return c.length ? c : [p.text]
      }),
    [paras, chunk, merge],
  )
  const starts = useMemo(() => {
    const out: number[] = []
    let n = 0
    for (const c of parts) {
      out.push(n)
      n += c.length
    }
    return out
  }, [parts])
  /** Parágrafo (índice) de um slide. */
  const paraOf = (slide: number) => {
    let k = 0
    for (let i = 0; i < starts.length; i++) if (starts[i] <= slide) k = i
    return k
  }

  const liveSeq = useMemo(() => (isLive ? paras[paraOf(liveIndex)]?.seq ?? null : null), [isLive, liveIndex, starts, paras]) // eslint-disable-line react-hooks/exhaustive-deps

  // Eras: "60" vai para a página 60 (todos os blocos dela); página de outro capítulo, procurada no livro todo
  const pageAsk = book ? pageQuery(find) : null
  const bookPg = useMemo(() => pagesOf(paras), [paras])
  const [where, setWhere] = useState<(ReturnType<typeof locatePage> & { n: number }) | null>(null)
  useEffect(() => {
    if (book) bookPages().catch(() => {}) // índice das páginas pronto antes da 1ª busca
  }, [book])
  useEffect(() => {
    if (pageAsk == null || whole || bookPg.pages.includes(pageAsk)) return setWhere(null)
    let alive = true
    bookPages()
      .then((idx) => alive && setWhere({ n: pageAsk, ...locatePage(idx, pageAsk) }))
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [pageAsk, bookPg, whole])
  const matches = useMemo(() => {
    if (pageAsk == null) return { ...findMatches(paras, find), page: null }
    // página sem bloco próprio (figura, bloco que atravessa a página): o último bloco da página anterior
    const exact = bookPg.pages.indexOf(pageAsk)
    const { pages } = bookPg
    const inBook = whole && pageAsk > pages[0] && pageAsk < pages[pages.length - 1]
    const here = exact >= 0 ? -1 : inBook ? pages.findLastIndex((x) => x < pageAsk) : where?.n === pageAsk && where.at && where.at.groupId === group?.id ? pages.indexOf(where.at.page) : -1
    const start = exact >= 0 ? exact : here
    return { seqs: start >= 0 ? bookPg.groups.map((g) => g[0]) : [], lit: null, terms: [], phrases: [], byNumber: true, page: start >= 0 ? { start, gap: exact < 0 } : null }
  }, [paras, find, pageAsk, bookPg, where, group?.id, whole])
  const matchSet = useMemo(() => new Set(matches.page ? [] : matches.seqs), [matches])
  // resultado atual (na página: a partir da página pedida; ↑/↓ andam de página em página)
  const nm = matches.seqs.length
  const cur = nm ? ((((matches.page?.start ?? 0) + findIdx) % nm) + nm) % nm : -1
  const gapNow = !!matches.page?.gap && findIdx === 0
  const pgGroup = matches.page && cur >= 0 ? (gapNow ? bookPg.groups[cur].slice(-1) : bookPg.groups[cur]) : []
  const pgOf = (seq: number) => {
    const k = pgGroup.indexOf(seq)
    return k < 0 ? '' : pgGroup.length === 1 ? 'one' : k === 0 ? 'first' : k === pgGroup.length - 1 ? 'last' : 'mid'
  }

  /** Trecho em ordem (parágrafo/caractere do começo e do fim), já na palavra inteira. */
  const trecho = useMemo(() => {
    if (!trA) return null
    const ia = paras.findIndex((p) => p.seq === trA.seq)
    if (ia < 0) return null
    if (!trB) {
      const o = wordStart(paras[ia].text, trA.off)
      return { ia, oa: o, ib: ia, ob: o, done: false }
    }
    const ib = paras.findIndex((p) => p.seq === trB.seq)
    if (ib < 0) return null
    let [x, y] = [
      { i: ia, o: trA.off },
      { i: ib, o: trB.off },
    ]
    if (y.i < x.i || (y.i === x.i && y.o < x.o)) [x, y] = [y, x]
    return { ia: x.i, oa: wordStart(paras[x.i].text, x.o), ib: y.i, ob: wordEnd(paras[y.i].text, y.o), done: true }
  }, [trA, trB, paras])
  /** Parte do parágrafo `i` dentro do trecho ([-1, -1] = fora). */
  const trechoRange = (i: number): [number, number] => {
    if (!trecho || i < trecho.ia || i > trecho.ib) return [-1, -1]
    return [i === trecho.ia ? trecho.oa : 0, i === trecho.ib ? trecho.ob : paras[i].text.length]
  }

  // traduções com texto quase igual (mesma tradução vinda de outra fonte)
  const [similar, setSimilar] = useState<Record<number, { other: number; ratio: number }>>({})
  useEffect(() => {
    let alive = true
    setSimilar({})
    const withText = group?.variants.filter((v) => v.para_count > 1 && !v.superseded_by) ?? []
    if (withText.length < 2) return
    ;(async () => {
      const samples: Record<number, string> = {}
      for (const v of withText) samples[v.id] = (await rawParas(v.id)).slice(0, 12).map((p) => p.text).join(' ')
      const out: Record<number, { other: number; ratio: number }> = {}
      for (const a of withText)
        for (const b of withText) {
          if (a.id >= b.id) continue
          const r = textSimilarity(samples[a.id], samples[b.id])
          if (r >= 0.6) {
            if (!out[a.id] || out[a.id].ratio < r) out[a.id] = { other: b.id, ratio: r }
            if (!out[b.id] || out[b.id].ratio < r) out[b.id] = { other: a.id, ratio: r }
          }
        }
      if (alive) setSimilar(out)
    })().catch(() => {})
    return () => {
      alive = false
    }
  }, [group?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  // a divisão mudou (tamanho da letra, tolerância) ou o modelo do rodapé: refaz os slides da mensagem aberta
  const layoutKey = `${chunk}|${merge}|${settings.msgFooter}`
  const lastLayout = useRef(layoutKey)
  useEffect(() => {
    const total = parts.reduce((n, c) => n + c.length, 0)
    const changed = lastLayout.current !== layoutKey
    lastLayout.current = layoutKey
    if (isOpen && item && paras.length && (changed || item.slides.length !== total)) republishMessage()
  }, [layoutKey, paras]) // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- edição ----------
  const reloadAfterEdit = async (focus: number | null, real: { variantId: number } | null = null) => {
    const g = useMsg.getState().group
    if (!g || variantId == null) return
    dropParas(real?.variantId ?? variantId)
    await useMsg.getState().open(g.id, variantId, focus, terms, false, hl)
    useApp.getState().request('msg-data-changed', null)
  }
  const startEdit = (seq: number, text: string) => {
    setEditSeq(seq)
    setDraft(text)
  }
  const saveEdit = async () => {
    const real = editSeq == null ? null : realOf(editSeq)
    if (editSeq == null || !real) return
    setSaving(true)
    try {
      await api.msgParaSave(real.variantId, real.seq, draft)
      const seq = editSeq
      setEditSeq(null)
      await reloadAfterEdit(seq, real)
      toast('Parágrafo corrigido', 'ok')
    } catch (e) {
      fail(e)
    } finally {
      setSaving(false)
    }
  }
  const joinNext = async (seq: number) => {
    const real = realOf(seq)
    if (!real) return
    setSaving(true)
    try {
      // o que está sendo digitado vale antes de juntar
      if (editSeq === seq) await api.msgParaSave(real.variantId, real.seq, draft)
      const ok = await api.msgParaJoin(real.variantId, real.seq)
      setEditSeq(null)
      await reloadAfterEdit(seq, real)
      toast(ok ? 'Parágrafo juntado com o seguinte' : 'É o último parágrafo', ok ? 'ok' : 'info')
    } catch (e) {
      fail(e)
    } finally {
      setSaving(false)
    }
  }
  const undoEdits = async () => {
    if (variantId == null || !(await confirm('Desfazer todas as correções desta tradução e voltar ao texto original?'))) return
    try {
      await api.msgEditsUndo(variantId)
      setEditSeq(null)
      await reloadAfterEdit(focusSeq)
      toast('Texto original de volta', 'ok')
    } catch (e) {
      fail(e)
    }
  }

  /**
   * Rola até o parágrafo; no centro, até a palavra procurada dentro dele (não o começo do parágrafo). `glide`: perto
   * (até 2 telas) desliza; longe ou com movimento reduzido, salta (a busca nunca espera a rolagem).
   */
  const scrollTo = (seq: number | null, block: 'center' | 'nearest' | 'start', glide = false) => {
    const body = bodyRef.current
    // livro inteiro aberto sem bloco escolhido: do começo, com a abertura do capítulo 1 à vista
    if (body && seq == null && whole) return void (body.scrollTop = 0)
    const el = body?.querySelector(seq != null ? `[data-seq="${seq}"]` : '.para')
    if (!body || !el) return
    const mark = block === 'center' && seq != null ? el.querySelector('p:not(.cmp) mark') : null
    const target = mark ?? el
    const near = glide && !bySlides && !matchMedia('(prefers-reduced-motion: reduce)').matches && Math.abs(target.getBoundingClientRect().top - body.getBoundingClientRect().top) < body.clientHeight * 2
    target.scrollIntoView({ block: seq != null ? block : 'start', behavior: near ? 'smooth' : 'auto' })
    if (whole && !near) settle(target, seq != null ? block : 'start')
  }
  /**
   * Livro inteiro: os blocos longe da tela têm altura estimada (content-visibility) e, ao montar, a altura real empurra
   * o alvo. Repete o salto por alguns quadros, até a tela assentar.
   */
  const settle = (el: Element, block: ScrollLogicalPosition) => {
    let n = 8
    const tick = () => {
      el.scrollIntoView({ block })
      if (--n > 0) requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  }

  // rola até o parágrafo em foco: ao abrir e na busca, a palavra no centro; clique não mexe na tela; setas, só o necessário
  useEffect(() => {
    const mode = nextScroll.current
    nextScroll.current = null
    if (mode === 'none') return
    scrollTo(focusSeq, mode === 'nearest' ? 'nearest' : 'center')
  }, [focusSeq, variantId, group?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  // a prévia (cursor) mudou por setas ou pelo ao vivo: o parágrafo dela fica em foco, sem pular a tela
  useEffect(() => {
    if (!isOpen || !paras.length) return
    const seq = paras[paraOf(cursor)]?.seq
    if (seq == null || seq === useMsg.getState().focusSeq) return
    nextScroll.current = 'nearest'
    useMsg.setState({ focusSeq: seq })
  }, [cursor, item?.key]) // eslint-disable-line react-hooks/exhaustive-deps

  /** Clique: o slide vai para a prévia, sem rolar o leitor. */
  const select = (seq: number, slide: number) => {
    if (seq !== focusSeq) {
      nextScroll.current = 'none'
      useMsg.setState({ focusSeq: seq })
    }
    setCursor(slide)
  }

  // Ctrl+Shift+F: procurar nesta mensagem
  useEffect(() => {
    if (focusRequest?.kind === 'search-narrow' && focusRequest.payload === 'mensagens') findRef.current?.select()
  }, [focusRequest])

  // vai para o resultado atual da busca na mensagem: a palavra no centro e a prévia no pedaço dela
  useEffect(() => {
    const seq = cur < 0 ? undefined : matches.page ? pgGroup[0] : matches.seqs[cur]
    if (seq == null) return
    const i = paras.findIndex((p) => p.seq === seq)
    if (isOpen && i >= 0) {
      const off = matches.byNumber ? -1 : firstHit(paras[i].text, matches.terms, matches.phrases, true)
      setCursor(starts[i] + (off > 0 ? chunkIndexAt(paras[i].text, parts[i], off) : 0))
    }
    nextScroll.current = 'none'
    useMsg.setState({ focusSeq: seq })
    // página: o 1º bloco dela no alto, para o grupo inteiro caber na tela
    requestAnimationFrame(() => scrollTo(seq, matches.page ? 'start' : 'center', true))
  }, [findIdx, matches]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => setFindIdx(0), [find, variantId])

  // aberto pelo "eras 60" (Ctrl+K, pesquisa) ou pelo Abrir da página de outro capítulo: a busca já vem com a página
  useEffect(() => {
    const pf = useMsg.getState().pendingFind
    if (pf == null) return
    useMsg.setState({ pendingFind: null })
    setFind(pf)
    setFindIdx(0)
  }, [group, variantId])

  // trocar Parágrafos ⇄ Slides: o parágrafo que estava no centro da tela continua no centro
  const keepSeq = useRef<number | null>(null)
  const setView = (msgView: 'paragrafos' | 'slides') => {
    if ((msgView === 'slides') === bySlides) return
    const body = bodyRef.current
    if (body) {
      const r = body.getBoundingClientRect()
      const focused = focusSeq != null ? body.querySelector(`[data-seq="${focusSeq}"]`)?.getBoundingClientRect() : null
      if (focused && focused.bottom > r.top && focused.top < r.bottom) keepSeq.current = focusSeq
      else {
        const mid = r.top + r.height / 2
        const rows = [...body.querySelectorAll<HTMLElement>('[data-seq]')]
        const hit = rows.find((el) => el.getBoundingClientRect().bottom >= mid)
        keepSeq.current = hit ? +hit.dataset.seq! : null
      }
    }
    saveSettings({ msgView })
  }
  useEffect(() => {
    const seq = keepSeq.current
    keepSeq.current = null
    const body = bodyRef.current
    const el = seq != null ? body?.querySelector(`[data-seq="${seq}"]`) : null
    if (!body || !el) return
    // no modo Slides os parágrafos longe da tela têm altura estimada (content-visibility): ao montar, a
    // altura real empurra o alvo; confere por alguns quadros e centraliza de novo se saiu do lugar
    el.scrollIntoView({ block: 'center' })
    let frames = 12
    let raf = 0
    const check = () => {
      const r = body.getBoundingClientRect()
      const b = el.getBoundingClientRect()
      if (Math.abs(b.top + b.bottom - r.top - r.bottom) > 8) el.scrollIntoView({ block: 'center' })
      if (--frames > 0) raf = requestAnimationFrame(check)
    }
    raf = requestAnimationFrame(check)
    return () => cancelAnimationFrame(raf)
  }, [bySlides])
  // soltar o mouse depois de arrastar no leitor, em qualquer lugar da janela: vira trecho (selectionToTrecho, abaixo)
  const toTrecho = useRef<(e: { detail: number }) => void>(() => {})
  useEffect(() => {
    const up = (e: MouseEvent) => {
      if (!dragging.current) return
      dragging.current = false
      toTrecho.current(e)
    }
    window.addEventListener('mouseup', up)
    return () => window.removeEventListener('mouseup', up)
  }, [])

  // o trecho vale para a Prévia, o Enter e o Projetar (como na Bíblia), enquanto estiver escolhido; os efeitos
  // ficam antes do retorno sem mensagem (regra dos hooks) e leem o item do trecho montado mais abaixo
  const trechoNow = useRef<Item | null>(null)
  const trechoKey = group && trecho?.done ? `${variantId}:${trecho.ia}.${trecho.oa}-${trecho.ib}.${trecho.ob}|${layoutKey}` : ''
  useEffect(() => {
    useMsg.setState({ trecho: trechoKey ? trechoNow.current : null })
  }, [trechoKey, paras])
  useEffect(() => () => useMsg.setState({ trecho: null }), [])
  // um trecho novo conta para a dica de como escolher (some no 3º)
  const trechoSpan = trecho?.done ? `${trecho.ia}.${trecho.oa}-${trecho.ib}.${trecho.ob}` : ''
  useEffect(() => {
    const s = useApp.getState().settings
    if (trechoSpan && s.tipTrechoMsg < 3) saveSettings({ tipTrechoMsg: s.tipTrechoMsg + 1 })
  }, [trechoSpan]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!group)
    return (
      <div className="center-empty">
        <Icon name="message" size={40} />
        <p>Escolha uma mensagem na lista à esquerda (ou pesquise).</p>
        <p className="hint">Clique num parágrafo põe na prévia • duplo clique projeta a partir dele • Ctrl + duplo clique numa palavra projeta só o slide dela • as traduções de uma mesma data ficam juntas e você escolhe qual usar.</p>
      </div>
    )

  // cópia antiga igual à revisão do Tabernáculo da Fé fica escondida (a não ser a que está aberta)
  const variants = group.variants.filter((v) => !v.superseded_by || v.id === variantId)
  const withText = variants.filter((v) => v.para_count > 0)
  const current = group.variants.find((v) => v.id === variantId)
  const compareMap = new Map(compareParas.map((p) => [p.num, p.text]))
  const sym = (s: { num: number; page?: number }) => paraMark(s, book) || (book ? 'início' : '§0')
  // Eras: a página só aparece na margem onde ela começa (vários blocos por página)
  const marks = paras.map((p, i) => (book ? ((p.page ?? 0) > 0 && p.page !== paras[i - 1]?.page ? `pág. ${p.page}` : '') : p.num > 0 ? String(p.num) : ''))
  const needsChoice = withText.length > 1 && !group.chosen
  const ownFind = find.trim() && !matches.byNumber
  const shownTerms = ownFind ? matches.terms : terms
  // procurar dentro da mensagem: começo de palavra vale; vindo da pesquisa: segue a opção "Palavra inteira"
  const shownHl = ownFind ? { phrases: matches.phrases, prefix: true } : hl
  const shownPhrases = shownHl.phrases
  const shownPrefix = shownHl.prefix
  const findKeys = keysFor('searchNarrow', settings.hotkeys).map(prettyCombo)[0]

  const projectFrom = (seq: number) => {
    const i = paras.findIndex((p) => p.seq === seq)
    if (item && i >= 0) project(item, starts[i])
  }
  const projectSlide = (slide: number) => {
    if (!item) return
    setCursor(slide)
    project(item, slide)
  }

  const toHolyrics = async () => {
    const seq = focusSeq ?? liveSeq ?? paras[0]?.seq
    const p = paras.find((x) => x.seq === seq)
    if (!p) return
    try {
      const code = whole && p.ch != null ? (chapters[p.ch]?.code ?? group.code) : group.code
      await api.holyricsShowSlides(chunkText(p.text, settings.slide.chunkChars).map((t) => `${t}\n\n${code} ${paraMark(p, book)}`.trimEnd()))
      toast('Parágrafo enviado ao Holyrics', 'ok')
    } catch (e) {
      fail(e)
    }
  }

  /** Sumário: começo do capítulo no alto e o 1º bloco dele na prévia (Enter projeta dali). */
  const goChapter = (c: BookChapter) => {
    const i = c.first
    if (!paras[i]) return
    select(paras[i].seq, starts[i])
    const el = bodyRef.current?.querySelector(`[data-chapter="${c.n}"]`)
    if (el) {
      el.scrollIntoView({ block: 'start' })
      settle(el, 'start')
      el.classList.remove('arrived')
      requestAnimationFrame(() => el.classList.add('arrived'))
    }
  }
  const pick = (seq: number, off: number) => {
    if (seq < 0) return picking || Date.now() - pickedAt.current < 600
    if (!picking) return false
    if (off < 0) return true
    pickedAt.current = Date.now()
    window.getSelection()?.removeAllRanges()
    if (!trA || trB) {
      setTrA({ seq, off })
      setTrB(null)
    } else {
      setTrB({ seq, off })
      setPicking(false)
    }
    return true
  }
  const clearTrecho = () => {
    setPicking(false)
    setTrA(null)
    setTrB(null)
    // o trecho estava no ar: o leitor mostra onde a projeção parou ("parou aqui") e → continua dali
    const s = useApp.getState()
    const at = s.live && msgContinues(s.live) ? (s.live.ref.stops as [number, number][] | undefined)?.[s.liveIndex] : undefined
    if (at) requestAnimationFrame(() => bodyRef.current?.querySelector(`[data-seq="${at[0]}"] .stop-here`)?.scrollIntoView({ block: 'center' }))
  }
  /**
   * Selecionou o texto arrastando o mouse (pode pegar vários parágrafos): a seleção vira o trecho, na palavra inteira,
   * sem clicar em "Trecho" antes. Duplo clique (seleciona uma palavra) continua sendo "projetar daqui".
   */
  const selectionToTrecho = (e: { detail: number }) => {
    if (e.detail > 1 || editing || bySlides) return
    const sel = window.getSelection()
    if (!sel || sel.isCollapsed || !sel.rangeCount) return
    const r = sel.getRangeAt(0)
    const body = bodyRef.current
    // o arrasto começa no leitor; pode terminar fora dele (soltou o mouse em outro painel)
    if (!body || !(body.contains(r.startContainer) || body.contains(r.endContainer))) return
    // seleção na tradução comparada fica como está (para copiar): não vira trecho
    const inCmp = (n: Node) => !!(n.nodeType === 1 ? (n as Element) : n.parentElement)?.closest('.cmp')
    if (inCmp(r.startContainer) || inCmp(r.endContainer)) return
    // texto de cada parágrafo, na ordem da tela (o <p> principal, nunca o da tradução comparada)
    const rows = [...body.querySelectorAll<HTMLElement>('[data-seq]')]
      .map((row) => ({ p: paras.find((x) => x.seq === +row.dataset.seq!), el: row.querySelector<HTMLElement>('p:not(.cmp)') }))
      .filter((x): x is { p: Paragraph; el: HTMLElement } => !!x.p && !!x.el)
    const where = (el: HTMLElement, node: Node, off: number) => {
      const pr = document.createRange()
      pr.selectNodeContents(el)
      return pr.comparePoint(node, off) // -1 antes do texto, 0 dentro, 1 depois
    }
    // ponta na margem, entre parágrafos, no nº do § ou fora do leitor: o parágrafo mais perto, por dentro da seleção
    const startAt = (node: Node, off: number) => {
      const i = rows.findIndex((x) => where(x.el, node, off) <= 0)
      if (i < 0) return null
      return { i, off: where(rows[i].el, node, off) === 0 ? offsetOf(rows[i].el, node, off) : 0 }
    }
    const endAt = (node: Node, off: number) => {
      const i = rows.findLastIndex((x) => where(x.el, node, off) >= 0)
      if (i < 0) return null
      return { i, off: where(rows[i].el, node, off) === 0 ? offsetOf(rows[i].el, node, off) : rows[i].p.text.length }
    }
    const a = startAt(r.startContainer, r.startOffset)
    const b = endAt(r.endContainer, r.endOffset)
    if (!a || !b) return
    // espaços nas pontas não puxam a palavra vizinha; começo no fim de um § = começo do seguinte (e o simétrico)
    let t = rows[a.i].p.text
    while (a.off < t.length && /\s/.test(t[a.off])) a.off++
    if (a.off >= t.length && a.i + 1 < rows.length) Object.assign(a, { i: a.i + 1, off: 0 })
    t = rows[b.i].p.text
    while (b.off > 0 && /\s/.test(t[b.off - 1])) b.off--
    if (b.off <= 0 && b.i > 0) Object.assign(b, { i: b.i - 1, off: rows[b.i - 1].p.text.length })
    if (b.i < a.i || (b.i === a.i && b.off <= a.off)) return
    const pos = [
      { seq: rows[a.i].p.seq, off: a.off },
      { seq: rows[b.i].p.seq, off: b.off },
    ]
    sel.removeAllRanges()
    setEditing(false)
    setPicking(false)
    setTrA(pos[0])
    setTrB(pos[1])
  }
  toTrecho.current = selectionToTrecho
  /** Só o trecho escolhido, dividido em slides como o resto da mensagem (mesmo rodapé). */
  const trechoItem = () => {
    if (!trecho?.done) return null
    const pieces = paras.slice(trecho.ia, trecho.ib + 1).map((p, k) => {
      const [from, to] = trechoRange(trecho.ia + k)
      return { seq: p.seq, from, to }
    })
    const [a, b] = [paras[trecho.ia].seq, paras[trecho.ib].seq]
    return pieceItem(pieces, `trecho:${a}.${trecho.oa}-${b}.${trecho.ob}`, 'trecho', { trecho: { a, oa: trecho.oa, b, ob: trecho.ob } })
  }
  const tItem = trecho?.done ? trechoItem() : null
  const projectTrecho = () => {
    if (tItem) project(tItem, 0)
  }
  trechoNow.current = tItem
  /** Onde a projeção do trecho (ou da continuação dele) está, fora do trecho escolhido: [seq, caractere]. */
  const stopAt = live && live.key !== tItem?.key && msgContinues(live) ? ((live.ref.stops as [number, number][] | undefined)?.[liveIndex] ?? null) : null
  const armed = !!tItem && edgeArmed?.key === tItem.key ? edgeArmed : null

  // as linhas do leitor são memorizadas: recebem as ações por uma referência estável (sempre a versão atual)
  act.current = { select, projectSlide, projectFrom, startEdit, pick }

  const step = (d: number) => {
    if (!matches.seqs.length) return
    setFindIdx((i) => i + d)
  }
  /** Página procurada que está em outro capítulo (ou continua nele): oferece abrir já na página. */
  const otherPage = pageAsk != null && !matches.page && where?.n === pageAsk && where.at && where.at.groupId !== group.id ? where : null
  const findCount = () => {
    if (!find.trim()) return `${paras.length.toLocaleString('pt-BR')} ${book ? 'blocos' : '§'}`
    if (pageAsk != null) {
      if (matches.page && cur >= 0) return gapNow ? `pág. ${pageAsk} · no bloco da ${bookPg.pages[cur]}` : `pág. ${bookPg.pages[cur]} · ${pgGroup.length} bloco${pgGroup.length === 1 ? '' : 's'}`
      if (whole) return `O livro vai da pág. ${bookPg.pages[0]} à ${bookPg.pages[bookPg.pages.length - 1]}`
      if (where?.n !== pageAsk) return '…'
      if (!where.at) return `O livro vai da pág. ${where.min} à ${where.max}`
      return ''
    }
    if (!matches.seqs.length) return 'nada'
    // livro inteiro: de qual capítulo é o resultado
    const ch = whole ? chapters[paras[matches.seqs[cur]]?.ch ?? -1] : null
    return `${cur + 1}/${matches.seqs.length}${ch ? ` · ${ch.short}` : ''}`
  }

  return (
    <div className="reader">
      <div className="center-head">
        <div className="center-title">
          <h1>
            <span className="code">{group.code}</span> {current?.title || group.title}
          </h1>
          <span>{whole ? `Livro completo · ${chapters.length} capítulos` : [current?.local || group.local, current ? translationName(current.translation) : ''].filter(Boolean).join(' · ')}</span>
        </div>
        <div className="toolbar">
          <button
            className={editing ? 'on' : ''}
            onClick={() => {
              setEditing(!editing)
              setEditSeq(null)
              if (!editing && bySlides) setView('paragrafos')
            }}
            title="Corrigir o texto: clique num parágrafo para editar (erro de escrita, palavras grudadas) ou juntar com o seguinte"
          >
            <Icon name="edit" /> {editing ? 'Editando' : 'Editar'}
          </button>
          <div className="seg" role="group" aria-label="Como mostrar a mensagem">
            <button className={bySlides ? '' : 'on'} onClick={() => setView('paragrafos')} title="Parágrafo inteiro">
              Parágrafos
            </button>
            <button
              className={bySlides ? 'on' : ''}
              onClick={() => {
                setEditing(false)
                setEditSeq(null)
                setView('slides')
              }}
              title="Cada parágrafo dividido como vai para o telão"
            >
              Slides
            </button>
          </div>
          <button
            className={picking ? 'on' : ''}
            onClick={() => {
              if (picking) return setPicking(false)
              setEditing(false)
              setEditSeq(null)
              if (bySlides) setView('paragrafos')
              setTrA(null)
              setTrB(null)
              setPicking(true)
            }}
            disabled={!paras.length}
            title="Projetar só uma parte do texto: clique na palavra onde o slide começa e na palavra onde termina"
          >
            <Icon name="brackets" /> Trecho
          </button>
          <button className="primary" onClick={() => (tItem ? projectTrecho() : isOpen ? projectSlide(cursor) : projectFrom(focusSeq ?? paras[0]?.seq ?? 0))} disabled={!paras.length} title={tItem ? 'Projetar o trecho escolhido (Enter)' : 'Projetar o slide da prévia (Enter)'}>
            <Icon name="play" /> Projetar
          </button>
          <button onClick={addCurrentToPlaylist} disabled={!item} title="Adicionar à lista (com o parágrafo selecionado)">
            <Icon name="list" /> Lista
          </button>
          <button onClick={toHolyrics} disabled={!paras.length} title="Mostrar o parágrafo no Holyrics (API)">
            <Icon name="send" /> Holyrics
          </button>
        </div>
      </div>

      {whole ? (
        <BookNav chapters={chapters} bodyRef={bodyRef} onGo={goChapter} meta={`${chapters.length} capítulos · pág. ${bookPg.pages[0]}–${bookPg.pages[bookPg.pages.length - 1]}`} />
      ) : (
      <div className="translations">
        {variants.map((v) => (
          <button
            key={v.id}
            className={`tr-tab${v.id === variantId ? ' on' : ''}${v.para_count === 0 ? ' notext' : ''}`}
            onClick={() => v.para_count > 0 && setVariant(v.id)}
            disabled={v.para_count === 0}
            title={`${v.title}\n${translationName(v.translation)}\n${SOURCE_LABEL[v.source] ?? v.source} · ${v.para_count} parágrafos`}
          >
            {group.preferred_variant === v.id && group.chosen && <Icon name="check" size={13} />}
            <b>{v.translation || 'sem código'}</b>
            <small>
              {!v.para_count
                ? 'sem texto'
                : isBook(v.source)
                  ? `Eras${v.id === variantId && bookPg.pages.length ? ` · pág. ${bookPg.pages[0]}–${bookPg.pages[bookPg.pages.length - 1]}` : ''} · ${v.para_count} blocos`
                  : `${SOURCE_LABEL[v.source] ?? v.source} · ${v.para_count}§`}
              {similar[v.id] && (
                <span className="same" title="Texto quase igual: provavelmente a mesma tradução vinda de outra fonte">
                  {' '}
                  ≈ {group.variants.find((x) => x.id === similar[v.id].other)?.translation} {Math.round(similar[v.id].ratio * 100)}%
                </span>
              )}
            </small>
          </button>
        ))}
        <div className="tr-actions">
          {needsChoice && !hintOff.has(group.id) && (
            <span className="choice-hint" title="Leia, compare e clique em Usar esta tradução na que vai ser usada; as outras continuam guardadas">
              {withText.length} traduções: escolha a que vai ser usada
              <button className="icon-btn tiny" onClick={() => setHintOff((s) => new Set(s).add(group.id))} title="Dispensar o aviso (a escolha continua no botão ao lado)" aria-label="Dispensar o aviso">
                <Icon name="x" size={12} />
              </button>
            </span>
          )}
          {current && current.para_count > 0 && !(group.chosen && group.preferred_variant === current.id) && withText.length > 1 && (
            <button className="primary small" onClick={() => choose(current.id)}>
              Usar esta tradução
            </button>
          )}
          {withText.length > 1 && (
            <select value={compareId ?? ''} onChange={(e) => setCompare(e.target.value ? +e.target.value : null)} title="Mostrar outra tradução ao lado">
              <option value="">Comparar com…</option>
              {withText
                .filter((v) => v.id !== variantId)
                .map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.translation} ({SOURCE_LABEL[v.source] ?? v.source})
                  </option>
                ))}
            </select>
          )}
        </div>
      </div>
      )}
      {(editing || current?.edited) && (
        <div className="banner edit">
          {editing ? 'Modo de edição: clique num parágrafo para corrigir o texto. Ctrl+Enter salva, Esc cancela.' : 'Você corrigiu o texto desta tradução.'}
          {current?.edited && ' A sincronização não troca o seu texto. '}
          {current?.edited && (
            <button className="small" onClick={undoEdits}>
              Desfazer correções
            </button>
          )}
        </div>
      )}
      <div className="find-bar">
        <Icon name="search" />
        <input
          ref={findRef}
          value={findText}
          onChange={(e) => setFind(e.target.value)}
          // clicar no campo (vindo de fora) escolhe o texto todo: digitar outra página ou palavra já substitui
          onMouseDown={(e) => {
            const el = e.currentTarget
            if (document.activeElement !== el && el.value) {
              e.preventDefault()
              el.focus()
              el.select()
            }
          }}
          onFocus={(e) => e.currentTarget.select()}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              if (otherPage && pageAsk != null) openBookPage(pageAsk)
              else step(e.shiftKey ? -1 : 1)
            }
            // ↑/↓ no campo: resultado (ou página) anterior/seguinte
            if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && matches.seqs.length) {
              e.preventDefault()
              step(e.key === 'ArrowUp' ? -1 : 1)
            }
            if (e.key === 'Escape' && findText) {
              // limpa a busca e fica no campo; um 2º Esc logo em seguida não chega ao telão
              e.stopPropagation()
              guardEsc()
              setFind('')
            }
          }}
          placeholder={book ? 'Procurar: palavras, "frase" ou nº da página' : 'Procurar na mensagem: palavras, "frase" ou §nº'}
          aria-label="Procurar nesta mensagem"
        />
        {findKeys && (
          <kbd className="find-kbd" title="Atalho para este campo">
            {findKeys}
          </kbd>
        )}
        {findText && (
          <button
            className="icon-btn"
            onClick={() => {
              setFind('')
              findRef.current?.focus()
            }}
            title="Limpar a busca (Esc)"
            aria-label="Limpar a busca"
          >
            <Icon name="x" />
          </button>
        )}
        {otherPage?.at ? (
          <span className="find-where">
            pág. {otherPage.n} {otherPage.exact ? 'está' : 'continua'} em <b>{otherPage.at.title}</b>
            <button className="small" onClick={() => openBookPage(otherPage.n)} title="Abrir o capítulo já nesta página (Enter)">
              Abrir
            </button>
          </span>
        ) : (
          <span className="find-count" aria-live="polite">
            {findCount()}
          </span>
        )}
        <button className="icon-btn" onClick={() => step(-1)} disabled={!matches.seqs.length} title="Anterior (Shift+Enter)">
          <Icon name="arrowUp" />
        </button>
        <button className="icon-btn" onClick={() => step(1)} disabled={!matches.seqs.length} title="Próximo (Enter)">
          <Icon name="arrowDown" />
        </button>
      </div>

      {(picking || trecho) && (
        <div className="banner trecho-bar">
          <span>
            {picking && !trA ? (
              'Trecho: clique na palavra onde o slide começa.'
            ) : picking || !trecho ? (
              'Agora clique na palavra onde o slide termina.'
            ) : (
              <>
                Trecho: {sym(paras[trecho.ia])} “{paras[trecho.ia].text.slice(trecho.oa).split(/\s+/).slice(0, 4).join(' ')}…” até {sym(paras[trecho.ib])} “…
                {paras[trecho.ib].text.slice(0, trecho.ob).split(/\s+/).slice(-4).join(' ')}” · {tItem?.slides.length ?? 0} slide{tItem?.slides.length === 1 ? '' : 's'}
              </>
            )}
          </span>
          {tItem && (
            <button className="primary small" onClick={projectTrecho} title="Projetar só o trecho escolhido">
              <Icon name="play" /> Projetar trecho
            </button>
          )}
          {armed && (
            <span className="trecho-fim" role="status">
              {armed.delta > 0 ? 'Fim do trecho · → de novo continua' : 'Começo do trecho · ← de novo volta'}
            </span>
          )}
          <button className="small" onClick={clearTrecho} title={picking ? undefined : 'Limpar o trecho: o leitor mostra onde a projeção parou, e → continua dali'}>
            {picking ? 'Cancelar' : 'Limpar'}
          </button>
          {settings.tipTrechoMsg < 3 && (
            <p className="trecho-tip">
              Dica: selecione com o mouse o pedaço que quer projetar.
              <button className="icon-btn" onClick={() => saveSettings({ tipTrechoMsg: 3 })} aria-label="Fechar a dica" title="Não mostrar mais">
                <Icon name="x" size={12} />
              </button>
            </p>
          )}
          {tItem && (
            <ol className="trecho-slides" aria-label="Slides do trecho">
              {tItem.slides.map((s, k) => (
                <li key={k} className={live?.key === tItem.key && liveIndex === k ? 'on-air' : undefined} onDoubleClick={() => project(tItem, k)}>
                  <span className="n">{k + 1}</span>
                  <span className="t">{s.text}</span>
                </li>
              ))}
            </ol>
          )}
        </div>
      )}

      <div className={`reader-body${compareId ? ' compare' : ''}${picking ? ' picking' : ''}${whole ? ' whole' : ''}`} ref={bodyRef} onMouseDown={() => (dragging.current = true)}>
        {loading && <div className="hint">Carregando…</div>}
        {!paras.length && !loading && <div className="center-empty">Esta tradução não tem texto. Escolha outra acima ou sincronize o Busca CBB / Tabernáculo da Fé.</div>}
        {paras.map((p, i) => {
          const head = headAt.get(p.seq)
          const row = rowOf(p, i)
          return head ? (
            <Fragment key={p.id}>
              <ChapterHead c={head} slides={bySlides} />
              {row}
            </Fragment>
          ) : (
            row
          )
        })}
      </div>
    </div>
  )

  /** Linha do leitor (parágrafo, slides ou edição) do bloco `i`. */
  function rowOf(p: Paragraph, i: number) {
          const cmp = compareId ? (compareMap.get(p.num) ?? null) : undefined
          const st = starts[i]
          const n = parts[i].length
          if (bySlides)
            return (
              <ParaSlides
                key={p.id}
                p={p}
                mark={marks[i]}
                start={st}
                parts={parts[i]}
                focus={p.seq === focusSeq}
                live={p.seq === liveSeq}
                match={matchSet.has(p.seq)}
                pg={pgOf(p.seq)}
                cur={isOpen && cursor >= st && cursor < st + n ? cursor : -1}
                air={isLive && liveIndex >= st && liveIndex < st + n ? liveIndex : -1}
                terms={ownFind && !matches.lit?.has(p.seq) ? NO_TERMS : shownTerms}
                phrases={ownFind && !matches.lit?.has(p.seq) ? NO_PHRASES : shownPhrases}
                prefix={shownPrefix}
                cmp={cmp}
                act={act}
              />
            )
          if (editing && editSeq === p.seq)
            return (
              <div key={p.id} data-seq={p.seq} className="para editing">
                <PNum mark={marks[i]} />
                <div className="para-edit">
                  <textarea
                    autoFocus
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                        e.preventDefault()
                        saveEdit()
                      }
                      if (e.key === 'Escape') {
                        e.preventDefault()
                        e.stopPropagation()
                        setEditSeq(null)
                      }
                    }}
                    rows={Math.min(14, Math.max(3, Math.ceil(draft.length / 110)))}
                    aria-label={`Texto do parágrafo ${p.num}`}
                  />
                  <div className="row-buttons">
                    <button className="primary small" onClick={saveEdit} disabled={saving || !draft.trim()}>
                      Salvar (Ctrl+Enter)
                    </button>
                    <button className="small" onClick={() => joinNext(p.seq)} disabled={saving || i === paras.length - 1 || (whole && p.ch !== paras[i + 1]?.ch)} title="O parágrafo seguinte entra no fim deste (para texto partido no meio)">
                      Juntar com o seguinte
                    </button>
                    <button className="small" onClick={() => setEditSeq(null)} disabled={saving}>
                      Cancelar
                    </button>
                  </div>
                </div>
              </div>
            )
          if (editing) return <EditTarget key={p.id} p={p} mark={marks[i]} act={act} />
          const [ra, rb] = trechoRange(i)
          return (
            <ParaView
              key={p.id}
              p={p}
              mark={marks[i]}
              start={st}
              parts={parts[i]}
              focus={p.seq === focusSeq}
              live={p.seq === liveSeq}
              match={matchSet.has(p.seq)}
              terms={ownFind && !matches.lit?.has(p.seq) ? NO_TERMS : shownTerms}
              phrases={ownFind && !matches.lit?.has(p.seq) ? NO_PHRASES : shownPhrases}
              prefix={shownPrefix}
              cmp={cmp}
              act={act}
              ra={ra}
              rb={rb}
              stop={stopAt?.[0] === p.seq ? stopAt[1] : -1}
              pg={pgOf(p.seq)}
            />
          )
  }
}
