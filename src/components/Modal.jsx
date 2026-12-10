import { useEffect } from 'react'
import { Icon } from '../lib/icons'

// `conEscape={false}` en formularios largos (el acta) para no perder lo llenado con un Escape accidental.
export default function Modal({ title, onClose, children, wide, conEscape = true }) {
  // Escape cierra la ventana, igual que la X o tocar afuera.
  useEffect(() => {
    if (!conEscape) return undefined
    const alPresionar = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', alPresionar)
    return () => window.removeEventListener('keydown', alPresionar)
  }, [onClose, conEscape])

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div
        className={`bg-white rounded-2xl shadow-2xl w-full ${wide ? 'max-w-2xl' : 'max-w-md'} max-h-[90vh] overflow-y-auto fade-in`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 sticky top-0 bg-white rounded-t-2xl">
          <h3 className="font-bold text-slate-800">{title}</h3>
          <button onClick={onClose} aria-label="Cerrar" title="Cerrar" className="text-slate-400 hover:text-slate-700">
            <Icon name="X" className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  )
}
