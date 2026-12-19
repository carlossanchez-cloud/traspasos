'use client'
import { useState } from 'react'
import Link from 'next/link'
import { Download, Gauge, Receipt, Route, Search, Settings2, Wallet } from 'lucide-react'
import { Boton } from '@/components/ui/boton'
import { Campo, Entrada } from '@/components/ui/campo'
import { Etiqueta } from '@/components/ui/etiqueta'
import { Modal } from '@/components/ui/modal'
import { Tarjeta } from '@/components/ui/tarjeta'
import { Encabezado, Indicador, Pildoras, Vacio } from '@/components/ui/varios'
import { useAccion } from '@/components/comun/usar-accion'
import { kmAdicional, type ParamKm } from '@/lib/dominio/gestionFlota'
import { numRecobro } from '@/lib/dominio/recobros'
import { formatCOP } from '@/lib/dominio/inventario'
import { formatDate, formatKM, todayISO } from '@/lib/dominio/format'
import { guardarParametroAccion } from '../acciones'
import { crearRecobroAccion } from '../../recobros/acciones'

const n = new Intl.NumberFormat('es-CO')
const normal = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export function KmVista({ prestamos, kmActual, param, recobros }: { prestamos: any[]; kmActual: Record<string, number>; param: ParamKm; recobros: Record<string, any> }) {
  const { pendiente, correr } = useAccion()
  const [filtro, setFiltro] = useState<'cobrar' | 'todos'>('cobrar')
  const [buscar, setBuscar] = useState('')
  const [editando, setEditando] = useState(false)
  const filas = prestamos.map((h) => ({ h, c: kmAdicional(h, param, kmActual[h.placa]) }))
  const q = normal(buscar.trim())
  const vistas = filas.filter(({ h, c }) => (filtro === 'todos' || (c.exceso ?? 0) > 0) && (!q || normal(`${h.placa} ${h.cliente ?? ''} ${h.admin_flota ?? ''}`).includes(q)))
  const cerrados = filas.filter(({ c }) => !c.abierto && (c.exceso ?? 0) > 0)
  const porCobrar = cerrados.filter(({ h }) => !recobros[h.id])

  const crear = (h: any, c: ReturnType<typeof kmAdicional>) => correr(() => crearRecobroAccion({
    cliente: h.cliente || 'Sin cliente', placa: h.placa, tipo: 'Kilometraje adicional', estado: 'Borrador', fecha: todayISO(), responsable: h.admin_flota,
    items: [{ concepto: `Km adicionales ${h.placa}: ${n.format(c.recorrido!)} km recorridos en ${c.dias} día(s), ${n.format(c.permitidos)} permitidos`, cantidad: c.exceso, valor_unitario: param.valor_km }],
    observaciones: `Préstamo del ${formatDate(h.fecha_inicio)} al ${formatDate(h.fecha_devolucion_real)}. Km ${n.format(h.km_inicio)} → ${n.format(h.km_fin)}.`,
    origen: { tipo: 'km_adicional', id: h.id, texto: `Préstamo ${h.placa} del ${formatDate(h.fecha_inicio)}` },
  }), (r: any) => `Recobro ${numRecobro(r)} creado en borrador.`)

  const exportar = () => {
    const cab = ['Placa', 'Cliente', 'Admin flota', 'Inicio', 'Devolución', 'Días', 'Km recorridos', 'Km permitidos', 'Km adicionales', 'Valor']
    const filasCsv = vistas.map(({ h, c }) => [h.placa, h.cliente, h.admin_flota, h.fecha_inicio, h.fecha_devolucion_real ?? 'En curso', c.dias, c.recorrido ?? '', c.permitidos, c.exceso ?? '', c.valor ?? ''].map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(';'))
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob(['\ufeff' + [cab.join(';'), ...filasCsv].join('\n')], { type: 'text/csv;charset=utf-8;' }))
    a.download = `Km_adicional_${todayISO()}.csv`
    a.click()
  }

  return (
    <div className="max-w-6xl">
      <Encabezado titulo="Cobro por kilometraje adicional" descripcion={`Cada préstamo permite ${n.format(param.km_dia)} km por día; lo que pase se cobra a ${formatCOP(param.valor_km)} por km.`}
        acciones={<>
          <Boton variante="secundario" onClick={() => setEditando(true)}><Settings2 className="size-4" /> Tarifas</Boton>
          <Boton variante="secundario" onClick={exportar} disabled={!vistas.length}><Download className="size-4" /> CSV</Boton>
        </>} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        <Indicador etiqueta="Préstamos con exceso" valor={cerrados.length} icono={Route} tono="ambar" detalle="cerrados" />
        <Indicador etiqueta="Km adicionales" valor={n.format(cerrados.reduce((s, { c }) => s + (c.exceso ?? 0), 0))} icono={Gauge} />
        <Indicador etiqueta="Por cobrar" valor={formatCOP(porCobrar.reduce((s, { c }) => s + (c.valor ?? 0), 0))} icono={Wallet} tono="rojo" detalle={`${porCobrar.length} sin recobro`} />
        <Indicador etiqueta="Con recobro" valor={cerrados.length - porCobrar.length} icono={Receipt} tono="menta" />
      </div>
      <div className="flex flex-col sm:flex-row gap-2 mb-4">
        <div className="relative flex-1">
          <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-tinta-tenue" />
          <Entrada value={buscar} onChange={(e) => setBuscar(e.target.value)} placeholder="Buscar placa, cliente o administrador…" className="pl-9" aria-label="Buscar" />
        </div>
        <Pildoras valor={filtro} onCambio={setFiltro} opciones={[{ valor: 'cobrar', etiqueta: 'Con km adicionales' }, { valor: 'todos', etiqueta: `Todos los préstamos (${prestamos.length})` }]} />
      </div>
      {vistas.length === 0 ? <Vacio icono={Gauge} titulo="No hay préstamos con kilometraje adicional">Se calcula solo con el km de entrega y devolución de cada préstamo.</Vacio> : (
        <Tarjeta className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-fondo border-b border-borde text-left text-[11px] font-bold uppercase tracking-wide text-tinta-tenue">
              <tr><th className="px-4 py-3">Placa</th><th className="px-4 py-3">Cliente</th><th className="px-4 py-3">Periodo</th><th className="px-4 py-3 text-right">Días</th><th className="px-4 py-3 text-right">Recorridos</th><th className="px-4 py-3 text-right">Permitidos</th><th className="px-4 py-3 text-right">Adicionales</th><th className="px-4 py-3 text-right">Valor</th><th className="px-4 py-3">Recobro</th></tr>
            </thead>
            <tbody>
              {vistas.map(({ h, c }) => {
                const r = recobros[h.id]
                return (
                  <tr key={h.id} className="border-b border-borde last:border-0">
                    <td className="px-4 py-3 font-mono font-bold text-petroleo-800">{h.placa}</td>
                    <td className="px-4 py-3 max-w-48 truncate" title={h.cliente}>{h.cliente || '—'}<span className="block text-[11px] text-tinta-tenue">{h.admin_flota}</span></td>
                    <td className="px-4 py-3 whitespace-nowrap text-xs">{formatDate(h.fecha_inicio)} → {c.abierto ? <Etiqueta tono="info">en curso</Etiqueta> : formatDate(h.fecha_devolucion_real)}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{c.dias}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{c.recorrido == null ? '—' : formatKM(c.recorrido)}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-tinta-suave">{formatKM(c.permitidos)}</td>
                    <td className="px-4 py-3 text-right tabular-nums font-bold">{c.exceso ? <span className="text-amber-700">{formatKM(c.exceso)}</span> : '—'}</td>
                    <td className="px-4 py-3 text-right tabular-nums font-bold">{c.valor ? formatCOP(c.valor) : '—'}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {r ? <Link href={`/recobros?ver=${r.id}`} className="text-xs font-bold text-menta-700 hover:underline">{numRecobro(r)} · {r.estado}</Link>
                        : c.abierto ? <span className="text-[11px] text-tinta-tenue">al devolverlo</span>
                        : c.exceso ? <Boton tamano="sm" variante="secundario" cargando={pendiente} onClick={() => crear(h, c)}><Receipt className="size-3.5" /> Crear recobro</Boton> : null}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </Tarjeta>
      )}
      <Modal abierto={editando} onCerrar={() => setEditando(false)} titulo="Tarifas del kilometraje adicional" descripcion="Aplican a todos los cálculos de esta pantalla.">
        <form className="flex flex-col gap-3" onSubmit={async (e) => {
          e.preventDefault()
          const f = new FormData(e.currentTarget)
          if ((await correr(() => guardarParametroAccion('km_adicional', { km_dia: f.get('km_dia'), valor_km: f.get('valor_km') }), 'Tarifas guardadas.')) !== null) setEditando(false)
        }}>
          <Campo etiqueta="Km permitidos por día" htmlFor="p-km"><Entrada id="p-km" name="km_dia" type="number" min={0} defaultValue={param.km_dia} required /></Campo>
          <Campo etiqueta="Valor por km adicional (COP)" htmlFor="p-valor"><Entrada id="p-valor" name="valor_km" type="number" min={0} defaultValue={param.valor_km} required /></Campo>
          <div className="flex justify-end gap-2 pt-2"><Boton type="button" variante="secundario" onClick={() => setEditando(false)}>Cancelar</Boton><Boton type="submit" cargando={pendiente}>Guardar</Boton></div>
        </form>
      </Modal>
    </div>
  )
}
