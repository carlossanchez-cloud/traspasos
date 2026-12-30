import { useEffect, useId } from 'react'
import { X } from '@phosphor-icons/react'

// `conEscape={false}` en formularios largos (el acta) para no perder lo llenado con un Escape accidental.
export default function Modal({ title, onClose, children, wide, conEscape = true }) {
  // Escape cierra la ventana, igual que la X o tocar afuera.
  useEffect(() => {
    if (!conEscape) return undefined
    const alPresionar = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', alPresionar)
    return () => window.removeEventListener('keydown', alPresionar)
  }, [onClose, conEscape])

  const idTitulo = useId()
  return (
    <div className="fixed inset-0 bg-petroleo-900/55 backdrop-blur-[2px] z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-labelledby={idTitulo}
        className={`bg-white rounded-2xl shadow-elevada w-full ${wide ? 'max-w-2xl' : 'max-w-md'} max-h-[90vh] overflow-y-auto fade-in`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-100 sticky top-0 z-10 bg-white/95 backdrop-blur rounded-t-2xl">
          <h3 id={idTitulo} className="text-[17px] font-bold text-petroleo-800 leading-snug">{title}</h3>
          <button onClick={onClose} aria-label="Cerrar" title="Cerrar" className="grid place-items-center w-9 h-9 -mr-2 rounded-lg text-slate-500 hover:text-petroleo-800 hover:bg-slate-100 transition-colors">
            <X weight="bold" className="w-[18px] h-[18px]" />
          </button>
        </div>
        <div className="px-6 py-5">{children}</div>
      </div>
    </div>
  )
}
