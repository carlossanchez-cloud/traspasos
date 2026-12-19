'use client'
import { useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Boxes, Clock, Handshake, Scale, TrendingUp, Wallet, Wrench } from 'lucide-react'
import { Tarjeta, TituloTarjeta } from '@/components/ui/tarjeta'
import { Encabezado, Indicador, Vacio } from '@/components/ui/varios'
import { Barras } from '@/components/vehiculos/graficas-flota'
import { ChipMeses } from '@/components/inventario/comun'
import { carga, formatCOP, formatMeses, formatPct, mesesEnInventario, pctVenta, promedioPonderado } from '@/lib/dominio/inventario'
import { nombreActivo } from '@/lib/dominio/inventarioVista'

// Entrada del módulo: las dos áreas y un resumen del inventario actual.
export function ResumenInventario({ ingresos }: { ingresos: any[] }) {
  const en = ingresos.filter((i) => i.en_inventario)
  const valorTotal = en.reduce((s, i) => s + (Number(i.valor_venta_propuesto) || 0), 0)
  const [hace90] = useState(() => new Date(Date.now() - 90 * 86400_000).toISOString().slice(0, 10))
  const salidas90 = ingresos.filter((i) => !i.en_inventario && i.fecha_salida && i.fecha_salida >= hace90)
  const pcts = salidas90.map(pctVenta).filter((p): p is number => p != null)
  const porSituacion = Object.entries(en.reduce<Record<string, number>>((m, i) => ({ ...m, [i.situacion]: (m[i.situacion] || 0) + 1 }), {}))
    .sort((a, b) => b[1] - a[1]).map(([etiqueta, n]) => ({ etiqueta, n }))
  const porCategoria = Object.entries(en.reduce<Record<string, number>>((m, i) => { const c = i.activo?.categoria || 'Sin dato'; return { ...m, [c]: (m[c] || 0) + 1 } }, {}))
    .sort((a, b) => b[1] - a[1]).map(([etiqueta, n]) => ({ etiqueta, n }))
  const mayorCarga = [...en].sort((a, b) => carga(b, undefined) - carga(a, undefined)).slice(0, 10)
  const cargaTotal = en.reduce((s, i) => s + carga(i, undefined), 0)
  const simple = en.length ? en.reduce((s, i) => s + (mesesEnInventario(i) || 0), 0) / en.length : null

  return (
    <div className="max-w-6xl">
      <Encabezado titulo="Inventario" descripcion="Activos recuperados, en venta o recolocación." />
      <div className="grid sm:grid-cols-2 gap-3 mb-5">
        <Area href="/inventario/tecnico" icono={Wrench} titulo="Técnico" texto="Estado, ubicación, kilometraje, documentos, reparaciones, precios de venta y recolocación." />
        <Area href="/inventario/comercial" icono={Handshake} titulo="Comercial" texto="Ofertas recibidas, ventas y recolocaciones, % de venta y a quién se vendió." />
      </div>

      {ingresos.length === 0 ? (
        <Vacio icono={Boxes} titulo="El inventario está vacío">
          Carga los activos con el script de importación del Excel (se comparte aparte, no va en el repositorio) o registra un ingreso desde Técnico.
        </Vacio>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
            <Indicador etiqueta="En inventario" valor={en.length} icono={Boxes} />
            <Indicador etiqueta="Valor de venta propuesto" valor={formatCOP(valorTotal)} icono={Wallet} tono="menta" />
            <Indicador etiqueta="Tiempo promedio ponderado" valor={formatMeses(promedioPonderado(en, undefined))} icono={Clock} tono="ambar" detalle={`Simple: ${formatMeses(simple)}`} />
            <Indicador etiqueta="Salidas últimos 90 días" valor={salidas90.length} icono={TrendingUp} tono="azul"
              detalle={`% de venta promedio: ${formatPct(pcts.length ? pcts.reduce((a, b) => a + b, 0) / pcts.length : null)}`} />
          </div>
          <div className="grid lg:grid-cols-3 gap-3">
            <div className="flex flex-col gap-3">
              <Tarjeta><TituloTarjeta titulo="Por estado" /><div className="px-5 pb-5"><Barras datos={porSituacion} /></div></Tarjeta>
              <Tarjeta><TituloTarjeta titulo="Por categoría" /><div className="px-5 pb-5"><Barras datos={porCategoria} /></div></Tarjeta>
            </div>
            <Tarjeta className="lg:col-span-2 self-start">
              <TituloTarjeta titulo={<span className="flex items-center gap-2"><Scale className="size-4 text-petroleo-600" /> Mayor carga</span>}
                detalle="Valor × meses en inventario: los que más pesan, conviene moverlos primero." />
              <ul className="px-5 pb-4">
                {mayorCarga.map((i) => {
                  // Redondeado: el servidor y el navegador calculan los meses con milisegundos distintos.
                  const pct = cargaTotal ? Math.round((carga(i, undefined) / cargaTotal) * 100) : 0
                  return (
                    <li key={i.id} className="py-2.5 border-b border-borde last:border-0">
                      <div className="flex items-center gap-3 text-sm">
                        <span className="font-mono font-bold text-petroleo-800 w-24 shrink-0 truncate" title={i.activo_id}>{i.activo_id}</span>
                        <span className="text-tinta-suave flex-1 min-w-0 truncate">{nombreActivo(i.activo)}</span>
                        <ChipMeses ing={i} />
                        <span className="text-tinta w-32 text-right shrink-0 hidden sm:block tabular-nums">{formatCOP(i.valor_venta_propuesto)}</span>
                      </div>
                      <div className="flex items-center gap-2 mt-1.5">
                        <div className="flex-1 h-1.5 rounded-full bg-petroleo-50"><div className="h-1.5 rounded-full bg-amber-500" style={{ width: `${pct}%` }} /></div>
                        <span className="text-[11px] font-bold text-tinta-tenue w-10 text-right">{pct} %</span>
                      </div>
                    </li>
                  )
                })}
              </ul>
            </Tarjeta>
          </div>
        </>
      )}
    </div>
  )
}

function Area({ href, icono: I, titulo, texto }: { href: string; icono: any; titulo: string; texto: string }) {
  return (
    <Link href={href} className="group flex gap-4 bg-superficie border border-borde rounded-tarjeta shadow-tarjeta p-5 hover:border-menta-400 hover:shadow-elevada transition-all">
      <div className="size-12 shrink-0 rounded-xl bg-menta-50 text-menta-700 flex items-center justify-center"><I className="size-6" /></div>
      <div className="flex-1">
        <p className="font-extrabold text-lg text-petroleo-800 flex items-center gap-2">{titulo} <ArrowRight className="size-4 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all" /></p>
        <p className="text-sm text-tinta-suave">{texto}</p>
      </div>
    </Link>
  )
}
