// Textos avulsos (avisos, estudos, poesias, trechos importados de PDF/Word/HTML).
import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '../api'
import { slideOptsFor } from '../lib/fit'
import { textItem } from '../lib/slides'
import { useApp } from '../store'
import type { TextDoc } from '../types'
import { Marked } from './Marked'
import { Icon } from './icons'
import { useShallow } from 'zustand/react/shallow'
import { confirm } from './Confirm'

export function TextsPanel() {
  const { openItem, item, setModal, fail, focusRequest, addToPlaylist } = useApp(useShallow((s) => ({ openItem: s.openItem, item: s.item, setModal: s.setModal, fail: s.fail, focusRequest: s.focusRequest, addToPlaylist: s.addToPlaylist })))
  const [query, setQuery] = useState('')
  const [docs, setDocs] = useState<TextDoc[]>([])
  const [sel, setSel] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLUListElement>(null)

  const load = useCallback(
    () =>
      api
        .textsList(query)
        .then((d) => {
          setDocs(d)
          setSel((s) => Math.min(s, Math.max(0, d.length - 1)))
        })
        .catch(fail),
    [query, fail],
  )
  useEffect(() => {
    const t = setTimeout(load, 120)
    return () => clearTimeout(t)
  }, [load])
  // cada pedido uma vez só (o efeito roda de novo a cada letra digitada: sem isso, o Ctrl+F selecionava o campo de novo
  // e a letra seguinte apagava a anterior)
  const seen = useRef(0)
  useEffect(() => {
    if (!focusRequest || focusRequest.at <= seen.current) return
    seen.current = focusRequest.at
    if (focusRequest.kind === 'texts-changed') load()
    if (focusRequest.kind === 'focus-search' && focusRequest.payload === 'textos') inputRef.current?.select()
  }, [focusRequest, load])
  useEffect(() => {
    listRef.current?.querySelector('.sel')?.scrollIntoView({ block: 'nearest' })
  }, [sel])

  const open = async (id: number) => {
    try {
      openItem(textItem(await api.textGet(id), slideOptsFor('text')))
    } catch (e) {
      fail(e)
    }
  }

  const del = async () => {
    if (item?.kind !== 'text') return
    if (!(await confirm(`Excluir o texto "${item.title}"?`))) return
    await api.textDelete(item.ref.id as number).catch(fail)
    load()
  }

  return (
    <div className="panel">
      <div className="panel-head">
        <div className="search-row">
          <Icon name="search" className="search-ico" />
          <input
            ref={inputRef}
            className="search"
            placeholder="Buscar nos textos…"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setSel(0)
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault()
                setSel((s) => Math.min(s + 1, docs.length - 1))
              } else if (e.key === 'ArrowUp') {
                e.preventDefault()
                setSel((s) => Math.max(s - 1, 0))
              } else if (e.key === 'Enter' && docs[sel]) {
                e.preventDefault()
                open(docs[sel].id)
              } else if (e.key === 'Escape' && query) {
                e.stopPropagation()
                setQuery('')
              }
            }}
            aria-label="Buscar textos"
          />
          {query && (
            <button className="icon-btn clear" onClick={() => setQuery('')} title="Limpar">
              <Icon name="x" size={14} />
            </button>
          )}
        </div>
        <div className="list-meta">
          <span>
            {docs.length} texto{docs.length === 1 ? '' : 's'}
          </span>
        </div>
      </div>
      <ul className="result-list" ref={listRef} role="listbox">
        {docs.map((d, i) => (
          <li
            key={d.id}
            role="option"
            aria-selected={i === sel}
            className={`${i === sel ? 'sel' : ''}${item?.key === `text:${d.id}` ? ' open' : ''}`}
            onClick={() => {
              setSel(i)
              open(d.id)
            }}
          >
            <div className="r-title">{d.title}</div>
            {d.body ? (
              <div className="r-snippet">
                <Marked text={d.body} />
              </div>
            ) : (
              d.source && <div className="r-sub">{d.source}</div>
            )}
          </li>
        ))}
        {!docs.length && <li className="empty">Nenhum texto. Importe PDF, Word, HTML ou TXT, ou cole um texto.</li>}
      </ul>
      <div className="panel-foot">
        <button onClick={() => setModal({ type: 'text', id: 0 })}>
          <Icon name="plus" /> Novo
        </button>
        <button onClick={() => setModal({ type: 'import', target: 'text' })}>
          <Icon name="upload" /> Importar
        </button>
        <button onClick={() => item?.kind === 'text' && setModal({ type: 'text', id: item.ref.id as number })} disabled={item?.kind !== 'text'} title="Editar">
          <Icon name="edit" />
        </button>
        <button onClick={() => item?.kind === 'text' && addToPlaylist(item)} disabled={item?.kind !== 'text'} title="Adicionar à lista">
          <Icon name="list" />
        </button>
        <button className="danger" onClick={del} disabled={item?.kind !== 'text'} title="Excluir">
          <Icon name="trash" />
        </button>
      </div>
    </div>
  )
}
