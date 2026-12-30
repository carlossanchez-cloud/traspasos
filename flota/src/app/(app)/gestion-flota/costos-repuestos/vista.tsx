'use client'
import { useMemo, useState } from 'react'
import { BadgeDollarSign, ChevronDown, Package, Plus, Search, Store, Trophy } from 'lucide-react'
import { Boton } from '@/components/ui/boton'
import { Campo, Entrada } from '@/components/ui/campo'
import { Modal } from '@/components/ui/modal'
import { Tarjeta } from '@/components/ui/tarjeta'
import { Encabezado, Indicador, Vacio } from '@/components/ui/varios'
import { useAccion } from '@/components/comun/usar-accion'
import { guiaPrecios } from '@/lib/dominio/gestionFlota'
import { formatCOP } from '@/lib/dominio/inventario'
import { formatDate, todayISO } from '@/lib/dominio/format'
import { cn } from '@/lib/cn'
import { registrarRepuestoAccion } from '../acciones'

export function RepuestosVista({ repuestos, vehiculos }: { repuestos: any[]; vehiculos: { placa: string; modelo: string }[] }) {
  const [q, setQ] = useState('')
  const [abierto, setAbierto] = useState<string | null>(null)
  const [nuevo, setNuevo] = useState(false)
  const grupos = useMemo(() => guiaPrecios(repuestos, q), [repuestos, q])
  const anio = todayISO().slice(0, 4)
  const gastoAnio = repuestos.filter((r) => r.fecha.startsWith(anio)).reduce((s, r) => s + r.cantidad * r.valor_unitario, 0)
  const proveedores = new Set(repuestos.map((r) => r.proveedor).filter(Boolean)).size

  return (
    <div className="max-w-6xl">
      <Encabezado titulo="Costos de repuestos" descripcion="Guía de precios: busca un repuesto y mira cuánto se ha pagado, cuándo y dónde."
        acciones={<Boton onClick={() => setNuevo(true)}><Plus className="size-4" /> Registrar compra</Boton>} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        <Indicador etiqueta="Compras registradas" valor={repuestos.length} icono={Package} />
        <Indicador etiqueta="Repuestos distintos" valor={guiaPrecios(repuestos).length} icono={BadgeDollarSign} tono="azul" />
        <Indicador etiqueta={`Gasto ${anio}`} valor={formatCOP(gastoAnio)} icono={BadgeDollarSign} tono="menta" />
        <Indicador etiqueta="Proveedores" valor={proveedores} icono={Store} tono="ambar" />
      </div>
      <div className="relative mb-4">
        <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-tinta-tenue" />
        <Entrada value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ej.: pastillas amarok, filtro aceite T8, llanta 265…" className="pl-9 h-12 text-base" aria-label="Buscar repuesto" autoFocus />
      </div>
      {grupos.length === 0 ? (
        <Vacio icono={Package} titulo={repuestos.length ? 'Ningún repuesto coincide con la búsqueda' : 'Todavía no hay repuestos registrados'}>
          Los repuestos llegan solos al registrar un mantenimiento, o regístralos aquí con "Registrar compra".
        </Vacio>
      ) : (
        <div className="flex flex-col gap-2">
          {grupos.map((g) => {
            const k = `${g.repuesto}|${g.referencia}`
            const on = abierto === k
            const pos = (v: number) => (g.maximo === g.minimo ? 50 : ((v - g.minimo) / (g.maximo - g.minimo)) * 100)
            return (
              <Tarjeta key={k} className="overflow-hidden">
                <button onClick={() => setAbierto(on ? null : k)} className="w-full text-left px-4 py-3 grid grid-cols-[1fr_auto] md:grid-cols-[1.4fr_1.6fr_9rem_1.5rem] gap-x-4 gap-y-2 items-center hover:bg-fondo/60">
                  <span className="min-w-0">
                    <span className="block font-bold text-tinta truncate">{g.repuesto}</span>
                    <span className="block text-xs text-tinta-suave truncate">{g.referencia || 'Sin referencia de vehículo'} · {g.compras} compra(s)</span>
                  </span>
                  <span className="hidden md:block">
                    <span className="flex justify-between text-[11px] text-tinta-tenue"><span>{formatCOP(g.minimo)}</span><span>{formatCOP(g.maximo)}</span></span>
                    <span className="relative block h-2 rounded-full bg-gradient-to-r from-menta-200 via-amber-200 to-red-200 mt-1">
                      <span className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 size-3 rounded-full bg-petroleo-800 ring-2 ring-white" style={{ left: `${pos(g.promedio)}%` }} title={`Promedio ${formatCOP(g.promedio)}`} />
                    </span>
                  </span>
                  <span className="text-right">
                    <span className="block text-[11px] text-tinta-tenue">Promedio</span>
                    <span className="block font-extrabold text-petroleo-800 tabular-nums">{formatCOP(g.promedio)}</span>
                  </span>
                  <ChevronDown className={cn('size-4 text-tinta-tenue transition-transform hidden md:block', on && 'rotate-180')} />
                </button>
                {on && (
                  <div className="border-t border-borde bg-fondo/50 px-4 py-3">
                    <p className="flex items-center gap-1.5 text-xs text-menta-800 mb-2"><Trophy className="size-3.5" /> Más barato: <strong>{formatCOP(g.minimo)}</strong> en {g.mejor.proveedor || 'proveedor sin nombre'}{g.mejor.ciudad ? ` (${g.mejor.ciudad})` : ''} el {formatDate(g.mejor.fecha)}</p>
                    <table className="w-full text-xs">
                      <thead className="text-left text-tinta-tenue"><tr><th className="py-1.5">Fecha</th><th>Placa</th><th>Marca</th><th className="hidden sm:table-cell">Proveedor</th><th className="text-right">Cant.</th><th className="text-right">Valor c/u</th></tr></thead>
                      <tbody>
                        {g.filas.map((r: any) => (
                          <tr key={r.id} className="border-t border-borde">
                            <td className="py-1.5">{formatDate(r.fecha)}</td><td className="font-mono">{r.placa || '—'}</td><td>{r.marca || '—'}</td>
                            <td className="hidden sm:table-cell">{r.proveedor || '—'}{r.ciudad ? ` · ${r.ciudad}` : ''}</td>
                            <td className="text-right tabular-nums">{r.cantidad}</td>
                            <td className={cn('text-right tabular-nums font-semibold', r.valor_unitario === g.minimo && 'text-menta-700')}>{formatCOP(r.valor_unitario)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </Tarjeta>
            )
          })}
        </div>
      )}
      <Modal abierto={nuevo} onCerrar={() => setNuevo(false)} bloquear titulo="Registrar compra de repuesto" ancho="lg">
        {nuevo && <FormRepuesto vehiculos={vehiculos} onListo={() => setNuevo(false)} />}
      </Modal>
    </div>
  )
}

function FormRepuesto({ vehiculos, onListo }: { vehiculos: { placa: string; modelo: string }[]; onListo: () => void }) {
  const { pendiente, correr } = useAccion()
  return (
    <form className="grid sm:grid-cols-2 gap-3" onSubmit={async (e) => {
      e.preventDefault()
      const d = Object.fromEntries(new FormData(e.currentTarget))
      if ((await correr(() => registrarRepuestoAccion(d), 'Compra registrada.')) !== null) onListo()
    }}>
      <Campo etiqueta="Repuesto" obligatorio htmlFor="r-rep" className="sm:col-span-2"><Entrada id="r-rep" name="repuesto" required placeholder="Ej.: Pastillas de freno delanteras" /></Campo>
      <Campo etiqueta="Placa (opcional)" htmlFor="r-placa">
        <Entrada id="r-placa" name="placa" list="r-placas" className="uppercase" />
        <datalist id="r-placas">{vehiculos.map((v) => <option key={v.placa} value={v.placa}>{v.modelo}</option>)}</datalist>
      </Campo>
      <Campo etiqueta="Referencia del vehículo" htmlFor="r-ref" ayuda="Si pones placa, se toma su modelo."><Entrada id="r-ref" name="referencia_vehiculo" placeholder="Ej.: AMAROK TRENDLINE" /></Campo>
      <Campo etiqueta="Marca" htmlFor="r-marca"><Entrada id="r-marca" name="marca" /></Campo>
      <Campo etiqueta="Proveedor" htmlFor="r-prov"><Entrada id="r-prov" name="proveedor" /></Campo>
      <Campo etiqueta="Ciudad" htmlFor="r-ciudad"><Entrada id="r-ciudad" name="ciudad" /></Campo>
      <Campo etiqueta="Fecha" obligatorio htmlFor="r-fecha"><Entrada id="r-fecha" name="fecha" type="date" required defaultValue={todayISO()} /></Campo>
      <Campo etiqueta="Cantidad" htmlFor="r-cant"><Entrada id="r-cant" name="cantidad" type="number" min={0} step="any" defaultValue={1} /></Campo>
      <Campo etiqueta="Valor unitario (COP)" obligatorio htmlFor="r-valor"><Entrada id="r-valor" name="valor_unitario" type="number" min={0} required /></Campo>
      <div className="sm:col-span-2 flex justify-end gap-2 pt-2 border-t border-borde"><Boton type="button" variante="secundario" onClick={onListo} disabled={pendiente}>Cancelar</Boton><Boton type="submit" cargando={pendiente}>Guardar</Boton></div>
    </form>
  )
}
