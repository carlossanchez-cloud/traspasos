import type { Tono } from '@/components/ui/etiqueta'

// Color de cada estado del vehiculo en toda la app (etiquetas, barras, tarjetas, mapa).
export const ESTADO_UI: Record<string, { tono: Tono; color: string; solido: string; franja: string; fondo: string; corto: string }> = {
  Disponible: { tono: 'exito', color: '#10b981', solido: 'bg-emerald-500 text-white', franja: 'bg-emerald-500', fondo: 'from-emerald-50 to-emerald-100/60', corto: 'Disponible' },
  'En proceso de entrega': { tono: 'aviso', color: '#f59e0b', solido: 'bg-amber-500 text-white', franja: 'bg-amber-500', fondo: 'from-amber-50 to-amber-100/60', corto: 'Por entregar' },
  Asignado: { tono: 'info', color: '#2563eb', solido: 'bg-blue-600 text-white', franja: 'bg-blue-600', fondo: 'from-blue-50 to-blue-100/60', corto: 'Asignado' },
  'En proceso de recepción': { tono: 'violeta', color: '#7c3aed', solido: 'bg-violet-600 text-white', franja: 'bg-violet-600', fondo: 'from-violet-50 to-violet-100/60', corto: 'Por recibir' },
  Taller: { tono: 'peligro', color: '#dc2626', solido: 'bg-red-600 text-white', franja: 'bg-red-600', fondo: 'from-red-50 to-red-100/60', corto: 'Taller' },
}
export const estadoUI = (e: string) => ESTADO_UI[e] ?? ESTADO_UI.Disponible
