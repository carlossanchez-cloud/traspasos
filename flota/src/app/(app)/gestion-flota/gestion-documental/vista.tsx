'use client'
import { useState } from 'react'
import { AlertTriangle, CalendarClock, FileCheck2, FileText, FileUp, Search, ShieldCheck, Trash2 } from 'lucide-react'
import { Boton } from '@/components/ui/boton'
import { Area, Campo, Entrada, Selector } from '@/components/ui/campo'
import { Etiqueta, type Tono } from '@/components/ui/etiqueta'
import { Modal } from '@/components/ui/modal'
import { Tarjeta } from '@/components/ui/tarjeta'
import { Encabezado, Indicador, Pildoras, Vacio } from '@/components/ui/varios'
import { useAccion } from '@/components/comun/usar-accion'
import { vigencia, type Vigencia } from '@/lib/dominio/gestionFlota'
import { formatDate } from '@/lib/dominio/format'
import { urlArchivo } from '@/lib/urls'
import { eliminarDocumentoAccion, subirDocumentoAccion } from '../acciones'

const TIPOS = ['SOAT', 'Revisión técnico-mecánica', 'Póliza', 'Tarjeta de propiedad', 'Impuesto', 'Factura', 'Contrato', 'Otro']
const TONO: Record<Vigencia, Tono> = { vencido: 'peligro', 'por vencer': 'aviso', vigente: 'exito', 'sin fecha': 'neutro' }
const normal = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const peor = (vs: Vigencia[]): Vigencia => (vs.includes('vencido') ? 'vencido' : vs.includes('por vencer') ? 'por vencer' : vs.includes('sin fecha') ? 'sin fecha' : 'vigente')

export function DocumentalVista({ vehiculos, documentos }: { vehiculos: any[]; documentos: any[] }) {
  const { pendiente, correr } = useAccion()
  const [q, setQ] = useState('')
  const [filtro, setFiltro] = useState<'todos' | 'atencion'>('todos')
  const [subir, setSubir] = useState<string | null>(null)
  const [borrar, setBorrar] = useState<any>(null)
  const docsDe = (p: string) => documentos.filter((d) => d.placa === p)
  const filas = vehiculos.map((v) => {
    const vs = [vigencia(v.soat), vigencia(v.rtm)]
    return { ...v, estado: peor(vs), soporteSoat: docsDe(v.placa).some((d) => d.tipo === 'SOAT'), soporteRtm: docsDe(v.placa).some((d) => d.tipo === 'Revisión técnico-mecánica') }
  })
  const vencidos = filas.filter((f) => f.estado === 'vencido').length
  const porVencer = filas.filter((f) => f.estado === 'por vencer').length
  const sinSoporte = filas.filter((f) => !f.soporteSoat || !f.soporteRtm).length
  const qq = normal(q.trim())
  const vistas = filas.filter((f) => (filtro === 'todos' || f.estado !== 'vigente' || !f.soporteSoat || !f.soporteRtm) && (!qq || normal(`${f.placa} ${f.modelo} ${f.ciudad}`).includes(qq)))
    .sort((a, b) => ['vencido', 'por vencer', 'sin fecha', 'vigente'].indexOf(a.estado) - ['vencido', 'por vencer', 'sin fecha', 'vigente'].indexOf(b.estado) || a.placa.localeCompare(b.placa))

  return (
    <div className="max-w-6xl">
      <Encabezado titulo="Gestión documental" descripcion="SOAT, tecnomecánica, pólizas y demás documentos de cada vehículo en un solo lugar. Se avisa 30 días antes de vencer." />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        <Indicador etiqueta="Vencidos" valor={vencidos} icono={AlertTriangle} tono="rojo" detalle="SOAT o RTM" />
        <Indicador etiqueta="Por vencer" valor={porVencer} icono={CalendarClock} tono="ambar" detalle="próximos 30 días" />
        <Indicador etiqueta="Sin soporte" valor={sinSoporte} icono={FileUp} tono="azul" detalle="falta subir SOAT o RTM" />
        <Indicador etiqueta="Documentos" valor={documentos.length} icono={FileCheck2} tono="menta" />
      </div>
      <div className="flex flex-col sm:flex-row gap-2 mb-4">
        <div className="relative flex-1">
          <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-tinta-tenue" />
          <Entrada value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar placa, modelo o ciudad…" className="pl-9" aria-label="Buscar" />
        </div>
        <Pildoras valor={filtro} onCambio={setFiltro} opciones={[{ valor: 'todos', etiqueta: 'Todos' }, { valor: 'atencion', etiqueta: 'Necesitan atención' }]} />
      </div>
      {vistas.length === 0 ? <Vacio icono={ShieldCheck} titulo="Todo al día" /> : (
        <div className="grid md:grid-cols-2 gap-3">
          {vistas.map((v) => (
            <Tarjeta key={v.placa} className="p-4 flex flex-col">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-mono font-extrabold text-petroleo-800">{v.placa}</p>
                  <p className="text-xs text-tinta-suave truncate">{v.modelo} · {v.ciudad}</p>
                </div>
                <Boton tamano="sm" variante="secundario" onClick={() => setSubir(v.placa)}><FileUp className="size-3.5" /> Subir</Boton>
              </div>
              <div className="grid grid-cols-2 gap-2 mt-3">
                {[['SOAT', v.soat, v.soporteSoat], ['Tecnomecánica', v.rtm, v.soporteRtm]].map(([l, f, sop]) => {
                  const vg = vigencia(f as string)
                  return (
                    <div key={l as string} className="rounded-lg border border-borde px-3 py-2">
                      <p className="text-[11px] font-bold uppercase tracking-wide text-tinta-tenue">{l as string}</p>
                      <p className="text-sm font-semibold text-tinta">{f ? formatDate(f) : 'Sin fecha'}</p>
                      <div className="flex flex-wrap gap-1 mt-1"><Etiqueta tono={TONO[vg]}>{vg}</Etiqueta>{!sop && <Etiqueta tono="info">sin soporte</Etiqueta>}</div>
                    </div>
                  )
                })}
              </div>
              <ul className="mt-3 flex flex-col divide-y divide-borde">
                {docsDe(v.placa).map((d) => (
                  <li key={d.id} className="flex items-center gap-2 py-2 text-sm">
                    <FileText className="size-4 text-petroleo-600 shrink-0" />
                    <a href={urlArchivo(d.archivo)} target="_blank" rel="noreferrer" className="flex-1 min-w-0 truncate hover:underline" title={d.nombre}>
                      <span className="font-semibold">{d.tipo}</span> <span className="text-tinta-suave">· {d.nombre}</span>
                    </a>
                    {d.vence && <Etiqueta tono={TONO[vigencia(d.vence)]}>{formatDate(d.vence)}</Etiqueta>}
                    <button aria-label={`Eliminar ${d.nombre}`} onClick={() => setBorrar(d)} className="p-1 text-tinta-tenue hover:text-red-600"><Trash2 className="size-3.5" /></button>
                  </li>
                ))}
                {!docsDe(v.placa).length && <li className="py-2 text-xs text-tinta-tenue">Sin documentos subidos.</li>}
              </ul>
            </Tarjeta>
          ))}
        </div>
      )}
      <Modal abierto={!!subir} onCerrar={() => setSubir(null)} bloquear={pendiente} titulo={`Subir documento — ${subir}`} descripcion="Al subir SOAT o tecnomecánica con su vencimiento, la fecha se actualiza en la flota.">
        <form className="flex flex-col gap-3" onSubmit={async (e) => {
          e.preventDefault()
          const fd = new FormData(e.currentTarget); fd.set('placa', subir!)
          if ((await correr(() => subirDocumentoAccion(fd), 'Documento guardado.')) !== null) setSubir(null)
        }}>
          <Campo etiqueta="Tipo" obligatorio htmlFor="d-tipo"><Selector id="d-tipo" name="tipo" required defaultValue="SOAT">{TIPOS.map((t) => <option key={t}>{t}</option>)}</Selector></Campo>
          <Campo etiqueta="Archivo (PDF o foto, hasta 15 MB)" obligatorio htmlFor="d-arch"><Entrada id="d-arch" name="archivo" type="file" accept="application/pdf,image/*" required className="pt-2" /></Campo>
          <div className="grid grid-cols-2 gap-3">
            <Campo etiqueta="Nombre" htmlFor="d-nombre"><Entrada id="d-nombre" name="nombre" placeholder="Se toma del archivo" /></Campo>
            <Campo etiqueta="Vence" htmlFor="d-vence"><Entrada id="d-vence" name="vence" type="date" /></Campo>
          </div>
          <Campo etiqueta="Notas" htmlFor="d-notas"><Area id="d-notas" name="notas" rows={2} /></Campo>
          <div className="flex justify-end gap-2 pt-2"><Boton type="button" variante="secundario" onClick={() => setSubir(null)}>Cancelar</Boton><Boton type="submit" cargando={pendiente}>Guardar</Boton></div>
        </form>
      </Modal>
      <Modal abierto={!!borrar} onCerrar={() => setBorrar(null)} titulo="¿Eliminar documento?" descripcion={borrar ? `${borrar.tipo} · ${borrar.nombre}` : undefined}
        pie={<><Boton variante="secundario" onClick={() => setBorrar(null)}>Cancelar</Boton><Boton variante="peligro" cargando={pendiente} onClick={async () => { if ((await correr(() => eliminarDocumentoAccion(borrar.id), 'Documento eliminado.')) !== null) setBorrar(null) }}>Eliminar</Boton></>}>
        <p className="text-sm text-tinta-suave">Deja de verse en la lista. La fecha de vencimiento del vehículo no cambia.</p>
      </Modal>
    </div>
  )
}
