// Caixa de confirmação e de texto do próprio app, no lugar do confirm()/prompt() do WebView2 (caixa branca do sistema,
// "tauri.localhost diz", botões OK/Cancelar). Mesma chamada: `if (!(await confirm('Excluir…?'))) return`.
// Enquanto ela está aberta, os atalhos do app e o Esc das outras janelas esperam (App.tsx e Modal.tsx olham `.ask-back`).
import { useEffect, useRef, useState } from 'react'
import { guardEsc } from '../store'

type Ask = { msg: string; text?: string; done: (v: string | null) => void }
let open: ((a: Ask) => void) | null = null

const ask = (msg: string, text?: string) =>
  new Promise<string | null>((done) => (open ? open({ msg, text, done }) : done(null)))

/** Botão com o verbo da pergunta ("Excluir a música…?" → Excluir); sem verbo no começo, "Confirmar". */
const verbOf = (msg: string) => msg.match(/^(\p{Lu}\p{Ll}+r)\b/u)?.[1] ?? 'Confirmar'
/** Verbo que apaga ou perde trabalho: o botão fica vermelho e o foco vai para Cancelar (Enter sem querer não apaga). */
const DANGER = new Set(['Excluir', 'Remover', 'Tirar', 'Desfazer', 'Descartar', 'Apagar'])
/** Separador entre a pergunta e o detalhe (linha em branco). */
const PARA = '\n\n'

export const confirm = async (msg: string) => (await ask(msg)) !== null
export const prompt = (msg: string, initial = '') => ask(msg, initial)

export function AskHost() {
  const [cur, setCur] = useState<Ask | null>(null)
  const [text, setText] = useState('')
  const okRef = useRef<HTMLButtonElement>(null)
  const cancelRef = useRef<HTMLButtonElement>(null)
  const inRef = useRef<HTMLInputElement>(null)
  useEffect(() => {
    open = (a) => {
      setText(a.text ?? '')
      setCur(a)
    }
    return () => {
      open = null
    }
  }, [])
  const close = (v: string | null) => {
    cur?.done(v)
    setCur(null)
  }
  useEffect(() => {
    if (!cur) return
    const prev = document.activeElement as HTMLElement | null
    if (cur.text !== undefined) inRef.current?.select()
    else if (DANGER.has(verbOf(cur.msg))) cancelRef.current?.focus()
    else okRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopImmediatePropagation()
        guardEsc()
        cur.done(null)
        setCur(null)
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => {
      window.removeEventListener('keydown', onKey, true)
      prev?.focus?.()
    }
  }, [cur])
  if (!cur) return null
  const isText = cur.text !== undefined
  const danger = !isText && DANGER.has(verbOf(cur.msg))
  return (
    <div className="ask-back" onMouseDown={(e) => e.target === e.currentTarget && close(null)}>
      <form
        className="ask"
        role="alertdialog"
        aria-modal
        aria-labelledby="ask-msg"
        onSubmit={(e) => {
          e.preventDefault()
          if (!isText || text.trim()) close(isText ? text.trim() : '')
        }}
      >
        {/* 1º parágrafo = a pergunta; o resto (depois de uma linha em branco) = o detalhe, mais discreto */}
        <p id="ask-msg">
          <span className="ask-title">{cur.msg.split(PARA)[0]}</span>
          {cur.msg.includes(PARA) && <span className="ask-sub">{cur.msg.split(PARA).slice(1).join(PARA)}</span>}
        </p>
        {isText && <input ref={inRef} value={text} onChange={(e) => setText(e.target.value)} aria-labelledby="ask-msg" />}
        <div className="ask-buttons">
          <button ref={cancelRef} type="button" onClick={() => close(null)}>
            Cancelar
          </button>
          <button ref={okRef} type="submit" className={danger ? 'danger solid' : 'primary'} disabled={isText && !text.trim()}>
            {isText ? 'OK' : verbOf(cur.msg)}
          </button>
        </div>
      </form>
    </div>
  )
}
