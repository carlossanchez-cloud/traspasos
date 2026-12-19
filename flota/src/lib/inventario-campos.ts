import { CALIFICACIONES, CATEGORIAS, DOCUMENTOS, ESTADOS_OFERTA, FUENTES_VENTA, ORIGENES, SALIDAS, SITUACIONES } from '@/lib/dominio/inventario'

// Campos de los formularios de Inventario: [clave, etiqueta, tipo, opciones?]. Los usan las pantallas para dibujar
// el formulario y el servidor para saber qué claves acepta y cómo convertirlas.
export type Tipo = 'text' | 'num' | 'money' | 'date' | 'select' | 'area' | 'docsel'
export type CampoDef = [string, string, Tipo, (string | [string | number, string])[]?]

export const SECCIONES_TECNICAS: [string, CampoDef[]][] = [
  ['Estado y ubicación', [
    ['situacion', 'Estado del activo', 'select', SITUACIONES], ['origen', 'Origen', 'select', ORIGENES],
    ['fecha_ingreso', 'Fecha ingreso a inventario', 'date'], ['fecha_recuperado', 'Fecha recuperado (custodia)', 'date'],
    ['ciudad', 'Ciudad', 'text'], ['parqueadero', 'Parqueadero', 'text'], ['direccion', 'Dirección', 'text'], ['km_hr', 'Km / horas', 'num'],
    ['proyecto_cliente', 'Proyecto / cliente', 'text'], ['ultimo_contrato', 'Último contrato / cliente', 'text'],
    ['administrador_flota', 'Administrador de flota', 'text'],
  ]],
  ['Documentos', [
    ...DOCUMENTOS.map(([k, l]) => [k, l, 'docsel'] as CampoDef), ['reclamacion_siniestros', '¿Reclamaciones de siniestros?', 'select', ['SI', 'NO']],
    ['link_carpeta', 'Link carpeta', 'text'], ['pag_web', 'Página web', 'text'],
  ]],
  ['Estado técnico y reparaciones', [
    ['calificacion', 'Calificación del estado', 'select', CALIFICACIONES.map(([v, t]) => [v as number, `${Math.round((v as number) * 100)} % — ${t}`])],
    ['tiempo_reparacion', 'Tiempo reparación + prueba de calidad (días)', 'num'], ['costo_reparaciones', 'Costo reparaciones', 'money'],
    ['costo_recolocar', 'Costo para recolocar (rep. + operativo)', 'money'], ['fecha_solicitud_avaluo', 'Fecha solicitud avalúo', 'date'],
    ['fecha_ultima_acta_valor', 'Fecha última acta de valor', 'date'], ['detalle_reparaciones', 'Detalle reparaciones, recolocación y recepción', 'area'],
  ]],
  ['Precios', [['valor_venta_propuesto', 'Valor de venta propuesto', 'money'], ['valor_vpn', 'Valor VPN (contable)', 'money']]],
  ['Operativo', [
    ['nivel_combustible', 'Nivel de combustible (0 a 1)', 'num'], ['fecha_revision_combustible', 'Fecha revisión combustible', 'date'],
    ['vence_soat', 'Vence SOAT', 'date'], ['vence_rtm', 'Vence tecnomecánica', 'date'], ['observaciones_estado', 'Observaciones', 'area'],
  ]],
]
export const CAMPOS_TECNICOS: CampoDef[] = SECCIONES_TECNICAS.flatMap(([, c]) => c)
export const CAMPOS_ACTIVO: CampoDef[] = [
  ['categoria', 'Categoría', 'select', CATEGORIAS], ['tipo', 'Tipo', 'text'], ['marca', 'Marca', 'text'], ['linea', 'Línea', 'text'],
  ['clase', 'Clase', 'text'], ['tipo_servicio', 'Servicio', 'select', ['Particular', 'Publico']], ['modelo', 'Modelo (año)', 'num'],
]
export const CAMPOS_NUEVO_INGRESO: CampoDef[] = [
  ['fecha_ingreso', 'Fecha ingreso a inventario', 'date'], ['situacion', 'Estado', 'select', SITUACIONES], ['origen', 'Origen', 'select', ORIGENES],
  ['ciudad', 'Ciudad', 'text'], ['parqueadero', 'Parqueadero', 'text'], ['km_hr', 'Km / horas', 'num'], ['ultimo_contrato', 'Último contrato / cliente', 'text'],
]
export const CAMPOS_OFERTA: CampoDef[] = [
  ['fecha', 'Fecha', 'date'], ['ofertante', 'Quién ofrece', 'text'], ['valor', 'Valor ofrecido', 'money'],
  ['fuente', 'Fuente', 'select', FUENTES_VENTA], ['estado', 'Estado de la oferta', 'select', ESTADOS_OFERTA], ['notas', 'Notas', 'area'],
]
export const CAMPOS_SALIDA: CampoDef[] = [
  ['situacion', 'Resultado', 'select', SALIDAS], ['fecha_salida', 'Fecha vendido / recolocado', 'date'],
  ['valor_vendido', 'Valor vendido / recolocado', 'money'], ['vendido_por', 'Vendido por', 'text'],
  ['fuente_venta', 'Fuente de la venta', 'select', FUENTES_VENTA], ['traspaso_a', 'Traspaso o recolocado a', 'text'],
  ['facturado_a', 'Facturado o recolocado a', 'text'], ['notas_venta', 'Notas de la venta', 'area'],
]

// Valores del formulario → fila: solo las claves de `campos`; '' → null; números como número (si no es número, error).
export function aFila(campos: CampoDef[], valores: Record<string, any>) {
  const fila: Record<string, any> = {}
  for (const [k, etiqueta, tipo, opciones] of campos) {
    const v = valores[k]
    if (v === '' || v == null) { fila[k] = null; continue }
    if (tipo === 'num' || tipo === 'money' || k === 'calificacion') {
      const n = Number(v)
      if (!Number.isFinite(n)) throw new Error(`"${etiqueta}" debe ser un número.`)
      fila[k] = n
    } else if (tipo === 'date') {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(String(v))) throw new Error(`"${etiqueta}" no es una fecha válida.`)
      fila[k] = String(v)
    } else if (tipo === 'select' && opciones && !opciones.some((o) => String(Array.isArray(o) ? o[0] : o) === String(v))) {
      throw new Error(`"${etiqueta}" tiene un valor que no está en la lista.`)
    } else if (tipo === 'docsel' && !['OK', 'NO'].includes(String(v))) {
      throw new Error(`"${etiqueta}" debe ser OK o NO.`)
    } else fila[k] = String(v).trim()
  }
  return fila
}
