import { useApp } from '../store'
import { Icon } from './icons'

export function Toasts() {
  const toasts = useApp((s) => s.toasts)
  const dismiss = useApp((s) => s.dismissToast)
  return (
    <div className="toasts" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast ${t.kind}`}>
          <span>{t.text}</span>
          {t.action && (
            <button
              className="small toast-action"
              onClick={() => {
                t.action!.run()
                dismiss(t.id)
              }}
            >
              {t.action.label}
            </button>
          )}
          <button className="icon-btn tiny toast-x" onClick={() => dismiss(t.id)} title="Fechar aviso" aria-label="Fechar aviso">
            <Icon name="x" size={12} />
          </button>
        </div>
      ))}
    </div>
  )
}
