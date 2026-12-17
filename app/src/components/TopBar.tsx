import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { api, inTauri } from '../api'
import { HOLYRICS_TABS, useApp, type Tab } from '../store'
import type { MonitorInfo } from '../types'
import { keysFor, prettyCombo, type ActionId } from '../lib/hotkeys'
import { Icon, type IconName } from './icons'
import { confirm } from './Confirm'
import { useShallow } from 'zustand/react/shallow'

const TABS: { id: Tab; label: string; icon: IconName; key: string }[] = [
  { id: 'letras', label: 'Letras', icon: 'music', key: 'Ctrl+1' },
  { id: 'biblia', label: 'Bíblia', icon: 'book', key: 'Ctrl+2' },
  { id: 'mensagens', label: 'Mensagens', icon: 'message', key: 'Ctrl+3' },
  { id: 'textos', label: 'Textos', icon: 'text', key: 'Ctrl+4' },
  { id: 'midia', label: 'Mídia', icon: 'image', key: 'Ctrl+5' },
]

export function TopBar() {
  const { tab, setTab, setModal, blank, setBlank, endPresentation, live, projectionOpen, setProjectionOpen, settings, saveSettings, fail, holyricsMode } = useApp(useShallow((s) => ({ tab: s.tab, setTab: s.setTab, setModal: s.setModal, blank: s.blank, setBlank: s.setBlank, endPresentation: s.endPresentation, live: s.live, projectionOpen: s.projectionOpen, setProjectionOpen: s.setProjectionOpen, settings: s.settings, saveSettings: s.saveSettings, fail: s.fail, holyricsMode: s.holyricsMode })))
  const tabs = holyricsMode ? TABS.filter((t) => HOLYRICS_TABS.includes(t.id)) : TABS
  const k = (id: ActionId) => keysFor(id, settings.hotkeys).map(prettyCombo)[0] ?? ''
  const [monitors, setMonitors] = useState<MonitorInfo[]>([])
  // indicador da aba ativa: um só, desliza de uma aba para a outra (só transform)
  const navRef = useRef<HTMLElement>(null)
  const [ind, setInd] = useState<{ x: number; w: number } | null>(null)
  useLayoutEffect(() => {
    const nav = navRef.current
    if (!nav) return
    const place = () => {
      const b = nav.querySelector<HTMLElement>('button.on')
      setInd(b ? { x: b.offsetLeft, w: b.offsetWidth } : null)
    }
    place()
    const ro = new ResizeObserver(place)
    ro.observe(nav)
    return () => ro.disconnect()
  }, [tab, tabs.length])

  // de novo a cada vez que o seletor é aberto: o cabo HDMI ligado depois do app aparece
  const loadMonitors = () => {
    if (inTauri()) api.monitorsList().then(setMonitors).catch(() => {})
  }
  useEffect(loadMonitors, [])

  const toggleProjection = async () => {
    try {
      if (projectionOpen) {
        await api.projectionClose()
        setProjectionOpen(false)
      } else {
        await api.projectionOpen(settings.monitor)
        setProjectionOpen(true)
      }
    } catch (e) {
      fail(e)
    }
  }

  const chooseMonitor = async (v: string) => {
    const monitor = v === '' ? null : +v
    // projeção aberta indo para o monitor do operador: cobre a tela de trabalho; só com o sim
    if (projectionOpen && monitors.find((m) => m.index === monitor)?.primary && !(await confirm('Levar a projeção para o monitor principal? Ela vai cobrir esta tela (a do operador).'))) return
    saveSettings({ monitor })
    if (projectionOpen) await api.projectionOpen(monitor).catch(fail)
  }

  return (
    <header className="topbar">
      {holyricsMode && (
        <button className="go-holyrics" onClick={() => api.goToHolyrics().catch(fail)} title="Volta para o Holyrics (o AVDP fica aberto, minimizado)">
          <Icon name="prev" /> Ir para Holyrics
        </button>
      )}
      <div className="brand">
        <img className="brand-logo" src="/logo.svg" alt="" /> <span className="brand-name">AVDP Busca</span>
      </div>
      <nav className={`tabs${ind ? ' has-ind' : ''}`} role="tablist" ref={navRef}>
        {ind && <span className="tab-ind" aria-hidden style={{ transform: `translateX(${ind.x}px) scaleX(${ind.w / 100})` }} />}
        {tabs.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} className={tab === t.id ? 'on' : ''} onClick={() => setTab(t.id)} title={`${t.label} (${prettyCombo(t.key)})`}>
            <Icon name={t.icon} /> <span className="tab-label">{t.label}</span>
          </button>
        ))}
      </nav>
      <button className="global-search" onClick={() => setModal({ type: 'search' })} title="Busca geral (Ctrl+K)">
        <Icon name="search" /> <span className="gs-text">Buscar música, versículo, mensagem…</span> <kbd>Ctrl K</kbd>
      </button>
      <div className="live-controls">
        <div className="key-group" role="group" aria-label="Tela do público">
        <button className={`blank-btn${blank === 'logo' ? ' on' : ''}`} onClick={() => setBlank('logo')} title={`Papel de parede: fundo sem texto (${k('wallpaper')})`}>
          <Icon name="image" /> <kbd>{k('wallpaper')}</kbd> <span className="bl-label">Fundo</span>
        </button>
        <button className={`blank-btn${blank === 'clear' ? ' on' : ''}`} onClick={() => setBlank('clear')} title={`Slide sem texto, mantém o fundo (${k('blank')})`}>
          <Icon name="eraser" /> <kbd>{k('blank')}</kbd> <span className="bl-label">Limpo</span>
        </button>
        <button className={`blank-btn${blank === 'black' ? ' on' : ''}`} onClick={() => setBlank('black')} title={`Tela preta (${k('black')})`}>
          <Icon name="square" /> <kbd>{k('black')}</kbd> <span className="bl-label">Preto</span>
        </button>
        <button className="blank-btn" onClick={endPresentation} disabled={!live && !projectionOpen} title={`Parar de projetar: limpa e fecha a janela de projeção (${k('exit')})`}>
          <Icon name="x" /> <kbd>{k('exit')}</kbd> <span className="bl-label">Sair</span>
        </button>
        </div>
        {holyricsMode ? (
          <>
            <span className="holyrics-badge" title="A projeção é do Holyrics: Projetar, setas, F8/F9/F10 e Esc mandam para ele">
              <Icon name="monitor" /> Pelo Holyrics
            </span>
            <button className="icon-btn" onClick={() => window.location.reload()} title="Recarregar o plugin (a janela recomeça no modo Holyrics; nada salvo se perde)">
              <Icon name="sync" size={18} />
            </button>
          </>
        ) : (
          <>
            <select className="monitor-select" value={settings.monitor ?? ''} onChange={(e) => chooseMonitor(e.target.value)} onFocus={loadMonitors} title="Monitor da projeção">
              <option value="">Em janela</option>
              {monitors.map((m) => (
                <option key={m.index} value={m.index}>
                  {m.primary ? '★ ' : ''}
                  {m.name.replace(/^\\\\\.\\/, '')} ({m.width}×{m.height})
                </option>
              ))}
            </select>
            <button className={`proj-btn${projectionOpen ? ' on' : ''}`} onClick={toggleProjection} title={`Abrir/fechar a janela de projeção (${k('toggleProjection')})`}>
              <Icon name="monitor" /> {projectionOpen ? 'Projetando' : 'Projetar'}
            </button>
          </>
        )}
        <button className="icon-btn" onClick={() => setModal({ type: 'settings' })} title="Configurações e fontes de dados">
          <Icon name="gear" size={18} />
        </button>
      </div>
    </header>
  )
}
