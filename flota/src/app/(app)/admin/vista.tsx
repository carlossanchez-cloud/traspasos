'use client'
import { useState } from 'react'
import { MapPin, Plus, ShieldCheck, Trash2, UserRound, Users } from 'lucide-react'
import { Boton } from '@/components/ui/boton'
import { Entrada, Selector } from '@/components/ui/campo'
import { Tarjeta, TituloTarjeta } from '@/components/ui/tarjeta'
import { Encabezado, Indicador, Vacio } from '@/components/ui/varios'
import { Modal } from '@/components/ui/modal'
import { useAccion } from '@/components/comun/usar-accion'
import { ROLES, rolLabel } from '@/lib/dominio/roles'
import { formatDate } from '@/lib/dominio/format'
import { cn } from '@/lib/cn'
import { agregarCiudadAccion, cambiarRolAccion, eliminarCiudadAccion } from './acciones'

const COLOR_ROL: Record<string, string> = {
  admin: 'bg-menta-50 text-menta-800 border-menta-200',
  gestor: 'bg-sky-50 text-sky-700 border-sky-200',
  lector: 'bg-fondo text-tinta-suave border-borde',
}

export function AdminVista({ yo, ciudades, usuarios, vehiculosPorCiudad }: { yo: string; ciudades: string[]; usuarios: any[]; vehiculosPorCiudad: Record<string, number> }) {
  const { pendiente, correr } = useAccion()
  const [nueva, setNueva] = useState('')
  const [borrar, setBorrar] = useState<string | null>(null)

  const agregar = async () => {
    const n = nueva.trim()
    if (!n) return
    const nombre = n.charAt(0).toUpperCase() + n.slice(1).toLowerCase()
    if ((await correr(() => agregarCiudadAccion(nombre), `${nombre} agregada.`)) !== null) setNueva('')
  }
  const cambiar = (u: any, rol: string) => rol !== u.rol && correr(() => cambiarRolAccion(u.id, rol as any), (email) => `${email} ahora es ${rolLabel(rol)}.`)

  return (
    <div className="max-w-5xl">
      <Encabezado titulo="Administrador" descripcion="Configuración general de la plataforma: ciudades y permisos de cada persona." />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        <Indicador etiqueta="Usuarios" valor={usuarios.length} icono={Users} />
        <Indicador etiqueta="Administradores" valor={usuarios.filter((u) => u.rol === 'admin').length} icono={ShieldCheck} tono="menta" />
        <Indicador etiqueta="Gestores" valor={usuarios.filter((u) => u.rol === 'gestor').length} icono={UserRound} tono="azul" />
        <Indicador etiqueta="Ciudades" valor={ciudades.length} icono={MapPin} tono="ambar" />
      </div>

      <div className="grid lg:grid-cols-[1fr_1.4fr] gap-4 items-start">
        <Tarjeta>
          <TituloTarjeta titulo="Ciudades" detalle="Donde puede estar un vehículo sustituto" />
          <div className="px-5 pb-5">
            <ul className="flex flex-col divide-y divide-borde mb-4">
              {ciudades.map((c) => (
                <li key={c} className="flex items-center justify-between gap-2 py-2">
                  <span className="flex items-center gap-2 text-sm font-semibold text-tinta"><MapPin className="size-3.5 text-menta-600" /> {c}</span>
                  <span className="flex items-center gap-2">
                    <span className="text-xs text-tinta-tenue">{vehiculosPorCiudad[c] ?? 0} veh.</span>
                    <button onClick={() => setBorrar(c)} aria-label={`Eliminar ${c}`} className="p-1.5 rounded-md text-tinta-tenue hover:text-red-600 hover:bg-red-50"><Trash2 className="size-3.5" /></button>
                  </span>
                </li>
              ))}
            </ul>
            <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); agregar() }}>
              <Entrada value={nueva} onChange={(e) => setNueva(e.target.value)} placeholder="Nueva ciudad" aria-label="Nueva ciudad" />
              <Boton type="submit" cargando={pendiente} disabled={!nueva.trim()}><Plus className="size-4" /> Agregar</Boton>
            </form>
          </div>
        </Tarjeta>

        <Tarjeta>
          <TituloTarjeta titulo="Usuarios y roles" detalle="Entran con su correo @rentandes.com; la primera vez quedan como Lector." />
          <div className="px-5 pb-5">
            <ul className="grid sm:grid-cols-3 gap-2 mb-4">
              {ROLES.map((r) => (
                <li key={r.key} className={cn('rounded-lg border px-3 py-2', COLOR_ROL[r.key])}>
                  <p className="text-xs font-bold">{r.label}</p>
                  <p className="text-[11px] opacity-80 mt-0.5">{r.ayuda}</p>
                </li>
              ))}
            </ul>
            {usuarios.length === 0 ? <Vacio icono={Users} titulo="Todavía nadie ha iniciado sesión" /> : (
              <ul className="flex flex-col gap-2">
                {usuarios.map((u) => (
                  <li key={u.id} className="flex items-center justify-between gap-3 p-3 border border-borde rounded-lg">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="size-9 shrink-0 rounded-full bg-petroleo-800 text-white text-sm font-bold flex items-center justify-center">
                        {(u.nombre || u.email).charAt(0).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-tinta truncate">{u.nombre || u.email}{u.id === yo && <span className="text-tinta-tenue font-normal"> (tú)</span>}</p>
                        <p className="text-[11px] text-tinta-tenue truncate">{u.email} · desde {formatDate(String(u.created_at).slice(0, 10))}</p>
                      </div>
                    </div>
                    <Selector value={u.rol} onChange={(e) => cambiar(u, e.target.value)} disabled={u.id === yo || pendiente}
                      title={u.id === yo ? 'No puedes cambiar tu propio rol' : 'Cambiar rol'} aria-label={`Rol de ${u.email}`}
                      className={cn('w-auto h-8 text-xs font-bold', COLOR_ROL[u.rol])}>
                      {ROLES.map((r) => <option key={r.key} value={r.key}>{r.label}</option>)}
                    </Selector>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Tarjeta>
      </div>

      <Modal abierto={!!borrar} onCerrar={() => setBorrar(null)} titulo={`¿Eliminar ${borrar}?`} bloquear={pendiente}
        descripcion="Solo se puede si no tiene vehículos."
        pie={<>
          <Boton variante="secundario" onClick={() => setBorrar(null)}>Cancelar</Boton>
          <Boton variante="peligro" cargando={pendiente} onClick={async () => { if ((await correr(() => eliminarCiudadAccion(borrar!), `${borrar} eliminada.`)) !== null) setBorrar(null) }}>Eliminar</Boton>
        </>}>
        <p className="text-sm text-tinta-suave">La ciudad deja de aparecer en los formularios y en el mapa.</p>
      </Modal>
    </div>
  )
}
