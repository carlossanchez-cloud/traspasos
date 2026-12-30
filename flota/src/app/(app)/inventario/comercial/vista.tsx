'use client'
import { useMemo, useState } from 'react'
import { Boxes, HandCoins, Plus } from 'lucide-react'
import { Boton } from '@/components/ui/boton'
import { Etiqueta, type Tono } from '@/components/ui/etiqueta'
import { Selector } from '@/components/ui/campo'
import { Modal } from '@/components/ui/modal'
import { Dato, Encabezado, Vacio } from '@/components/ui/varios'
import { useAccion } from '@/components/comun/usar-accion'
import { Bloque, Campos, ChipMeses, Filtros, type FiltroInv } from '@/components/inventario/comun'
import { ESTADOS_OFERTA, formatCOP, formatPct, pctVenta, saldoFavor } from '@/lib/dominio/inventario'
import { FILTRO_INICIAL, aplicarFiltros, nombreActivo } from '@/lib/dominio/inventarioVista'
import { CAMPOS_OFERTA, CAMPOS_SALIDA } from '@/lib/inventario-campos'
import { formatDate, todayISO } from '@/lib/dominio/format'
import { cambiarEstadoOfertaAccion, registrarOfertaAccion, registrarSalidaAccion } from '../acciones'

// Área comercial: ofertas de cada activo y el cierre (venta o recolocación), con % de venta (vendido / propuesto) y
// saldo a favor (vendido − VPN). Solo el administrador edita.
const TONO_OFERTA: Record<string, Tono> = {
  APROBADA: 'exito', 'APROBADA EN PROCESO': 'exito', 'VENTA FINALIZADA Y ACTIVO ENTREGADO': 'exito', RECOLOCADO: 'exito',
  NEGADA: 'peligro', 'CLIENTE DESISTE': 'peligro', REOFERTAR: 'aviso', 'EN COMITÉ': 'aviso', 'EN CONSIGNACION': 'info',
}
const mejorOferta = (i: any) => i.ofertas.filter((o: any) => !['NEGADA', 'CLIENTE DESISTE'].includes(o.estado)).sort((a: any, b: any) => b.valor - a.valor)[0]
const tonoPct = (p: number | null): Tono => (p == null ? 'neutro' : p >= 1 ? 'exito' : p >= 0.9 ? 'aviso' : 'peligro')

export function ComercialVista({ ingresos, esAdmin }: { ingresos: any[]; esAdmin: boolean }) {
  const [f, setF] = useState<FiltroInv>(FILTRO_INICIAL as FiltroInv)
  const [viendo, setViendo] = useState<string | null>(null)
  const filas = useMemo(() => {
    const l = aplicarFiltros(ingresos, f)
    return f.vista === 'en'
      ? l.sort((a, b) => (b.ofertas.length - a.ofertas.length) || (Number(b.valor_venta_propuesto) || 0) - (Number(a.valor_venta_propuesto) || 0))
      : l.sort((a, b) => (b.fecha_salida || '').localeCompare(a.fecha_salida || ''))
  }, [ingresos, f])
  const actual = viendo ? ingresos.find((i) => i.id === viendo) : null

  return (
    <div className="max-w-6xl">
      <Encabezado titulo="Inventario · Comercial" descripcion="Ofertas, ventas y recolocaciones de los activos." />
      <Filtros f={f} setF={setF} ingresos={ingresos} etiquetaSalieron="Vendidos y recolocados" />
      <p className="text-xs text-tinta-suave mb-2">{filas.length} activo(s)</p>
      {filas.length === 0 ? <Vacio icono={Boxes} titulo="No hay activos con estos filtros" /> : (
        <div className="flex flex-col gap-2">
          {filas.slice(0, 300).map((i) => {
            const mejor = mejorOferta(i)
            return (
              <button key={i.id} onClick={() => setViendo(i.id)}
                className="text-left bg-superficie border border-borde rounded-tarjeta shadow-tarjeta px-4 py-3 hover:border-menta-400 transition-colors grid grid-cols-[1fr_auto] sm:grid-cols-[8rem_1fr_9rem_13rem] gap-x-4 gap-y-1 items-center">
                <span className="font-mono font-bold text-petroleo-800 truncate" title={i.activo_id}>{i.activo_id}</span>
                <span className="order-first sm:order-none col-span-2 sm:col-span-1 text-sm text-tinta truncate">{nombreActivo(i.activo) || '—'} <span className="text-tinta-tenue">· {i.situacion}</span></span>
                <span className="text-sm font-semibold text-tinta sm:text-right tabular-nums">{formatCOP(i.en_inventario ? i.valor_venta_propuesto : i.valor_vendido)}</span>
                <span className="flex flex-wrap items-center gap-1 justify-end">
                  {i.en_inventario ? (
                    <>
                      <ChipMeses ing={i} />
                      <Etiqueta tono={i.ofertas.length ? 'aviso' : 'neutro'}>{i.ofertas.length} oferta(s)</Etiqueta>
                      {mejor && <span className="text-[11px] text-tinta-suave w-full text-right">mejor: {formatCOP(mejor.valor)}</span>}
                    </>
                  ) : (
                    <>
                      <Etiqueta>{i.fecha_salida ? formatDate(i.fecha_salida) : 'sin fecha'}</Etiqueta>
                      <Etiqueta tono={tonoPct(pctVenta(i))}>{formatPct(pctVenta(i))}</Etiqueta>
                    </>
                  )}
                </span>
              </button>
            )
          })}
          {filas.length > 300 && <p className="text-xs text-tinta-tenue text-center py-2">Mostrando 300 de {filas.length}: usa la búsqueda o los filtros.</p>}
        </div>
      )}
      {actual && <FichaComercial key={actual.id} ing={actual} puedeEditar={esAdmin} onCerrar={() => setViendo(null)} />}
    </div>
  )
}

function FichaComercial({ ing, puedeEditar, onCerrar }: { ing: any; puedeEditar: boolean; onCerrar: () => void }) {
  const { pendiente, correr } = useAccion()
  const [form, setForm] = useState<null | 'oferta' | 'salida'>(null)
  const [v, setV] = useState<Record<string, any>>({})
  const set = (k: string, val: string) => setV((x) => ({ ...x, [k]: val }))
  const abrir = (tipo: 'oferta' | 'salida', base: Record<string, any> = {}) => {
    setForm(tipo)
    setV(tipo === 'oferta' ? { fecha: todayISO(), estado: 'EN COMITÉ', ...base } : { situacion: 'Vendido Entregado', fecha_salida: todayISO(), ...base })
  }
  const guardar = async () => {
    const r = form === 'oferta'
      ? await correr(() => registrarOfertaAccion(ing.id, v), 'Oferta registrada.')
      : await correr(() => registrarSalidaAccion(ing.id, v), 'Salida registrada: el activo salió del inventario.')
    if (r !== null) setForm(null)
  }
  const editable = puedeEditar && ing.en_inventario

  return (
    <Modal abierto onCerrar={onCerrar} bloquear={!!form} ancho="xl" titulo={`${ing.activo_id} — ${nombreActivo(ing.activo) || 'sin datos'}`}
      pie={form ? <>
        <Boton variante="secundario" onClick={() => setForm(null)} disabled={pendiente}>Cancelar</Boton>
        <Boton onClick={guardar} cargando={pendiente}>{form === 'oferta' ? 'Guardar oferta' : 'Registrar salida'}</Boton>
      </> : editable ? <Boton variante="oscuro" onClick={() => abrir('salida')}><HandCoins className="size-4" /> Registrar venta o recolocación</Boton> : undefined}>
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <Etiqueta tono={ing.en_inventario ? 'exito' : 'neutro'}>{ing.en_inventario ? 'En inventario' : 'Salió del inventario'}</Etiqueta>
        <Etiqueta>{ing.situacion}</Etiqueta>
        {ing.en_inventario && <ChipMeses ing={ing} />}
      </div>

      {form ? (
        <div>
          <p className="text-sm font-bold text-tinta mb-3">{form === 'oferta' ? 'Nueva oferta' : 'Venta o recolocación'}</p>
          <Campos campos={form === 'oferta' ? CAMPOS_OFERTA : CAMPOS_SALIDA} valores={v} set={set} />
          {form === 'salida' && v.valor_vendido && ing.valor_venta_propuesto && (
            <p className="text-xs text-tinta-suave mt-3">% de venta: <strong>{formatPct(v.valor_vendido / ing.valor_venta_propuesto)}</strong>
              {ing.valor_vpn ? <> · saldo a favor: <strong>{formatCOP(v.valor_vendido - ing.valor_vpn)}</strong></> : null}</p>
          )}
        </div>
      ) : (
        <>
          <div className="grid md:grid-cols-2 gap-x-8">
            <Bloque titulo="Valores">
              <Dato etiqueta="Valor de venta propuesto">{formatCOP(ing.valor_venta_propuesto)}</Dato>
              <Dato etiqueta="Valor VPN (contable)">{formatCOP(ing.valor_vpn)}</Dato>
              <Dato etiqueta="Costo para recolocar">{formatCOP(ing.costo_recolocar)}</Dato>
              <Dato etiqueta="Calificación del estado">{ing.calificacion ? `${Math.round(ing.calificacion * 100)} %` : '—'}</Dato>
              <Dato etiqueta="Ubicación">{[ing.ciudad, ing.parqueadero].filter(Boolean).join(' · ') || '—'}</Dato>
            </Bloque>
            <Bloque titulo="Venta / recolocación">
              {ing.en_inventario ? <p className="text-sm text-tinta-tenue py-2">Todavía en inventario.</p> : (
                <>
                  <Dato etiqueta="Resultado">{ing.situacion}</Dato>
                  <Dato etiqueta="Fecha">{formatDate(ing.fecha_salida)}</Dato>
                  <Dato etiqueta="Valor vendido / recolocado">{formatCOP(ing.valor_vendido)}</Dato>
                  <Dato etiqueta="% de venta (vendido / propuesto)"><Etiqueta tono={tonoPct(pctVenta(ing))}>{formatPct(pctVenta(ing))}</Etiqueta></Dato>
                  <Dato etiqueta="Saldo a favor (vendido − VPN)">{saldoFavor(ing) == null ? '—' : formatCOP(saldoFavor(ing))}</Dato>
                  <Dato etiqueta="Vendido por">{ing.vendido_por || '—'}</Dato>
                  <Dato etiqueta="Fuente">{ing.fuente_venta || '—'}</Dato>
                  <Dato etiqueta="Traspaso o recolocado a">{ing.traspaso_a || '—'}</Dato>
                  <Dato etiqueta="Facturado a">{ing.facturado_a || '—'}</Dato>
                  {ing.notas_venta && <Dato etiqueta="Notas">{ing.notas_venta}</Dato>}
                </>
              )}
            </Bloque>
          </div>
          <Bloque titulo={`Ofertas (${ing.ofertas.length})`}
            accion={editable && <Boton tamano="sm" variante="secundario" onClick={() => abrir('oferta')}><Plus className="size-3.5" /> Registrar oferta</Boton>}>
            {ing.ofertas.length === 0 && <p className="text-sm text-tinta-tenue">Sin ofertas registradas.</p>}
            <div className="flex flex-col gap-2">
              {ing.ofertas.map((o: any) => (
                <div key={o.id} className="border border-borde rounded-lg px-3 py-2.5 flex flex-wrap items-center gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-tinta">{formatCOP(o.valor)} <span className="font-normal text-tinta-suave">· {o.ofertante}</span></p>
                    <p className="text-[11px] text-tinta-tenue">
                      {formatDate(o.fecha)}{o.fuente ? ` · ${o.fuente}` : ''}{ing.valor_venta_propuesto ? ` · ${formatPct(o.valor / ing.valor_venta_propuesto)} del propuesto` : ''}{o.notas ? ` · ${o.notas}` : ''}
                    </p>
                  </div>
                  {editable ? (
                    <Selector value={o.estado} disabled={pendiente} onChange={(e) => correr(() => cambiarEstadoOfertaAccion(o.id, e.target.value))} className="h-8 w-auto text-xs font-bold" aria-label="Estado de la oferta">
                      {ESTADOS_OFERTA.map((e) => <option key={e}>{e}</option>)}
                    </Selector>
                  ) : <Etiqueta tono={TONO_OFERTA[o.estado] || 'neutro'}>{o.estado}</Etiqueta>}
                  {editable && ['APROBADA', 'APROBADA EN PROCESO'].includes(o.estado) && (
                    <Boton tamano="sm" onClick={() => abrir('salida', { valor_vendido: o.valor, traspaso_a: o.ofertante, facturado_a: o.ofertante, fuente_venta: o.fuente || '' })}>Cerrar venta con esta oferta</Boton>
                  )}
                </div>
              ))}
            </div>
          </Bloque>
        </>
      )}
    </Modal>
  )
}
