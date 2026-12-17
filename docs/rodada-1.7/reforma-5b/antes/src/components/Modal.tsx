import { useEffect, type ReactNode } from 'react'
import { guardEsc } from '../store'
import { Icon } from './icons'

export function Modal({ title, onClose, children, footer, wide }: { title: ReactNode; onClose: () => void; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Esc num campo com texto que se limpa com Esc (busca de opção) limpa o campo; o segundo Esc fecha
      const a = document.activeElement as HTMLInputElement | null
      if (a?.dataset.escClears !== undefined && a.value) return
      if (e.key === 'Escape' && !document.querySelector('.keycap.capturing, .ask-back')) {
        e.stopPropagation()
        guardEsc()
        onClose()
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [onClose])
  return (
    <div className="modal-back" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal${wide ? ' wide' : ''}`} role="dialog" aria-modal>
        <header className="modal-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} title="Fechar (Esc)">
            <Icon name="x" />
          </button>
        </header>
        <div className="modal-body">{children}</div>
        {footer && <footer className="modal-foot">{footer}</footer>}
      </div>
    </div>
  )
}
