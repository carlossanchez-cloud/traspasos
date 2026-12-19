import type { Rol } from '@/server/db/schema'

// Mapa de la app: modulos del menu principal y sus pantallas. El menu lateral, el menu principal y los permisos de
// las rutas salen de aqui.
export type Pantalla = { href: string; titulo: string; icono: string; soloAdmin?: boolean; contador?: 'pendientes'; enConstruccion?: boolean; texto?: string }
export type Modulo = { id: string; href: string; titulo: string; icono: string; texto: string; soloAdmin?: boolean; enConstruccion?: boolean; pantallas: Pantalla[] }

export const MODULOS: Modulo[] = [
  {
    id: 'sustitutos', href: '/sustitutos', titulo: 'Sustitutos', icono: 'Car',
    texto: 'Flota de vehículos sustitutos: mapa, solicitudes, asignaciones, actas e informes.',
    pantallas: [
      { href: '/sustitutos', titulo: 'Flota', icono: 'Car' },
      { href: '/sustitutos/mapa', titulo: 'Mapa', icono: 'Map' },
      { href: '/sustitutos/solicitar', titulo: 'Solicitar', icono: 'ClipboardPlus' },
      { href: '/sustitutos/asignaciones', titulo: 'Asignaciones', icono: 'ClipboardCheck', soloAdmin: true, contador: 'pendientes' },
      { href: '/sustitutos/actas', titulo: 'Actas', icono: 'FileSignature' },
      { href: '/sustitutos/informes', titulo: 'Informes', icono: 'ChartColumn' },
      { href: '/sustitutos/gastos', titulo: 'Gastos', icono: 'Receipt' },
    ],
  },
  {
    id: 'inventario', href: '/inventario', titulo: 'Inventario', icono: 'Boxes',
    texto: 'Activos recuperados en venta o recolocación: parte técnica y comercial.',
    pantallas: [
      { href: '/inventario', titulo: 'Resumen', icono: 'LayoutDashboard' },
      { href: '/inventario/tecnico', titulo: 'Técnico', icono: 'Wrench' },
      { href: '/inventario/comercial', titulo: 'Comercial', icono: 'Handshake' },
    ],
  },
  {
    id: 'gestion-flota', href: '/gestion-flota', titulo: 'Gestión de flota', icono: 'Gauge', soloAdmin: true,
    texto: 'Mantenimiento, kilometraje adicional, costos de repuestos, documentos, rentabilidad y KPIs.',
    pantallas: [
      { href: '/gestion-flota/mantenimiento', titulo: 'Gestión de mantenimiento', icono: 'Wrench', enConstruccion: true, texto: 'Mantenimientos de la flota: cuándo toca, qué se hizo, dónde y cuánto costó.' },
      { href: '/gestion-flota/kilometraje-adicional', titulo: 'Cobro por kilometraje adicional', icono: 'Gauge', enConstruccion: true, texto: 'Kilómetros recorridos por encima de lo pactado en el contrato y lo que se le cobra al cliente.' },
      { href: '/gestion-flota/costos-repuestos', titulo: 'Costos de repuestos', icono: 'Tag', enConstruccion: true, texto: 'Guía de precios: busca un repuesto por vehículo y mira cuánto se ha pagado y dónde.' },
      { href: '/gestion-flota/gestion-documental', titulo: 'Gestión documental', icono: 'FileText', enConstruccion: true, texto: 'Documentos de cada vehículo en un solo lugar.' },
      { href: '/gestion-flota/rentabilidad', titulo: 'Rentabilidad por vehículo', icono: 'TrendingUp', enConstruccion: true, texto: 'Lo que deja cada vehículo: ingresos frente a sus costos.' },
      { href: '/gestion-flota/kpis', titulo: 'KPIs de flota', icono: 'ChartColumn', enConstruccion: true, texto: 'Todas las métricas de la flota en un solo lugar, también por gestor de flota.' },
    ],
  },
  {
    id: 'operaciones', href: '/operaciones', titulo: 'Operaciones', icono: 'ClipboardList', enConstruccion: true,
    texto: 'Inspecciones de activos nuevos: actas de entrega y recibido.',
    pantallas: [
      { href: '/operaciones/inspecciones-activos-nuevos', titulo: 'Inspecciones activos nuevos', icono: 'ClipboardList', enConstruccion: true, texto: 'Actas de entrega y recibido de los activos nuevos: estado, fotos y firmas de cada inspección.' },
    ],
  },
  {
    id: 'recobros', href: '/recobros', titulo: 'Recobros', icono: 'FileText', enConstruccion: true,
    texto: 'Informes de recobro con su historial: buscar, filtrar, corregir y guardar cada versión sin sobrescribir la anterior.',
    pantallas: [],
  },
]

export const ADMIN: Pantalla = { href: '/admin', titulo: 'Administrador', icono: 'Shield', soloAdmin: true }

export const moduloDe = (path: string) => MODULOS.find((m) => path === m.href || path.startsWith(m.href + '/')) ?? null
export const puedeVer = (rol: Rol, x: { soloAdmin?: boolean }) => !x.soloAdmin || rol === 'admin'
