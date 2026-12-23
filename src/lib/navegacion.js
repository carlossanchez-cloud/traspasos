// Módulos de la app y sus pantallas, en un solo lugar: los usan el menú lateral (components/Marco.jsx) y las
// tarjetas del menú principal. `icono` = nombre en components/Icono.jsx. `corto` = nombre en las tarjetas.
// `inicio` = el módulo tiene una página de inicio propia (se muestra como "Inicio" en el menú lateral).
import { TIPOS_RECOBRO } from './recobros.js'

export const MODULOS = [
  {
    id: 'sustitutos', to: '/sustitutos', titulo: 'Sustitutos', icono: 'flota', texto: 'Vehículos sustitutos para los clientes',
    pantallas: [
      { to: '/sustitutos', titulo: 'Flota', icono: 'flota', end: true, tambien: ['/flota'] },
      { to: '/mapa', titulo: 'Mapa', icono: 'mapa' },
      { to: '/solicitudes', titulo: 'Solicitar', icono: 'solicitar' },
      { to: '/asignaciones', titulo: 'Asignaciones', icono: 'asignaciones', soloAdmin: true, contador: 'solicitudes' },
      { to: '/actas', titulo: 'Actas', icono: 'actas', contador: 'actas' },
      { to: '/informes', titulo: 'Informes', icono: 'informes' },
      { to: '/gastos', titulo: 'Gastos', icono: 'gastos' },
    ],
  },
  {
    id: 'inventario', to: '/inventario', titulo: 'Inventario', icono: 'inventario', texto: 'Activos recuperados para venta o recolocación',
    pantallas: [
      { to: '/inventario', titulo: 'Resumen', icono: 'resumen', end: true },
      { to: '/inventario/tecnico', titulo: 'Técnico', icono: 'tecnico' },
      { to: '/inventario/comercial', titulo: 'Comercial', icono: 'comercial' },
    ],
  },
  {
    id: 'gestion-flota', to: '/gestion-flota', titulo: 'Gestión de flota', icono: 'gestion-flota', texto: 'Mantenimiento, documentos y costos',
    soloAdmin: true, inicio: true,
    pantallas: [
      { to: '/gestion-flota/mantenimiento', titulo: 'Gestión de mantenimiento', corto: 'Mantenimiento', icono: 'mantenimiento' },
      { to: '/gestion-flota/kilometraje-adicional', titulo: 'Cobro por kilometraje adicional', corto: 'Km adicional', icono: 'kilometraje' },
      { to: '/gestion-flota/costos-repuestos', titulo: 'Costos de repuestos', corto: 'Repuestos', icono: 'repuestos' },
      { to: '/gestion-flota/gestion-documental', titulo: 'Gestión documental', corto: 'Documentos', icono: 'documental' },
      { to: '/gestion-flota/rentabilidad', titulo: 'Rentabilidad por vehículo', corto: 'Rentabilidad', icono: 'rentabilidad' },
      { to: '/gestion-flota/kpis', titulo: 'KPIs de flota', corto: 'KPIs', icono: 'kpis' },
    ],
  },
  {
    id: 'operaciones', to: '/operaciones', titulo: 'Operaciones', icono: 'operaciones', texto: 'Inspecciones de activos nuevos',
    pronto: true, inicio: true,
    pantallas: [{ to: '/operaciones/inspecciones-activos-nuevos', titulo: 'Inspecciones activos nuevos', icono: 'inspecciones' }],
  },
  {
    id: 'recobros', to: '/recobros', titulo: 'Recobros', icono: 'recobros', texto: 'Informes de recobro a clientes',
    pronto: true, inicio: true,
    pantallas: TIPOS_RECOBRO.map(({ to, titulo, corto, icono }) => ({ to, titulo, corto, icono })),
  },
]

export const ADMIN = { id: 'admin', to: '/admin', titulo: 'Administrador', icono: 'admin', texto: 'Ciudades, usuarios y roles', pantallas: [] }

export const moduloPorId = (id) => (id === 'admin' ? ADMIN : MODULOS.find((m) => m.id === id))

// ¿La pantalla `p` es la que está abierta en `ruta`?
export function pantallaActiva(p, ruta) {
  const dentro = (base) => ruta === base || ruta.startsWith(base + '/')
  return ruta === p.to || (!p.end && dentro(p.to)) || (p.tambien || []).some(dentro)
}
