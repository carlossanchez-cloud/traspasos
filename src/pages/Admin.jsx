import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../lib/AuthProvider'
import { Plus } from '@phosphor-icons/react'
import { Encabezado } from '../components/ui'
import { ROLES, rolLabel } from '../lib/roles'
import { useToast } from '../lib/useToast'
import Toast from '../components/Toast'
import Spinner from '../components/Spinner'
import CompletarProcesos from '../components/CompletarProcesos'

export default function Admin() {
  const { profile } = useAuth()
  const { toast, notify, clear } = useToast()
  const [ciudades, setCiudades] = useState([])
  const [nueva, setNueva] = useState('')
  const [usuarios, setUsuarios] = useState([])
  const [loading, setLoading] = useState(true)

  const load = async () => {
    setLoading(true)
    const [{ data: c }, { data: u }] = await Promise.all([
      supabase.from('ciudades').select('nombre').order('nombre'),
      supabase.from('profiles').select('*').order('email'),
    ])
    setCiudades((c || []).map((r) => r.nombre))
    setUsuarios(u || [])
    setLoading(false)
  }
  useEffect(() => { load() }, [])

  const agregar = async () => {
    const nombre = nueva.trim()
    if (!nombre) return
    const cased = nombre.charAt(0).toUpperCase() + nombre.slice(1).toLowerCase()
    const { error } = await supabase.from('ciudades').insert({ nombre: cased })
    if (error) { notify('Error: ' + error.message, 'error'); return }
    setNueva(''); load()
  }

  const cambiarRol = async (u, nuevoRol) => {
    if (u.id === profile.id) { notify('No puedes cambiar tu propio rol (evita quedarte sin acceso admin).', 'error'); return }
    if (nuevoRol === u.role) return
    // Via RPC (security definer), no un update directo del cliente sobre profiles.role:
    // set_user_role() re-verifica en el servidor que quien llama es admin y que no se
    // esta auto-cambiando el rol, en vez de confiar solo en el boton deshabilitado del UI.
    const { error } = await supabase.rpc('set_user_role', { target_id: u.id, target_role: nuevoRol })
    if (error) { notify('Error: ' + error.message, 'error'); return }
    notify(`${u.email} ahora es ${rolLabel(nuevoRol)}.`, 'success')
    load()
  }

  return (
    <div className="max-w-3xl mx-auto">
      <Encabezado icono="admin" titulo="Administrador" descripcion="Configuración general de la plataforma." />

      <section className="panel p-6 mb-5">
        <h2 className="text-[15px] font-bold text-petroleo-800 mb-3">Ciudades</h2>
        <div className="flex flex-wrap gap-2 mb-4">
          {ciudades.map((c) => <span key={c} className="text-[13px] font-semibold bg-petroleo-50 text-petroleo-800 border border-petroleo-100 px-3 py-1 rounded-full">{c}</span>)}
        </div>
        <div className="flex gap-2">
          <input value={nueva} onChange={(e) => setNueva(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && agregar()}
            placeholder="Nombre de la nueva ciudad" aria-label="Nombre de la nueva ciudad" className="campo flex-1" />
          <button onClick={agregar} className="btn-primario">
            <Plus weight="bold" className="w-4 h-4" aria-hidden="true" /> Agregar
          </button>
        </div>
      </section>

      <section className="panel p-6">
        <h2 className="text-[15px] font-bold text-petroleo-800 mb-1">Usuarios y roles</h2>
        <p className="text-[13px] text-slate-600 mb-3">Solo entra quien tenga correo @rentandes.com. Aparecen aquí en cuanto inician sesión por primera vez, como <strong className="text-petroleo-800">Lector</strong>.</p>
        <ul className="text-[13px] text-slate-600 mb-4 flex flex-col gap-1">
          {ROLES.map((r) => <li key={r.key}><strong className="text-slate-800">{r.label}:</strong> {r.ayuda}</li>)}
        </ul>
        {loading ? (
          <Spinner label="Cargando usuarios..." className="py-6" />
        ) : usuarios.length === 0 ? (
          <p className="text-sm text-slate-500">Todavía nadie más ha iniciado sesión.</p>
        ) : (
          <div className="flex flex-col divide-y divide-slate-100 rounded-xl border border-slate-200">
            {usuarios.map((u) => (
              <div key={u.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="grid place-items-center shrink-0 w-9 h-9 rounded-full bg-petroleo-50 text-petroleo-700 text-xs font-bold uppercase" aria-hidden="true">{(u.full_name || u.email).slice(0, 2)}</span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-800 truncate">{u.email}{u.id === profile.id && <span className="text-slate-500 font-normal"> (tú)</span>}</p>
                    <p className="text-xs text-slate-500">{u.full_name || 'sin nombre'}</p>
                  </div>
                </div>
                <select value={u.role} onChange={(e) => cambiarRol(u, e.target.value)} disabled={u.id === profile.id}
                  title={u.id === profile.id ? 'No puedes cambiar tu propio rol' : 'Cambiar rol'}
                  className={`campo h-9 w-auto text-[13px] font-semibold disabled:opacity-60 ${u.role === 'admin' ? 'text-emerald-800' : u.role === 'gestor' ? 'text-sky-800' : 'text-slate-700'}`}>
                  {ROLES.map((r) => <option key={r.key} value={r.key}>{r.label}</option>)}
                </select>
              </div>
            ))}
          </div>
        )}
      </section>

      <CompletarProcesos notify={notify} />

      <Toast {...toast} onClose={clear} />
    </div>
  )
}
