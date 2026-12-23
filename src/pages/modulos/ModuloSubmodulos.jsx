import { Link } from 'react-router-dom'
import { Icon } from '../../lib/icons'
import Marco from '../../components/Marco'

// Modulo del menu principal con submodulos (Gestion de flota, Operaciones): menu lateral de la app, pagina de
// inicio con una tarjeta por submodulo y la pagina de cada submodulo mientras esta en construccion.
// `modulo` = { base, titulo, intro, submodulos: [{ to, icon, titulo, corto, texto }] } (ver src/lib/modulos.js).
function ModuloLayout({ children }) {
  return <Marco className="px-4 py-6 md:px-8"><div className="max-w-6xl mx-auto">{children}</div></Marco>
}

export default function ModuloInicio({ modulo }) {
  return (
    <ModuloLayout modulo={modulo}>
      <h1 className="text-2xl font-black text-slate-800">{modulo.titulo}</h1>
      <p className="text-sm text-slate-500 mb-5">{modulo.intro}</p>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {modulo.submodulos.map((m) => (
          <Link key={m.to} to={m.to} className="flex flex-col bg-white border border-slate-200 rounded-2xl p-5 hover:border-emerald-400 hover:shadow-md transition-all">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center mb-4"><Icon name={m.icon} className="w-6 h-6" /></div>
            <p className="font-black text-lg text-slate-800">{m.titulo}</p>
            <p className="text-sm text-slate-500 mt-1 flex-1">{m.texto}</p>
            <span className="mt-4 self-start text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700">En construcción</span>
          </Link>
        ))}
      </div>
    </ModuloLayout>
  )
}

// Pagina de cada submodulo mientras se construye.
export function SubmoduloEnConstruccion({ modulo, ruta }) {
  const m = modulo.submodulos.find((s) => s.to === ruta)
  return (
    <ModuloLayout modulo={modulo}>
      <div className="max-w-lg mx-auto bg-white border border-slate-200 rounded-2xl p-8 text-center mt-6">
        <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto mb-4"><Icon name={m.icon} className="w-6 h-6" /></div>
        <p className="text-lg font-black text-slate-800">{m.titulo}</p>
        <p className="text-sm text-slate-500 mt-1">{m.texto}</p>
        <p className="text-sm text-slate-400 mt-4 mb-6">Este módulo está en construcción.</p>
        <Link to={modulo.base} className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-lg">
          <Icon name="ArrowLeft" className="w-3.5 h-3.5" /> Volver a {modulo.titulo}
        </Link>
      </div>
    </ModuloLayout>
  )
}
