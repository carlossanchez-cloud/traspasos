'use client'
import { useState, type FormEvent, type ReactNode } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { Boton } from '@/components/ui/boton'
import { Area, Campo, Entrada, Selector } from '@/components/ui/campo'
import { ESTADOS_RECOBRO, TIPOS_RECOBRO, totalRecobro, type DatosRecobro, type ItemRecobro } from '@/lib/dominio/recobros'
import { formatCOP } from '@/lib/dominio/inventario'
import { todayISO } from '@/lib/dominio/format'

type Linea = { concepto: string; cantidad: string; valor_unitario: string }
const lineaVacia = (): Linea => ({ concepto: '', cantidad: '1', valor_unitario: '' })
const aLinea = (i: ItemRecobro): Linea => ({ concepto: i.concepto, cantidad: String(i.cantidad), valor_unitario: String(i.valor_unitario) })

export type Sugerencias = { clientes: string[]; placas: string[]; responsables: string[] }

// Formulario de un informe de recobro. `extra` va antes de los botones (p. ej. la nota de corrección).
export function FormRecobro({ inicial, sugerencias, onGuardar, onCancelar, pendiente, textoGuardar, extra }: {
  inicial?: Partial<DatosRecobro>; sugerencias: Sugerencias; onGuardar: (d: DatosRecobro, fd: FormData) => void
  onCancelar?: () => void; pendiente: boolean; textoGuardar: string; extra?: ReactNode
}) {
  const [lineas, setLineas] = useState<Linea[]>(inicial?.items?.length ? inicial.items.map(aLinea) : [lineaVacia()])
  const set = (i: number, k: keyof Linea, v: string) => setLineas((ls) => ls.map((l, j) => (j === i ? { ...l, [k]: v } : l)))
  const items = lineas.filter((l) => l.concepto.trim()).map((l) => ({ concepto: l.concepto.trim(), cantidad: Number(l.cantidad || 1), valor_unitario: Number(l.valor_unitario || 0) }))
  const total = totalRecobro(items)

  const enviar = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const g = (k: string) => String(fd.get(k) ?? '').trim()
    onGuardar({
      cliente: g('cliente'), nit: g('nit') || null, placa: g('placa').toUpperCase() || null, contrato: g('contrato') || null,
      tipo: g('tipo'), estado: g('estado'), fecha: g('fecha'), responsable: g('responsable') || null,
      observaciones: g('observaciones') || null, items, origen: inicial?.origen ?? null,
    }, fd)
  }

  return (
    <form onSubmit={enviar} className="flex flex-col gap-5">
      <div className="grid sm:grid-cols-3 gap-4">
        <Campo etiqueta="Cliente" obligatorio htmlFor="r-cliente" className="sm:col-span-2">
          <Entrada id="r-cliente" name="cliente" required list="r-clientes" defaultValue={inicial?.cliente ?? ''} />
        </Campo>
        <Campo etiqueta="NIT" htmlFor="r-nit"><Entrada id="r-nit" name="nit" defaultValue={inicial?.nit ?? ''} /></Campo>
        <Campo etiqueta="Placa" htmlFor="r-placa"><Entrada id="r-placa" name="placa" list="r-placas" className="uppercase font-mono" defaultValue={inicial?.placa ?? ''} /></Campo>
        <Campo etiqueta="Contrato" htmlFor="r-contrato"><Entrada id="r-contrato" name="contrato" defaultValue={inicial?.contrato ?? ''} /></Campo>
        <Campo etiqueta="Fecha" obligatorio htmlFor="r-fecha"><Entrada id="r-fecha" name="fecha" type="date" required defaultValue={inicial?.fecha ?? todayISO()} /></Campo>
        <Campo etiqueta="Tipo" obligatorio htmlFor="r-tipo">
          <Selector id="r-tipo" name="tipo" required defaultValue={inicial?.tipo ?? ''}>
            <option value="" disabled>Escoge…</option>{TIPOS_RECOBRO.map((t) => <option key={t}>{t}</option>)}
          </Selector>
        </Campo>
        <Campo etiqueta="Estado" htmlFor="r-estado">
          <Selector id="r-estado" name="estado" defaultValue={inicial?.estado ?? 'Borrador'}>{ESTADOS_RECOBRO.map((t) => <option key={t}>{t}</option>)}</Selector>
        </Campo>
        <Campo etiqueta="Responsable" htmlFor="r-resp"><Entrada id="r-resp" name="responsable" list="r-responsables" defaultValue={inicial?.responsable ?? ''} /></Campo>
      </div>
      <datalist id="r-clientes">{sugerencias.clientes.map((c) => <option key={c} value={c} />)}</datalist>
      <datalist id="r-placas">{sugerencias.placas.map((c) => <option key={c} value={c} />)}</datalist>
      <datalist id="r-responsables">{sugerencias.responsables.map((c) => <option key={c} value={c} />)}</datalist>

      <div>
        <p className="text-xs font-semibold text-tinta-suave mb-2">Conceptos a cobrar <span className="text-red-600">*</span></p>
        <div className="hidden sm:grid grid-cols-[1fr_90px_150px_130px_32px] gap-2 text-[11px] font-bold uppercase tracking-wide text-tinta-tenue mb-1 px-1">
          <span>Concepto</span><span>Cantidad</span><span>Valor unitario</span><span className="text-right">Subtotal</span><span />
        </div>
        <div className="flex flex-col gap-2">
          {lineas.map((l, i) => (
            <div key={i} className="grid grid-cols-[1fr_80px] sm:grid-cols-[1fr_90px_150px_130px_32px] gap-2 items-center">
              <Entrada aria-label="Concepto" placeholder="Ej.: Rayón puerta trasera" value={l.concepto} onChange={(e) => set(i, 'concepto', e.target.value)} className="col-span-2 sm:col-span-1" />
              <Entrada aria-label="Cantidad" type="number" min={0} step="any" value={l.cantidad} onChange={(e) => set(i, 'cantidad', e.target.value)} />
              <Entrada aria-label="Valor unitario" type="number" min={0} placeholder="$" value={l.valor_unitario} onChange={(e) => set(i, 'valor_unitario', e.target.value)} />
              <span className="text-sm font-semibold tabular-nums text-right">{formatCOP((Number(l.cantidad) || 0) * (Number(l.valor_unitario) || 0))}</span>
              <button type="button" aria-label="Quitar concepto" onClick={() => setLineas((ls) => (ls.length > 1 ? ls.filter((_, j) => j !== i) : [lineaVacia()]))}
                className="p-1.5 text-tinta-tenue hover:text-red-600 justify-self-end"><Trash2 className="size-4" /></button>
            </div>
          ))}
        </div>
        <div className="flex items-center justify-between mt-2">
          <Boton type="button" tamano="sm" variante="fantasma" onClick={() => setLineas((ls) => [...ls, lineaVacia()])}><Plus className="size-3.5" /> Otro concepto</Boton>
          <p className="text-sm">Total: <span className="text-lg font-extrabold text-petroleo-800 tabular-nums">{formatCOP(total)}</span></p>
        </div>
      </div>
      <Campo etiqueta="Observaciones" htmlFor="r-obs"><Area id="r-obs" name="observaciones" rows={3} defaultValue={inicial?.observaciones ?? ''} /></Campo>
      {extra}
      <div className="flex justify-end gap-2">
        {onCancelar && <Boton type="button" variante="secundario" onClick={onCancelar} disabled={pendiente}>Cancelar</Boton>}
        <Boton type="submit" cargando={pendiente}>{textoGuardar}</Boton>
      </div>
    </form>
  )
}
