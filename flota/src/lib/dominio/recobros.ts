// Informes de recobro: cobros a un cliente (daños, km adicional, faltantes…). Cada corrección es una versión nueva.
export const TIPOS_RECOBRO = ['Kilometraje adicional', 'Daños', 'Faltantes', 'Combustible', 'Multas y comparendos', 'Peajes', 'Otros']
export const ESTADOS_RECOBRO = ['Borrador', 'Enviado al cliente', 'En gestión', 'Pagado', 'Anulado']

export type ItemRecobro = { concepto: string; cantidad: number; valor_unitario: number }
export type DatosRecobro = {
  cliente: string; nit?: string | null; placa?: string | null; contrato?: string | null; tipo: string; estado: string
  fecha: string; responsable?: string | null; items: ItemRecobro[]; observaciones?: string | null
  origen?: { tipo: string; id: string; texto?: string } | null
}

export const totalRecobro = (items: ItemRecobro[]) => items.reduce((s, i) => s + (Number(i.cantidad) || 0) * (Number(i.valor_unitario) || 0), 0)
export const numRecobro = (r: { consecutivo?: number | null }) => (r?.consecutivo != null ? `REC-${String(r.consecutivo).padStart(4, '0')}` : 'REC-—')

const CAMPOS: [keyof DatosRecobro, string][] = [
  ['cliente', 'Cliente'], ['nit', 'NIT'], ['placa', 'Placa'], ['contrato', 'Contrato'], ['tipo', 'Tipo'], ['estado', 'Estado'],
  ['fecha', 'Fecha'], ['responsable', 'Responsable'], ['observaciones', 'Observaciones'],
]
// Qué cambió entre dos versiones, en palabras: [{campo, antes, despues}].
export function cambiosRecobro(a: DatosRecobro, b: DatosRecobro) {
  const c: { campo: string; antes: string; despues: string }[] = []
  for (const [k, l] of CAMPOS) if ((a[k] ?? '') !== (b[k] ?? '')) c.push({ campo: l, antes: String(a[k] ?? '—'), despues: String(b[k] ?? '—') })
  const txt = (i: ItemRecobro) => `${i.cantidad} × ${i.concepto} a $ ${new Intl.NumberFormat('es-CO').format(i.valor_unitario)}`
  const ia = a.items.map(txt), ib = b.items.map(txt)
  for (const x of ia) if (!ib.includes(x)) c.push({ campo: 'Ítem quitado', antes: x, despues: '—' })
  for (const x of ib) if (!ia.includes(x)) c.push({ campo: 'Ítem agregado', antes: '—', despues: x })
  const ta = totalRecobro(a.items), tb = totalRecobro(b.items)
  if (ta !== tb) c.push({ campo: 'Total', antes: String(ta), despues: String(tb) })
  return c
}
