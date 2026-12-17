// Centro na aba Mensagens: leitor com parágrafos numerados, procurar dentro da mensagem,
// escolha/comparação de traduções e projeção.
import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { api } from '../api'
import { chunkFor, mergeFor } from '../lib/fit'
import { chunkIndexAt, firstHit } from '../lib/hits'
import { keysFor, prettyCombo } from '../lib/hotkeys'
import { addCurrentToPlaylist } from '../lib/open'
import { chunkText, isBook, paraChunks, paraMark } from '../lib/slides'
import { textSimilarity, translationName } from '../lib/translations'
import { dropParas, messageItem, rawParas, republishMessage, useMsg } from '../state/msg'
import { useApp } from '../store'
import type { Paragraph } from '../types'
import { Highlight } from './Marked'
import { Icon } from './icons'
import { useShallow } from 'zustand/react/shallow'
import { confirm } from './Confirm'

const SOURCE_LABEL: Record<string, string> = { local: 'banco local', cbb: 'Busca CBB', tdf: 'Tabernáculo da Fé', hub: 'MessageHub', livro: 'livro', import: 'importada' }

const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/** Parágrafos que batem com o texto procurado: palavras (todas), "frase exata" ou §número. */
function findMatches(paras: Paragraph[], q: string): { seqs: number[]; terms: string[]; phrases: string[][]; byNumber: boolean } {
  const t = q.trim()
  if (!t) return { seqs: [], terms: [], phrases: [], byNumber: false }
  const num = t.match(/^§?\s*(\d{1,4})$/)
  if (num) {
    const n = +num[1]
    return { seqs: paras.filter((p) => p.num === n).map((p) => p.seq), terms: [], phrases: [], byNumber: true }
  }
  const phrase = t.match(/^"(.+)"$/)
  if (phrase) {
    const f = fold(phrase[1])
    return { seqs: paras.filter((p) => fold(p.text).includes(f)).map((p) => p.seq), terms: [], phrases: [fold(phrase[1]).split(/\s+/)], byNumber: false }
  }
  const ws = fold(t).split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 0)
  const seqs = paras
    .filter((p) => {
      const tokens = fold(p.text).split(/[^\p{L}\p{N}]+/u)
      return ws.every((w) => tokens.some((x) => x.startsWith(w)))
    })
    .map((p) => p.seq)
  return { seqs, terms: ws, phrases: [], byNumber: false }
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
}

const CompareCell = ({ cmp, num }: { cmp: string | null | undefined; num: number }) =>
  cmp === undefined ? null : <p className="cmp">{cmp ?? <em className="hint">(sem parágrafo {num})</em>}</p>

/** Parágrafo inteiro. Memorizado: mover a prévia ou o ao vivo só redesenha os parágrafos que mudam. */
const ParaView = memo(function ParaView({ p, mark, start, parts, focus, live, match, terms, phrases, prefix, cmp, act, ra = -1, rb = -1 }: RowProps) {
  const hl = (text: string) => <Highlight text={text} terms={terms} phrases={phrases} prefix={prefix} />
  return (
    <div
      data-seq={p.seq}
      className={`para${focus ? ' focus' : ''}${live ? ' live' : ''}${match ? ' match' : ''}`}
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
        {ra < 0 ? (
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
const ParaSlides = memo(function ParaSlides({ p, mark, start, parts, focus, live, match, cur, air, terms, phrases, prefix, cmp, act }: RowProps & { cur: number; air: number }) {
  return (
    <div data-seq={p.seq} className={`para by-slides${focus ? ' focus' : ''}${live ? ' live' : ''}${match ? ' match' : ''}`}>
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

export function MessageReader() {
  const { item, live, liveIndex, cursor, setCursor, project, settings, saveSettings, toast, fail, focusRequest } = useApp(useShallow((s) => ({ item: s.item, live: s.live, liveIndex: s.liveIndex, cursor: s.cursor, setCursor: s.setCursor, project: s.project, settings: s.settings, saveSettings: s.saveSettings, toast: s.toast, fail: s.fail, focusRequest: s.focusRequest })))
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
  const [find, setFind] = useState('')
  const [findIdx, setFindIdx] = useState(0)
  const isLive = !!item && live?.key === item.key && item.kind === 'message'
  const isOpen = item?.kind === 'message'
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

  const matches = useMemo(() => findMatches(paras, find), [paras, find])
  const matchSet = useMemo(() => new Set(matches.seqs), [matches])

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
  const reloadAfterEdit = async (focus: number | null) => {
    const g = useMsg.getState().group
    if (!g || variantId == null) return
    dropParas(variantId)
    await useMsg.getState().open(g.id, variantId, focus, terms, false, hl)
    useApp.getState().request('msg-data-changed', null)
  }
  const startEdit = (seq: number, text: string) => {
    setEditSeq(seq)
    setDraft(text)
  }
  const saveEdit = async () => {
    if (editSeq == null || variantId == null) return
    setSaving(true)
    try {
      await api.msgParaSave(variantId, editSeq, draft)
      const seq = editSeq
      setEditSeq(null)
      await reloadAfterEdit(seq)
      toast('Parágrafo corrigido', 'ok')
    } catch (e) {
      fail(e)
    } finally {
      setSaving(false)
    }
  }
  const joinNext = async (seq: number) => {
    if (variantId == null) return
    setSaving(true)
    try {
      // o que está sendo digitado vale antes de juntar
      if (editSeq === seq) await api.msgParaSave(variantId, seq, draft)
      const ok = await api.msgParaJoin(variantId, seq)
      setEditSeq(null)
      await reloadAfterEdit(seq)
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

  /** Rola até o parágrafo; no centro, até a palavra procurada dentro dele (não o começo do parágrafo). */
  const scrollTo = (seq: number | null, block: 'center' | 'nearest') => {
    const el = bodyRef.current?.querySelector(seq != null ? `[data-seq="${seq}"]` : '.para')
    if (!el) return
    const mark = block === 'center' && seq != null ? el.querySelector('p:not(.cmp) mark') : null
    ;(mark ?? el).scrollIntoView({ block: seq != null ? block : 'start' })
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
    const seq = matches.seqs[findIdx]
    if (seq == null) return
    const i = paras.findIndex((p) => p.seq === seq)
    if (isOpen && i >= 0) {
      const off = matches.byNumber ? -1 : firstHit(paras[i].text, matches.terms, matches.phrases, true)
      setCursor(starts[i] + (off > 0 ? chunkIndexAt(paras[i].text, parts[i], off) : 0))
    }
    nextScroll.current = 'none'
    useMsg.setState({ focusSeq: seq })
    requestAnimationFrame(() => scrollTo(seq, 'center'))
  }, [findIdx, matches]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => setFindIdx(0), [find, variantId])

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
  const book = isBook(current?.source)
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
      await api.holyricsShowSlides(chunkText(p.text, settings.slide.chunkChars).map((t) => `${t}\n\n${group.code} ${paraMark(p, book)}`.trimEnd()))
      toast('Parágrafo enviado ao Holyrics', 'ok')
    } catch (e) {
      fail(e)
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
    const sub = paras
      .slice(trecho.ia, trecho.ib + 1)
      .map((p, k) => {
        const [a, b] = trechoRange(trecho.ia + k)
        return { ...p, text: p.text.slice(a, b).trim() }
      })
      .filter((p) => p.text)
    const it = sub.length ? messageItem(sub) : null
    return it && { ...it, key: `${it.key}:trecho:${paras[trecho.ia].seq}.${trecho.oa}-${paras[trecho.ib].seq}.${trecho.ob}`, subtitle: `${it.subtitle} · trecho` }
  }
  const tItem = trecho?.done ? trechoItem() : null
  const projectTrecho = () => {
    if (tItem) project(tItem, 0)
  }

  // as linhas do leitor são memorizadas: recebem as ações por uma referência estável (sempre a versão atual)
  act.current = { select, projectSlide, projectFrom, startEdit, pick }

  const step = (d: number) => {
    if (!matches.seqs.length) return
    setFindIdx((i) => (i + d + matches.seqs.length) % matches.seqs.length)
  }

  return (
    <div className="reader">
      <div className="center-head">
        <div className="center-title">
          <h1>
            <span className="code">{group.code}</span> {current?.title || group.title}
          </h1>
          <span>{[current?.local || group.local, current ? translationName(current.translation) : ''].filter(Boolean).join(' · ')}</span>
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
          <button className="primary" onClick={() => (isOpen ? projectSlide(cursor) : projectFrom(focusSeq ?? paras[0]?.seq ?? 0))} disabled={!paras.length} title="Projetar o slide da prévia (Enter)">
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
              {v.para_count ? `${SOURCE_LABEL[v.source] ?? v.source} · ${v.para_count}§` : 'sem texto'}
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
          value={find}
          onChange={(e) => setFind(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              step(e.shiftKey ? -1 : 1)
            }
            if (e.key === 'Escape' && find) {
              e.stopPropagation()
              setFind('')
            }
          }}
          placeholder={`Procurar nesta mensagem: palavras, "frase" ou §número (${findKeys})`}
          aria-label="Procurar nesta mensagem"
        />
        <span className="find-count">
          {find.trim() ? (matches.seqs.length ? `${findIdx + 1}/${matches.seqs.length}` : 'nada') : `${paras.length} §`}
        </span>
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
          <button className="small" onClick={clearTrecho}>
            {picking ? 'Cancelar' : 'Limpar'}
          </button>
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

      <div className={`reader-body${compareId ? ' compare' : ''}${picking ? ' picking' : ''}`} ref={bodyRef} onMouseDown={() => (dragging.current = true)}>
        {loading && <div className="hint">Carregando…</div>}
        {!paras.length && !loading && <div className="center-empty">Esta tradução não tem texto. Escolha outra acima ou sincronize o Busca CBB / Tabernáculo da Fé.</div>}
        {paras.map((p, i) => {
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
                cur={isOpen && cursor >= st && cursor < st + n ? cursor : -1}
                air={isLive && liveIndex >= st && liveIndex < st + n ? liveIndex : -1}
                terms={shownTerms}
                phrases={shownPhrases}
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
                    <button className="small" onClick={() => joinNext(p.seq)} disabled={saving || i === paras.length - 1} title="O parágrafo seguinte entra no fim deste (para texto partido no meio)">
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
              terms={shownTerms}
              phrases={shownPhrases}
              prefix={shownPrefix}
              cmp={cmp}
              act={act}
              ra={ra}
              rb={rb}
            />
          )
        })}
      </div>
    </div>
  )
}
