// Busca geral (Ctrl+K): referência bíblica, músicas, mensagens (código/título), versículos e parágrafos.
import { useEffect, useMemo, useRef, useState } from 'react'
import { api } from '../api'
import { openRef } from '../lib/open'
import { useBible } from '../state/bible'
import { ERAS_BOOK_ID, ERAS_BOOK_TITLE } from '../lib/erasBook'
import { bookPages, erasPageQuery, locatePage, openBookPage, useMsg } from '../state/msg'
import { guardEsc, useApp } from '../store'
import { defaultOpts, type GroupRow, type MsgHit, type SongHit, type VerseHit, type VerseRef } from '../types'
import { Marked } from './Marked'
import { Icon } from './icons'
import { useShallow } from 'zustand/react/shallow'
import { isBook } from '../lib/slides'

interface Entry {
  key: string
  section: string
  title: string
  sub?: string
  marked?: string
  run: (project: boolean) => void
}

export function GlobalSearch() {
  const { setModal, books, settings, setTab } = useApp(useShallow((s) => ({ setModal: s.setModal, books: s.books, settings: s.settings, setTab: s.setTab })))
  const [q, setQ] = useState('')
  const [ref, setRef] = useState<VerseRef | null>(null)
  const [songs, setSongs] = useState<SongHit[]>([])
  const [groups, setGroups] = useState<GroupRow[]>([])
  const [paras, setParas] = useState<MsgHit[]>([])
  const [verses, setVerses] = useState<VerseHit[]>([])
  const [sel, setSel] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const seq = useRef(0)
  /** Última posição do mouse na lista: item que nasce embaixo do mouse parado não rouba a seleção. */
  const lastPt = useRef<string | null>(null)
  const [searching, setSearching] = useState(false)
  const close = () => setModal(null)

  useEffect(() => inputRef.current?.focus(), [])

  useEffect(() => {
    const my = ++seq.current
    setSearching(!!q.trim())
    const t = setTimeout(() => {
      setGroups([])
      setParas([])
      setVerses([])
      setSel(0)
      if (!q.trim()) {
        setRef(null)
        setSongs([])
        return
      }
      // cada busca aparece quando chega: a referência e as músicas não esperam a busca de texto (FTS) das mensagens e da Bíblia
      const live = () => my === seq.current
      let pending = 4
      const done = () => {
        if (--pending === 0 && live()) setSearching(false)
      }
      const bible = settings.bibleVersions[0]
      const long = q.trim().length >= 3
      ;(/\d/.test(q) ? api.bibleParseRef(q).catch(() => null) : Promise.resolve(null)).then((r) => {
        if (live()) setRef(r)
        done()
      })
      api
        .songsSearch(q, defaultOpts(), '')
        .catch(() => null)
        .then((s) => {
          if (live()) setSongs(s?.hits.slice(0, 8) ?? [])
          done()
        })
      ;(long
        ? api.msgSearch({ query: q, opts: defaultOpts({ whole_word: true }), year_from: null, year_to: null, local: '', translations: [], sources: [], only_preferred: true, sort: 'relevance', by_message: false, limit: 6, offset: 0 }).catch(() => null)
        : Promise.resolve(null)
      ).then((m) => {
        if (live()) {
          setGroups(m?.direct.slice(0, 5) ?? [])
          setParas(m?.hits ?? [])
        }
        done()
      })
      ;(bible && long ? api.bibleSearch({ query: q, opts: defaultOpts({ whole_word: true }), bible, scope: 'all', book: 0, limit: 6 }).catch(() => null) : Promise.resolve(null)).then((v) => {
        if (live()) setVerses(v?.hits ?? [])
        done()
      })
    }, 120)
    return () => clearTimeout(t)
  }, [q, settings.bibleVersions])

  const erasPage = erasPageQuery(q)
  // capítulo dono da página pedida (índice das páginas já em cache depois da 1ª vez)
  const [erasAt, setErasAt] = useState<{ n: number; title: string } | null>(null)
  useEffect(() => {
    let live = true
    if (erasPage == null) return setErasAt(null)
    bookPages().then((idx) => {
      const at = locatePage(idx, erasPage).at
      if (live) setErasAt(at ? { n: +at.code.slice(-2), title: at.title } : null)
    })
    return () => {
      live = false
    }
  }, [erasPage])
  const entries = useMemo<Entry[]>(() => {
    const out: Entry[] = []
    // "eras 60": o livro das Eras inteiro, aberto já na página 60
    if (erasPage != null)
      out.push({ key: 'eras-page', section: 'Eras', title: `Uma Exposição das Sete Eras · pág. ${erasPage}`, sub: erasAt ? `Cap. ${erasAt.n} · ${erasAt.title} · abrir no livro completo` : 'Abrir o livro completo nesta página', run: (p) => openBookPage(erasPage, p, true) })
    // "eras", "eras completo", "sete eras": o livro inteiro (fica fora do banco, a busca de mensagens não acha)
    else if (/^(?:eras|eras completo|sete eras|livro das eras)$/i.test(q.trim()))
      out.push({
        key: 'eras-book',
        section: 'Eras',
        title: ERAS_BOOK_TITLE,
        sub: 'Os 10 capítulos em sequência',
        run: (p) => {
          setTab('mensagens')
          useMsg.getState().open(ERAS_BOOK_ID, null, null, [], p)
        },
      })
    if (ref) {
      const b = books.find((x) => x.id === ref.book)
      out.push({
        key: 'ref',
        section: 'Bíblia',
        title: `${b?.name} ${ref.chapter}${ref.verse ? ':' + ref.verse : ''}${ref.verse_end ? '-' + ref.verse_end : ''}`,
        sub: 'Abrir referência',
        run: (p) => {
          setTab('biblia')
          const range = ref.verse != null && ref.verse_end != null && ref.verse_end > ref.verse ? Array.from({ length: ref.verse_end - ref.verse + 1 }, (_, i) => ref.verse! + i) : []
          useBible.getState().go(ref.book, ref.chapter, ref.verse ?? null, p && ref.verse != null, range)
        },
      })
    }
    songs.forEach((s) =>
      out.push({ key: `s${s.id}`, section: 'Músicas', title: s.title, sub: s.artist, marked: s.marked, run: (p) => openRef('song', { id: s.id }, p) }),
    )
    groups.forEach((g) =>
      out.push({
        key: `g${g.id}`,
        section: 'Mensagens',
        title: `${g.code} ${g.title}`,
        sub: g.translations,
        run: (p) => {
          setTab('mensagens')
          useMsg.getState().open(g.id, null, null, [], p)
        },
      }),
    )
    verses.forEach((v) =>
      out.push({
        key: `v${v.book}-${v.chapter}-${v.verse}`,
        section: 'Versículos',
        title: v.reference,
        marked: v.marked,
        run: (p) => {
          setTab('biblia')
          useBible.getState().go(v.book, v.chapter, v.verse, p)
        },
      }),
    )
    paras.forEach((h) =>
      out.push({
        key: `p${h.paragraph_id}`,
        section: 'Parágrafos',
        title: `${h.code} ${h.title}${isBook(h.source) ? '' : ` §${h.num}`}`,
        sub: h.translation,
        marked: h.marked,
        run: (p) => {
          setTab('mensagens')
          useMsg.getState().open(h.group_id, h.variant_id, h.seq, [], p)
        },
      }),
    )
    return out
  }, [ref, songs, groups, verses, paras, books, setTab, erasPage, erasAt, q])

  const go = (e: Entry, project: boolean) => {
    close()
    e.run(project)
  }

  let lastSection = ''
  return (
    <div className="modal-back top" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div className="palette" role="dialog" aria-label="Busca geral">
        <div className="palette-input">
          <Icon name="search" size={18} />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Música, referência (jo 3 16), código de mensagem (65-1127), eras 60, palavras…"
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                // o 2º Esc de um duplo Esc não pode atravessar e encerrar o telão (mesma trava das janelas)
                e.preventDefault()
                e.stopPropagation()
                guardEsc()
                close()
              }
              else if (e.key === 'ArrowDown') {
                e.preventDefault()
                setSel((s) => Math.min(s + 1, entries.length - 1))
              } else if (e.key === 'ArrowUp') {
                e.preventDefault()
                setSel((s) => Math.max(s - 1, 0))
              } else if (e.key === 'Enter' && entries[sel]) go(entries[sel], e.ctrlKey || e.metaKey)
            }}
          />
        </div>
        <ul className="palette-list">
          {entries.map((e, i) => {
            const head = e.section !== lastSection ? e.section : null
            lastSection = e.section
            return (
              <li key={e.key}>
                {head && <div className="palette-section">{head}</div>}
                <div className={`palette-item${i === sel ? ' sel' : ''}`} onMouseMove={(ev) => {
                    const pt = `${ev.clientX},${ev.clientY}`
                    const moved = lastPt.current != null && lastPt.current !== pt
                    lastPt.current = pt
                    if (moved) setSel(i)
                  }} onClick={() => go(e, false)}>
                  <div className="r-title">{e.title}</div>
                  {e.sub && <div className="r-sub">{e.sub}</div>}
                  {e.marked && (
                    <div className="r-snippet">
                      <Marked text={e.marked} />
                    </div>
                  )}
                </div>
              </li>
            )
          })}
          {q.trim() && !entries.length && <li className="empty">{searching ? 'Buscando…' : 'Nada encontrado.'}</li>}
        </ul>
        <div className="palette-foot">
          <span>
            <kbd>↑</kbd>
            <kbd>↓</kbd> escolher
          </span>
          <span>
            <kbd>Enter</kbd> abrir
          </span>
          <span>
            <kbd>Ctrl+Enter</kbd> projetar
          </span>
          <span>
            <kbd>Esc</kbd> fechar
          </span>
        </div>
      </div>
    </div>
  )
}
