'use client'
import { useMemo, useState } from 'react'
import { AlertTriangle, CalendarCheck, FileText, Plus, Search, Trash2, Wallet, Wrench } from 'lucide-react'
import { Boton } from '@/components/ui/boton'
import { Area, Campo, Entrada, Selector } from '@/components/ui/campo'
import { Etiqueta } from '@/components/ui/etiqueta'
import { Modal } from '@/components/ui/modal'
import { Tarjeta } from '@/components/ui/tarjeta'
import { Encabezado, Indicador, Pildoras, Vacio } from '@/components/ui/varios'
import { useAccion } from '@/components/comun/usar-accion'
import { MTO_ITEMS, itemPct, overallMtoPct } from '@/lib/dominio/maintenance'
import { formatCOP } from '@/lib/dominio/inventario'
import { formatDate, formatKM, todayISO } from '@/lib/dominio/format'
import { urlArchivo } from '@/lib/urls'
import { cn } from '@/lib/cn'
import { registrarMantenimientoAccion } from '../acciones'

const tonoPct = (p: number) => (p >= 100 ? 'bg-red-500' : p >= 80 ? 'bg-amber-500' : 'bg-menta-500')
const normal = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export function MantenimientoVista({ vehiculos, mantenimientos, repuestos, placaInicial }: { vehiculos: any[]; mantenimientos: any[]; repuestos: any[]; placaInicial: string | null }) {
  const [vista, setVista] = useState<'estado' | 'historial'>('estado')
  const [buscar, setBuscar] = useState(placaInicial ?? '')
  const [registrar, setRegistrar] = useState<string | null>(null)

  const costoDe = useMemo(() => {
    const porM = new Map<string, number>()
    for (const r of repuestos) if (r.mantenimiento_id) porM.set(r.mantenimiento_id, (porM.get(r.mantenimiento_id) ?? 0) + r.cantidad * r.valor_unitario)
    return (m: any) => (Number(m.costo_mano_obra) || 0) + (porM.get(m.id) ?? 0)
  }, [repuestos])
  const ultimo = useMemo(() => { const u = new Map<string, any>(); for (const m of mantenimientos) if (!u.has(m.placa)) u.set(m.placa, m); return u }, [mantenimientos])

  const q = normal(buscar.trim())
  const flota = vehiculos.map((v) => ({ ...v, pct: overallMtoPct(v.mto_detalle, v.km_actual), max: Math.max(0, ...MTO_ITEMS.map((i) => itemPct(i, v.mto_detalle, v.km_actual))) }))
    .filter((v) => !q || normal(`${v.placa} ${v.modelo} ${v.ciudad}`).includes(q)).sort((a, b) => b.max - a.max || b.pct - a.pct)
  const historial = mantenimientos.filter((m) => !q || normal(`${m.placa} ${m.taller ?? ''} ${m.descripcion ?? ''}`).includes(q))
  const mes = todayISO().slice(0, 7)
  const gastoMes = mantenimientos.filter((m) => m.fecha.startsWith(mes)).reduce((s, m) => s + costoDe(m), 0)
  const vencidos = vehiculos.filter((v) => MTO_ITEMS.some((i) => itemPct(i, v.mto_detalle, v.km_actual) >= 100)).length
  const proximos = vehiculos.filter((v) => { const m = Math.max(...MTO_ITEMS.map((i) => itemPct(i, v.mto_detalle, v.km_actual))); return m >= 80 && m < 100 }).length

  return (
    <div className="max-w-6xl">
      <Encabezado titulo="Gestión de mantenimiento" descripcion="Cuándo le toca a cada vehículo, qué se hizo, dónde y cuánto costó."
        acciones={<Boton onClick={() => setRegistrar('')}><Plus className="size-4" /> Registrar mantenimiento</Boton>} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        <Indicador etiqueta="Vencidos" valor={vencidos} icono={AlertTriangle} tono="rojo" detalle="algún ítem al 100 %" />
        <Indicador etiqueta="Próximos" valor={proximos} icono={CalendarCheck} tono="ambar" detalle="algún ítem desde 80 %" />
        <Indicador etiqueta="Gasto del mes" valor={formatCOP(gastoMes)} icono={Wallet} tono="menta" />
        <Indicador etiqueta="Registrados" valor={mantenimientos.length} icono={Wrench} detalle="en total" />
      </div>
      <div className="flex flex-col sm:flex-row gap-2 mb-4">
        <div className="relative flex-1">
          <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-tinta-tenue" />
          <Entrada value={buscar} onChange={(e) => setBuscar(e.target.value)} placeholder="Buscar placa, modelo, ciudad o taller…" className="pl-9" aria-label="Buscar" />
        </div>
        <Pildoras valor={vista} onCambio={setVista} opciones={[{ valor: 'estado', etiqueta: 'Estado de la flota' }, { valor: 'historial', etiqueta: `Historial (${mantenimientos.length})` }]} />
      </div>

      {vista === 'estado' ? (
        <div className="grid md:grid-cols-2 gap-3">
          {flota.map((v) => {
            const u = ultimo.get(v.placa)
            return (
              <Tarjeta key={v.placa} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-mono font-extrabold text-petroleo-800">{v.placa}</p>
                    <p className="text-xs text-tinta-suave truncate">{v.modelo} · {v.ciudad} · {formatKM(v.km_actual)}</p>
                  </div>
                  <Boton tamano="sm" variante="secundario" onClick={() => setRegistrar(v.placa)}><Plus className="size-3.5" /> Registrar</Boton>
                </div>
                <div className="grid grid-cols-2 gap-x-4 gap-y-2 mt-3">
                  {MTO_ITEMS.map((i) => {
                    const p = itemPct(i, v.mto_detalle, v.km_actual)
                    const dato = !!v.mto_detalle?.[i.key]
                    return (
                      <div key={i.key}>
                        <div className="flex justify-between text-[11px]"><span className="text-tinta-suave">{i.label}</span>{dato ? <span className={cn('font-bold', p >= 100 ? 'text-red-600' : p >= 80 ? 'text-amber-600' : 'text-tinta')}>{p} %</span> : <span className="text-tinta-tenue">sin dato</span>}</div>
                        <div className="h-1.5 rounded-full bg-petroleo-50 mt-1"><div className={cn('h-1.5 rounded-full', tonoPct(p))} style={{ width: `${p}%` }} /></div>
                      </div>
                    )
                  })}
                </div>
                <p className="text-[11px] text-tinta-tenue mt-3">{u ? `Último: ${formatDate(u.fecha)} · ${u.tipo} · ${u.taller || 'sin taller'} · ${formatCOP(costoDe(u))}` : v.km_ultimo_mto ? `Sin mantenimientos en la app · último mantenimiento a los ${formatKM(v.km_ultimo_mto)} (dato anterior)` : 'Sin mantenimientos registrados en la app.'}</p>
              </Tarjeta>
            )
          })}
        </div>
      ) : historial.length === 0 ? <Vacio icono={Wrench} titulo="Sin mantenimientos registrados">Registra el primero con el botón de arriba.</Vacio> : (
        <Tarjeta className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-fondo border-b border-borde text-left text-[11px] font-bold uppercase tracking-wide text-tinta-tenue">
              <tr><th className="px-4 py-3">Fecha</th><th className="px-4 py-3">Placa</th><th className="px-4 py-3">Tipo</th><th className="px-4 py-3">Qué se hizo</th><th className="px-4 py-3 hidden md:table-cell">Taller</th><th className="px-4 py-3 text-right">Km</th><th className="px-4 py-3 text-right">Costo</th><th className="px-4 py-3" /></tr>
            </thead>
            <tbody>
              {historial.map((m) => (
                <tr key={m.id} className="border-b border-borde last:border-0 align-top">
                  <td className="px-4 py-3 whitespace-nowrap">{formatDate(m.fecha)}</td>
                  <td className="px-4 py-3 font-mono font-bold text-petroleo-800">{m.placa}</td>
                  <td className="px-4 py-3"><Etiqueta tono={m.tipo === 'Correctivo' ? 'aviso' : 'exito'}>{m.tipo}</Etiqueta></td>
                  <td className="px-4 py-3 max-w-72">
                    <span className="flex flex-wrap gap-1">{m.items.map((k: string) => <Etiqueta key={k}>{MTO_ITEMS.find((i) => i.key === k)?.label ?? k}</Etiqueta>)}</span>
                    {m.descripcion && <span className="block text-xs text-tinta-suave mt-1">{m.descripcion}</span>}
                    {repuestos.filter((r) => r.mantenimiento_id === m.id).map((r) => <span key={r.id} className="block text-[11px] text-tinta-tenue">• {r.cantidad} × {r.repuesto} ({formatCOP(r.valor_unitario)})</span>)}
                  </td>
                  <td className="px-4 py-3 hidden md:table-cell text-tinta-suave">{m.taller || '—'}<span className="block text-[11px]">{m.ciudad}</span></td>
                  <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap">{formatKM(m.km)}</td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums whitespace-nowrap">{formatCOP(costoDe(m))}</td>
                  <td className="px-4 py-3">{m.factura && <a href={urlArchivo(m.factura)} target="_blank" rel="noreferrer" title="Ver factura" className="text-petroleo-700 hover:text-menta-700"><FileText className="size-4" /></a>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Tarjeta>
      )}

      <Modal abierto={registrar !== null} onCerrar={() => setRegistrar(null)} bloquear titulo="Registrar mantenimiento" ancho="xl"
        descripcion="Los ítems que marques quedan en cero desde este kilometraje en la ficha del vehículo.">
        {registrar !== null && <FormMantenimiento vehiculos={vehiculos} placa={registrar} onListo={() => { setRegistrar(null); setVista('historial') }} onCancelar={() => setRegistrar(null)} />}
      </Modal>
    </div>
  )
}

type Linea = { repuesto: string; marca: string; cantidad: string; valor_unitario: string }
const lineaVacia = (): Linea => ({ repuesto: '', marca: '', cantidad: '1', valor_unitario: '' })

function FormMantenimiento({ vehiculos, placa, onListo, onCancelar }: { vehiculos: any[]; placa: string; onListo: () => void; onCancelar: () => void }) {
  const { pendiente, correr } = useAccion()
  const [p, setP] = useState(placa)
  const v = vehiculos.find((x) => x.placa === p)
  const [km, setKm] = useState(v ? String(v.km_actual) : '')
  const [items, setItems] = useState<string[]>([])
  const [lineas, setLineas] = useState<Linea[]>([lineaVacia()])
  const [manoObra, setManoObra] = useState('')
  const total = (Number(manoObra) || 0) + lineas.reduce((s, l) => s + (Number(l.cantidad) || 0) * (Number(l.valor_unitario) || 0), 0)
  const setLinea = (i: number, k: keyof Linea, val: string) => setLineas((ls) => ls.map((l, j) => (j === i ? { ...l, [k]: val } : l)))

  const enviar = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    items.forEach((k) => fd.append('item', k))
    fd.set('repuestos', JSON.stringify(lineas.filter((l) => l.repuesto.trim())))
    if ((await correr(() => registrarMantenimientoAccion(fd), 'Mantenimiento registrado.')) !== null) onListo()
  }
  return (
    <form onSubmit={enviar} className="flex flex-col gap-4">
      <div className="grid sm:grid-cols-3 gap-3">
        <Campo etiqueta="Vehículo" obligatorio htmlFor="m-placa">
          <Selector id="m-placa" name="placa" required value={p} onChange={(e) => { setP(e.target.value); const nv = vehiculos.find((x) => x.placa === e.target.value); if (nv) setKm(String(nv.km_actual)) }}>
            <option value="">Escoge…</option>
            {vehiculos.map((x) => <option key={x.placa} value={x.placa}>{x.placa} · {x.modelo}</option>)}
          </Selector>
        </Campo>
        <Campo etiqueta="Fecha" obligatorio htmlFor="m-fecha"><Entrada id="m-fecha" name="fecha" type="date" required defaultValue={todayISO()} /></Campo>
        <Campo etiqueta="Kilometraje" obligatorio htmlFor="m-km" ayuda={v ? `Actual: ${formatKM(v.km_actual)}` : undefined}><Entrada id="m-km" name="km" type="number" min={0} required value={km} onChange={(e) => setKm(e.target.value)} /></Campo>
        <Campo etiqueta="Tipo" htmlFor="m-tipo"><Selector id="m-tipo" name="tipo"><option>Preventivo</option><option>Correctivo</option></Selector></Campo>
        <Campo etiqueta="Taller" htmlFor="m-taller"><Entrada id="m-taller" name="taller" placeholder="Ej.: Autoservicio La 80" /></Campo>
        <Campo etiqueta="Ciudad" htmlFor="m-ciudad"><Entrada id="m-ciudad" name="ciudad" defaultValue={v?.ciudad ?? ''} key={p} /></Campo>
      </div>
      <div>
        <p className="text-xs font-semibold text-tinta-suave mb-2">¿Qué se cambió?</p>
        <div className="flex flex-wrap gap-2">
          {MTO_ITEMS.map((i) => {
            const on = items.includes(i.key)
            return (
              <button key={i.key} type="button" onClick={() => setItems((x) => (on ? x.filter((k) => k !== i.key) : [...x, i.key]))}
                className={cn('h-9 px-3 rounded-full text-sm font-semibold border transition-colors', on ? 'bg-menta-600 text-white border-menta-600' : 'bg-superficie text-tinta-suave border-borde hover:border-borde-fuerte')}>
                {i.label}
              </button>
            )
          })}
        </div>
      </div>
      <div>
        <p className="text-xs font-semibold text-tinta-suave mb-2">Repuestos (alimentan la guía de precios)</p>
        <div className="flex flex-col gap-2">
          {lineas.map((l, i) => (
            <div key={i} className="grid grid-cols-[1fr_1fr] sm:grid-cols-[2fr_1fr_5rem_8rem_2rem] gap-2 items-center">
              <Entrada aria-label="Repuesto" placeholder="Repuesto" value={l.repuesto} onChange={(e) => setLinea(i, 'repuesto', e.target.value)} />
              <Entrada aria-label="Marca" placeholder="Marca" value={l.marca} onChange={(e) => setLinea(i, 'marca', e.target.value)} />
              <Entrada aria-label="Cantidad" type="number" min={0} step="any" value={l.cantidad} onChange={(e) => setLinea(i, 'cantidad', e.target.value)} />
              <Entrada aria-label="Valor unitario" type="number" min={0} placeholder="Valor c/u" value={l.valor_unitario} onChange={(e) => setLinea(i, 'valor_unitario', e.target.value)} />
              <button type="button" aria-label="Quitar repuesto" onClick={() => setLineas((ls) => (ls.length > 1 ? ls.filter((_, j) => j !== i) : [lineaVacia()]))} className="p-1.5 text-tinta-tenue hover:text-red-600"><Trash2 className="size-4" /></button>
            </div>
          ))}
        </div>
        <Boton type="button" tamano="sm" variante="fantasma" className="mt-2" onClick={() => setLineas((ls) => [...ls, lineaVacia()])}><Plus className="size-3.5" /> Otro repuesto</Boton>
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        <Campo etiqueta="Mano de obra" htmlFor="m-mo"><Entrada id="m-mo" name="costo_mano_obra" type="number" min={0} value={manoObra} onChange={(e) => setManoObra(e.target.value)} /></Campo>
        <Campo etiqueta="Factura (PDF o foto)" htmlFor="m-factura"><Entrada id="m-factura" name="factura" type="file" accept="application/pdf,image/*" className="pt-2" /></Campo>
        <Campo etiqueta="Descripción" htmlFor="m-desc" className="sm:col-span-2"><Area id="m-desc" name="descripcion" rows={2} placeholder="Qué se revisó o reparó" /></Campo>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-borde">
        <p className="text-sm text-tinta-suave">Total: <strong className="text-tinta text-base">{formatCOP(total)}</strong></p>
        <div className="flex gap-2">
          <Boton type="button" variante="secundario" onClick={onCancelar} disabled={pendiente}>Cancelar</Boton>
          <Boton type="submit" cargando={pendiente}>Guardar mantenimiento</Boton>
        </div>
      </div>
    </form>
  )
}
