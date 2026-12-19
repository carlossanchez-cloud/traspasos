// Inspección de un activo nuevo (vehículo o maquinaria) al entregarlo al cliente o recibirlo de vuelta.
// Checklist simple: cada ítem queda Bien, Novedad (con observación obligatoria) o No aplica.
export const CATEGORIAS_ACTIVO = ['Vehículo liviano', 'Vehículo pesado', 'Maquinaria amarilla', 'Montacargas', 'Equipo menor', 'Otro']
export const ESTADOS_ITEM = ['Bien', 'Novedad', 'No aplica'] as const
export type EstadoItem = (typeof ESTADOS_ITEM)[number]
export type ItemInspeccion = { estado: EstadoItem | ''; obs?: string }
export type ChecklistInspeccion = Record<string, ItemInspeccion>

export const GRUPOS_INSPECCION: { titulo: string; items: { key: string; label: string }[] }[] = [
  { titulo: 'Exterior', items: [
    { key: 'carroceria', label: 'Carrocería / estructura' }, { key: 'pintura', label: 'Pintura' },
    { key: 'vidrios', label: 'Vidrios y espejos' }, { key: 'luces', label: 'Luces y señalización' },
    { key: 'llantas', label: 'Llantas / orugas' },
  ] },
  { titulo: 'Interior y funcionamiento', items: [
    { key: 'cabina', label: 'Cabina / tapicería' }, { key: 'tablero', label: 'Tablero e indicadores' },
    { key: 'motor', label: 'Motor y niveles' }, { key: 'frenos', label: 'Frenos' }, { key: 'hidraulico', label: 'Sistema hidráulico' },
  ] },
  { titulo: 'Entregables', items: [
    { key: 'llaves', label: 'Llaves' }, { key: 'documentos', label: 'Documentos (manual, tarjeta, SOAT)' },
    { key: 'herramientas', label: 'Herramientas y kit de carretera' }, { key: 'accesorios', label: 'Accesorios' },
  ] },
]
export const ITEMS_INSPECCION = GRUPOS_INSPECCION.flatMap((g) => g.items)
export const NIVELES = ['Lleno', '3/4', '1/2', '1/4', 'Reserva', 'No aplica']

export const checklistVacio = (): ChecklistInspeccion => Object.fromEntries(ITEMS_INSPECCION.map((i) => [i.key, { estado: '' as const, obs: '' }]))

export function resumenInspeccion(c: ChecklistInspeccion | null | undefined) {
  const items = ITEMS_INSPECCION.map((i) => ({ ...i, ...(c?.[i.key] ?? { estado: '' as const }) }))
  return {
    sinRevisar: items.filter((i) => !i.estado),
    novedades: items.filter((i) => i.estado === 'Novedad'),
    novedadSinObs: items.filter((i) => i.estado === 'Novedad' && !i.obs?.trim()),
  }
}

// Valida y limpia el checklist que llega del navegador. Devuelve el error en palabras o el checklist limpio.
export function limpiarChecklist(c: any): { error: string } | { checklist: ChecklistInspeccion } {
  const out: ChecklistInspeccion = {}
  for (const i of ITEMS_INSPECCION) {
    const estado = c?.[i.key]?.estado
    if (!ESTADOS_ITEM.includes(estado)) return { error: `Falta revisar: ${i.label}.` }
    const obs = String(c[i.key].obs ?? '').trim().slice(0, 500)
    if (estado === 'Novedad' && !obs) return { error: `Describe la novedad de: ${i.label}.` }
    out[i.key] = obs ? { estado, obs } : { estado }
  }
  return { checklist: out }
}

export const numInspeccion = (i: { consecutivo?: number | null }) => (i?.consecutivo != null ? `INS-${String(i.consecutivo).padStart(4, '0')}` : 'INS-—')
export const tipoInspeccion = (t: string) => (t === 'Recibido' ? 'Recibido por Rentandes' : 'Entrega al cliente')
export const MIN_FOTOS = 4
