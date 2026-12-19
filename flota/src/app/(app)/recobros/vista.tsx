'use client'
import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { CheckCircle2, Download, FileText, Hourglass, Plus, Search, Wallet } from 'lucide-react'
import { Boton, estiloBoton } from '@/components/ui/boton'
import { Entrada, Selector } from '@/components/ui/campo'
import { Tarjeta } from '@/components/ui/tarjeta'
import { Encabezado, Indicador, Pildoras, Vacio } from '@/components/ui/varios'
import { EstadoRecobro } from '@/components/recobros/estado'
import { ESTADOS_RECOBRO, TIPOS_RECOBRO, numRecobro } from '@/lib/dominio/recobros'
import { formatCOP } from '@/lib/dominio/inventario'
import { formatDate } from '@/lib/dominio/format'

const normal = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const ABIERTOS = ['Enviado al cliente', 'En gestión']

export function RecobrosVista({ recobros, puedeEditar }: { recobros: any[]; puedeEditar: boolean }) {
  const router = useRouter()
  const [buscar, setBuscar] = useState('')
  const [estado, setEstado] = useState('todos')
  const [tipo, setTipo] = useState('')
  const q = normal(buscar.trim())
  const filas = useMemo(() => recobros.filter((r) =>
    (estado === 'todos' || r.estado === estado) && (!tipo || r.tipo === tipo) &&
    (!q || normal(`${numRecobro(r)} ${r.cliente} ${r.placa ?? ''} ${r.responsable ?? ''}`).includes(q))), [recobros, estado, tipo, q])
  const suma = (xs: any[]) => xs.reduce((s, r) => s + Number(r.total), 0)
  const vivos = recobros.filter((r) => r.estado !== 'Anulado')

  const csv = () => {
    const cab = ['Número', 'Fecha', 'Cliente', 'Placa', 'Tipo', 'Estado', 'Total', 'Responsable', 'Versión']
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`
    const txt = [cab, ...filas.map((r) => [numRecobro(r), r.fecha, r.cliente, r.placa, r.tipo, r.estado, r.total, r.responsable, r.version_actual])].map((f) => f.map(esc).join(';')).join('\n')
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\uFEFF' + txt], { type: 'text/csv' })); a.download = 'recobros.csv'; a.click()
  }

  return (
    <div className="max-w-6xl">
      <Encabezado titulo="Recobros" descripcion="Informes de lo que se le cobra al cliente. Cada corrección queda como una versión nueva; nada se sobrescribe."
        acciones={<div className="flex gap-2">
          <Boton variante="secundario" onClick={csv} disabled={!filas.length}><Download className="size-4" /> CSV</Boton>
          {puedeEditar && <Link href="/recobros/nuevo" className={estiloBoton({})}><Plus className="size-4" /> Nuevo recobro</Link>}
        </div>} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        <Indicador etiqueta="Informes" valor={recobros.length} icono={FileText} detalle={`${recobros.filter((r) => r.estado === 'Borrador').length} en borrador`} />
        <Indicador etiqueta="Por cobrar" valor={formatCOP(suma(vivos.filter((r) => ABIERTOS.includes(r.estado))))} icono={Hourglass} tono="ambar" detalle="enviados o en gestión" />
        <Indicador etiqueta="Recuperado" valor={formatCOP(suma(vivos.filter((r) => r.estado === 'Pagado')))} icono={CheckCircle2} tono="menta" />
        <Indicador etiqueta="Total facturado" valor={formatCOP(suma(vivos))} icono={Wallet} tono="azul" detalle="sin contar anulados" />
      </div>
      <div className="flex flex-col lg:flex-row gap-3 mb-4">
        <div className="relative flex-1">
          <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-tinta-tenue" />
          <Entrada value={buscar} onChange={(e) => setBuscar(e.target.value)} placeholder="Buscar número, cliente, placa o responsable…" className="pl-9" aria-label="Buscar" />
        </div>
        <Selector value={tipo} onChange={(e) => setTipo(e.target.value)} className="lg:w-56" aria-label="Tipo">
          <option value="">Todos los tipos</option>{TIPOS_RECOBRO.map((t) => <option key={t}>{t}</option>)}
        </Selector>
      </div>
      <div className="mb-4">
        <Pildoras valor={estado} onCambio={setEstado} opciones={[{ valor: 'todos', etiqueta: `Todos (${recobros.length})` },
          ...ESTADOS_RECOBRO.map((e) => ({ valor: e, etiqueta: `${e} (${recobros.filter((r) => r.estado === e).length})` }))]} />
      </div>
      {!filas.length ? (
        <Vacio icono={FileText} titulo={recobros.length ? 'Nada coincide con el filtro' : 'Todavía no hay recobros'}>
          {recobros.length ? 'Cambia la búsqueda o el estado.' : 'Crea el primero con "Nuevo recobro", o desde Cobro por kilometraje adicional.'}
        </Vacio>
      ) : (
        <Tarjeta className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-[11px] font-bold uppercase tracking-wide text-tinta-tenue">
              <tr className="border-b border-borde"><th className="px-4 py-3">Número</th><th>Cliente</th><th>Tipo</th><th>Fecha</th><th>Estado</th><th className="text-right">Total</th><th className="text-right px-4">Versión</th></tr>
            </thead>
            <tbody>
              {filas.map((r) => (
                <tr key={r.id} onClick={() => router.push(`/recobros/${r.id}`)} className="border-t border-borde hover:bg-fondo cursor-pointer">
                  <td className="px-4 py-3"><Link href={`/recobros/${r.id}`} className="font-mono font-bold text-petroleo-800 hover:underline">{numRecobro(r)}</Link></td>
                  <td><p className="font-semibold">{r.cliente}</p>{r.placa && <p className="text-xs font-mono text-tinta-tenue">{r.placa}</p>}</td>
                  <td className="text-tinta-suave">{r.tipo}</td>
                  <td className="text-tinta-suave whitespace-nowrap">{formatDate(r.fecha)}</td>
                  <td><EstadoRecobro estado={r.estado} /></td>
                  <td className={`text-right font-bold tabular-nums ${r.estado === 'Anulado' ? 'line-through text-tinta-tenue' : ''}`}>{formatCOP(Number(r.total))}</td>
                  <td className="text-right px-4 text-tinta-tenue">v{r.version_actual}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Tarjeta>
      )}
    </div>
  )
}
