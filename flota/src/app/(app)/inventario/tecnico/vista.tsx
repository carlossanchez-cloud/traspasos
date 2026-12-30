'use client'
import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Boxes, ExternalLink, FileCheck2, Pencil, Plus } from 'lucide-react'
import { Boton } from '@/components/ui/boton'
import { Etiqueta } from '@/components/ui/etiqueta'
import { Entrada, Selector } from '@/components/ui/campo'
import { Modal } from '@/components/ui/modal'
import { Aviso, Dato, Encabezado, Vacio } from '@/components/ui/varios'
import { useAccion } from '@/components/comun/usar-accion'
import { Bloque, Campos, ChipMeses, Filtros, type FiltroInv } from '@/components/inventario/comun'
import { CIUDADES, DOCUMENTOS, carga, docsOk, formatCOP, formatMeses, mesesEnInventario } from '@/lib/dominio/inventario'
import { FILTRO_INICIAL, aplicarFiltros, nombreActivo } from '@/lib/dominio/inventarioVista'
import { CAMPOS_ACTIVO, CAMPOS_NUEVO_INGRESO, SECCIONES_TECNICAS, type CampoDef } from '@/lib/inventario-campos'
import { formatDate, todayISO } from '@/lib/dominio/format'
import { crearIngresoAccion, editarIngresoAccion } from '../acciones'

const ORDEN = { meses: (i: any) => mesesEnInventario(i) || 0, carga: (i: any) => carga(i, undefined), valor: (i: any) => Number(i.valor_venta_propuesto) || 0 }

export function TecnicoVista({ activos, ingresos, esAdmin }: { activos: any[]; ingresos: any[]; esAdmin: boolean }) {
  const router = useRouter()
  const [f, setF] = useState<FiltroInv>(FILTRO_INICIAL as FiltroInv)
  const [orden, setOrden] = useState<keyof typeof ORDEN>('meses')
  const [viendo, setViendo] = useState<string | null>(null)
  const [nuevo, setNuevo] = useState(false)
  const filas = useMemo(() => {
    const l = aplicarFiltros(ingresos, f)
    return f.vista === 'en' ? l.sort((a, b) => ORDEN[orden](b) - ORDEN[orden](a)) : l.sort((a, b) => (b.fecha_salida || '').localeCompare(a.fecha_salida || ''))
  }, [ingresos, f, orden])
  const actual = viendo ? ingresos.find((i) => i.id === viendo) : null

  return (
    <div className="max-w-6xl">
      <Encabezado titulo="Inventario · Técnico" descripcion="Estado, ubicación, documentos, reparaciones y precios de cada activo."
        acciones={esAdmin && <Boton onClick={() => setNuevo(true)}><Plus className="size-4" /> Ingreso a inventario</Boton>} />
      <Filtros f={f} setF={setF} ingresos={ingresos} />
      <div className="flex items-center justify-between mb-2 text-xs text-tinta-suave">
        <span>{filas.length} activo(s)</span>
        {f.vista === 'en' && (
          <label className="flex items-center gap-2">Ordenar por
            <Selector value={orden} onChange={(e) => setOrden(e.target.value as any)} className="h-8 w-auto text-xs">
              <option value="meses">Más tiempo en inventario</option><option value="carga">Mayor carga</option><option value="valor">Mayor valor</option>
            </Selector>
          </label>
        )}
      </div>
      {filas.length === 0 ? <Vacio icono={Boxes} titulo="No hay activos con estos filtros" /> : (
        <div className="flex flex-col gap-2">
          {filas.slice(0, 300).map((i) => (
            <button key={i.id} onClick={() => setViendo(i.id)}
              className="text-left bg-superficie border border-borde rounded-tarjeta shadow-tarjeta px-4 py-3 hover:border-menta-400 transition-colors grid grid-cols-[1fr_auto] sm:grid-cols-[8rem_1fr_12rem_8rem_6rem] gap-x-4 gap-y-1 items-center">
              <span className="font-mono font-bold text-petroleo-800 truncate" title={i.activo_id}>{i.activo_id}</span>
              <span className="order-first sm:order-none col-span-2 sm:col-span-1 text-sm text-tinta truncate">{nombreActivo(i.activo) || '—'}</span>
              <span className="text-xs text-tinta-suave truncate">{i.situacion}<span className="block text-tinta-tenue">{[i.ciudad, i.parqueadero].filter(Boolean).join(' · ')}</span></span>
              <span className="text-sm font-semibold text-tinta sm:text-right tabular-nums">{formatCOP(i.valor_venta_propuesto)}</span>
              <span className="flex sm:flex-col items-center sm:items-end gap-1 justify-end">
                {i.en_inventario ? <ChipMeses ing={i} /> : <Etiqueta>{i.fecha_salida ? formatDate(i.fecha_salida) : 'sin fecha'}</Etiqueta>}
                <span className="text-[10px] text-tinta-tenue flex items-center gap-1"><FileCheck2 className="size-3" />{docsOk(i)}/{DOCUMENTOS.length}</span>
              </span>
            </button>
          ))}
          {filas.length > 300 && <p className="text-xs text-tinta-tenue text-center py-2">Mostrando 300 de {filas.length}: usa la búsqueda o los filtros.</p>}
        </div>
      )}

      {actual && <FichaTecnica key={actual.id} ing={actual} historial={ingresos.filter((x) => x.activo_id === actual.activo_id)} puedeEditar={esAdmin} onCerrar={() => setViendo(null)} />}
      <Modal abierto={nuevo} onCerrar={() => setNuevo(false)} titulo="Ingreso a inventario" ancho="xl" bloquear>
        {nuevo && <NuevoIngreso activos={activos} ingresos={ingresos} onCreado={(id) => { setNuevo(false); router.refresh(); setViendo(id) }} onCancelar={() => setNuevo(false)} />}
      </Modal>
    </div>
  )
}

const mostrar = (v: any, tipo: string, k: string) => {
  if (v == null || v === '') return '—'
  if (tipo === 'date') return formatDate(v)
  if (tipo === 'money') return formatCOP(v)
  if (k === 'calificacion' || k === 'nivel_combustible') return `${Math.round(v * 100)} %`
  if (k === 'link_carpeta' || k === 'pag_web') return <a href={v} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-menta-700 underline">Abrir <ExternalLink className="size-3" /></a>
  if (tipo === 'docsel') return <Etiqueta tono={v === 'OK' ? 'exito' : 'peligro'}>{v}</Etiqueta>
  return String(v)
}
const conPrefijo = (c: CampoDef[]): CampoDef[] => c.map(([k, ...r]) => [`a_${k}`, ...r] as CampoDef)

function FichaTecnica({ ing, historial, puedeEditar, onCerrar }: { ing: any; historial: any[]; puedeEditar: boolean; onCerrar: () => void }) {
  const { pendiente, correr } = useAccion()
  const [v, setV] = useState<Record<string, any> | null>(null)
  const set = (k: string, val: string) => setV((x) => ({ ...x, [k]: val }))
  const empezar = () => setV({ ...ing, ...Object.fromEntries(CAMPOS_ACTIVO.map(([k]) => [`a_${k}`, ing.activo?.[k] ?? ''])) })
  const guardar = async () => { if (v && (await correr(() => editarIngresoAccion(ing.id, v), 'Cambios guardados.')) !== null) setV(null) }

  return (
    <Modal abierto onCerrar={onCerrar} bloquear={!!v} ancho="xl" titulo={`${ing.activo_id} — ${nombreActivo(ing.activo) || 'sin datos'}`}
      pie={v ? <>
        <Boton variante="secundario" onClick={() => setV(null)} disabled={pendiente}>Cancelar</Boton>
        <Boton onClick={guardar} cargando={pendiente}>Guardar</Boton>
      </> : undefined}>
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <Etiqueta tono={ing.en_inventario ? 'exito' : 'neutro'}>{ing.en_inventario ? 'En inventario' : 'Salió del inventario'}</Etiqueta>
        <Etiqueta>{ing.situacion}</Etiqueta>
        {ing.en_inventario && <ChipMeses ing={ing} />}
        {puedeEditar && !v && <Boton tamano="sm" variante="secundario" className="ml-auto" onClick={empezar}><Pencil className="size-3.5" /> Editar</Boton>}
      </div>
      {v ? (
        <div>
          <Bloque titulo="Activo"><Campos campos={conPrefijo(CAMPOS_ACTIVO)} valores={v} set={set} /></Bloque>
          {SECCIONES_TECNICAS.map(([t, c]) => <Bloque key={t} titulo={t}><Campos campos={c} valores={v} set={set} listas={{ ciudad: CIUDADES }} /></Bloque>)}
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-x-8">
          <Bloque titulo="Activo">{CAMPOS_ACTIVO.map(([k, l]) => <Dato key={k} etiqueta={l}>{ing.activo?.[k] ?? '—'}</Dato>)}</Bloque>
          {SECCIONES_TECNICAS.map(([t, c]) => (
            <Bloque key={t} titulo={t}>
              {c.map(([k, l, tipo]) => <Dato key={k} etiqueta={l}>{mostrar(ing[k], tipo, k)}</Dato>)}
              {t === 'Precios' && <Dato etiqueta="Recolocación full (venta + costo recolocar)">{formatCOP((Number(ing.valor_venta_propuesto) || 0) + (Number(ing.costo_recolocar) || 0))}</Dato>}
              {t === 'Estado y ubicación' && <Dato etiqueta="Meses en inventario">{formatMeses(mesesEnInventario(ing))}</Dato>}
            </Bloque>
          ))}
          <Bloque titulo={`Historial en inventario (${historial.length})`}>
            {[...historial].sort((a, b) => (b.fecha_ingreso || '').localeCompare(a.fecha_ingreso || '')).map((h) => (
              <Dato key={h.id} etiqueta={`${formatDate(h.fecha_ingreso)} → ${h.fecha_salida ? formatDate(h.fecha_salida) : 'hoy'}`}>{h.situacion}{h.id === ing.id ? ' (este)' : ''}</Dato>
            ))}
          </Bloque>
        </div>
      )}
    </Modal>
  )
}

// Ingreso de un activo nuevo o de uno que ya estuvo (y salió). No deja abrir un segundo ingreso de uno que sigue adentro.
function NuevoIngreso({ activos, ingresos, onCreado, onCancelar }: { activos: any[]; ingresos: any[]; onCreado: (id: string) => void; onCancelar: () => void }) {
  const { pendiente, correr } = useAccion()
  const [v, setV] = useState<Record<string, any>>({ fecha_ingreso: todayISO(), situacion: 'En Avalúo', categoria: 'Automoviles' })
  const set = (k: string, val: string) => setV((x) => ({ ...x, [k]: val }))
  const id = String(v.id || '').trim().toUpperCase()
  const existente = activos.find((a) => a.id === id)
  const abierto = ingresos.find((i) => i.activo_id === id && i.en_inventario)
  const elegirId = (val: string) => {
    const a = activos.find((x) => x.id === val.trim().toUpperCase())
    setV((x) => ({ ...x, id: val, ...(a ? Object.fromEntries(CAMPOS_ACTIVO.map(([k]) => [k, a[k] ?? ''])) : {}) }))
  }
  const guardar = async () => {
    const r = await correr(() => crearIngresoAccion(v), `${id} ingresó al inventario.`)
    if (r) onCreado(r)
  }
  return (
    <div>
      <label className="flex flex-col gap-1.5 text-xs font-semibold text-tinta-suave">Placa o ID del activo
        <Entrada value={v.id || ''} onChange={(e) => elegirId(e.target.value)} list="lista-activos" className="font-mono uppercase" autoFocus />
        <datalist id="lista-activos">{activos.slice(0, 2000).map((a) => <option key={a.id} value={a.id} />)}</datalist>
      </label>
      {id && (
        <Aviso tono={abierto ? 'peligro' : existente ? 'exito' : 'info'} className="mt-2">
          {abierto ? `${id} ya está en inventario desde el ${formatDate(abierto.fecha_ingreso)}.` : existente ? `${id} ya estuvo en inventario: se abre un ingreso nuevo con sus datos.` : 'Activo nuevo: completa sus datos.'}
        </Aviso>
      )}
      <Bloque titulo="Activo"><Campos campos={CAMPOS_ACTIVO} valores={v} set={set} /></Bloque>
      <Bloque titulo="Ingreso"><Campos campos={CAMPOS_NUEVO_INGRESO} valores={v} set={set} listas={{ ciudad: CIUDADES }} /></Bloque>
      <p className="text-xs text-tinta-tenue mt-3">Documentos, reparaciones y precios se completan después en la ficha (Editar).</p>
      <div className="flex justify-end gap-2 mt-5 pt-4 border-t border-borde">
        <Boton variante="secundario" onClick={onCancelar} disabled={pendiente}>Cancelar</Boton>
        <Boton onClick={guardar} cargando={pendiente} disabled={!!abierto || !id}>Guardar ingreso</Boton>
      </div>
    </div>
  )
}
