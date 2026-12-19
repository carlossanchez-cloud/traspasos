// Esquema de la base de datos (Postgres, con Drizzle). Las columnas tienen los mismos nombres que en el proyecto
// de Supabase (supabase/steps/ de la app anterior) para que los datos reales se puedan pasar con un script.
// Las reglas que antes vivian en triggers y RLS (consecutivo, ciclo entrega -> recibido, estados del vehiculo,
// permisos por rol) viven ahora en src/server/servicios/, dentro de transacciones.
import { sql } from 'drizzle-orm'
import {
  bigint, boolean, date, index, integer, jsonb, numeric, pgTable, text, timestamp, uniqueIndex, uuid,
} from 'drizzle-orm/pg-core'

const creado = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
const id = () => uuid('id').primaryKey().defaultRandom()

export const ROLES = ['admin', 'gestor', 'lector'] as const
export type Rol = (typeof ROLES)[number]

export const usuarios = pgTable('usuarios', {
  id: id(),
  email: text('email').notNull().unique(),
  nombre: text('nombre'),
  rol: text('rol').$type<Rol>().notNull().default('lector'),
  created_at: creado(),
})

export const sesiones = pgTable('sesiones', {
  id: text('id').primaryKey(), // sha256 del token de la cookie
  usuario_id: uuid('usuario_id').notNull().references(() => usuarios.id, { onDelete: 'cascade' }),
  expira_en: timestamp('expira_en', { withTimezone: true }).notNull(),
})

export const ciudades = pgTable('ciudades', { nombre: text('nombre').primaryKey() })

export const ESTADOS_VEHICULO = ['Disponible', 'En proceso de entrega', 'Asignado', 'En proceso de recepción', 'Taller'] as const
export type EstadoVehiculo = (typeof ESTADOS_VEHICULO)[number]
export const TIPOS_VEHICULO = ['Automóvil', 'Camioneta', 'Pickup'] as const
export const NIVELES_COMBUSTIBLE = ['Lleno', '3/4', '1/2', '1/4', 'Reserva'] as const

export const vehiculos = pgTable('vehiculos', {
  id: id(),
  placa: text('placa').notNull().unique(),
  modelo: text('modelo').notNull(),
  tipo_vehiculo: text('tipo_vehiculo').notNull().default('Automóvil'),
  ciudad: text('ciudad').notNull().references(() => ciudades.nombre, { onUpdate: 'cascade' }),
  estado: text('estado').$type<EstadoVehiculo>().notNull().default('Disponible'),
  fecha_estado: date('fecha_estado').notNull().default(sql`current_date`),
  cliente: text('cliente'),
  admin_flota: text('admin_flota'),
  fecha_inicio: date('fecha_inicio'),
  fecha_fin: date('fecha_fin'),
  novedades_asignacion: text('novedades_asignacion'),
  placa_sustituida: text('placa_sustituida'),
  soat: date('soat'),
  rtm: date('rtm'),
  seguro_activo: boolean('seguro_activo').notNull().default(true),
  aseguradora: text('aseguradora'),
  nivel_combustible: text('nivel_combustible').notNull().default('Lleno'),
  km_actual: integer('km_actual').notNull().default(0),
  km_ultimo_mto: integer('km_ultimo_mto').notNull().default(0),
  frecuencia_mto: integer('frecuencia_mto').notNull().default(10000),
  mto_detalle: jsonb('mto_detalle'),
  observaciones: text('observaciones'),
  nombre_ubicacion: text('nombre_ubicacion'),
  ubicacion: text('ubicacion'),
  foto_path: text('foto_path'),
  created_at: creado(),
  updated_at: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

export const historial = pgTable('historial', {
  id: id(),
  placa: text('placa').notNull(),
  tipo: text('tipo').notNull(), // Asignado | Taller
  cliente: text('cliente'),
  admin_flota: text('admin_flota'),
  fecha_inicio: date('fecha_inicio').notNull().default(sql`current_date`),
  fecha_fin: date('fecha_fin'),
  fecha_devolucion_real: date('fecha_devolucion_real'),
  novedades_asignacion: text('novedades_asignacion'),
  novedades_retorno: text('novedades_retorno'),
  placa_sustituida: text('placa_sustituida'),
  km_inicio: integer('km_inicio'),
  km_fin: integer('km_fin'),
  created_at: creado(),
}, (t) => [index('historial_placa').on(t.placa)])

export type EstadoSolicitud = 'Pendiente' | 'Resuelta' | 'Cancelada'

export const solicitudes = pgTable('solicitudes', {
  id: id(),
  placa_contrato: text('placa_contrato').notNull(),
  tipo_vehiculo: text('tipo_vehiculo').notNull().default('Automóvil'),
  ciudad: text('ciudad').notNull().references(() => ciudades.nombre, { onUpdate: 'cascade' }),
  admin_flota: text('admin_flota').notNull(),
  cliente_empresa: text('cliente_empresa').notNull(),
  fecha_inicio: date('fecha_inicio').notNull(),
  fecha_fin: date('fecha_fin'),
  observaciones: text('observaciones'),
  estado: text('estado').$type<EstadoSolicitud>().notNull().default('Pendiente'),
  vehiculo_asignado_placa: text('vehiculo_asignado_placa'),
  vehiculo_al_asignar: jsonb('vehiculo_al_asignar'),
  tercerizado: boolean('tercerizado').notNull().default(false),
  proveedor_tercerizado: text('proveedor_tercerizado'),
  tarifa_diaria_tercerizado: numeric('tarifa_diaria_tercerizado', { precision: 14, scale: 2, mode: 'number' }),
  resuelta_por: uuid('resuelta_por').references(() => usuarios.id),
  resuelta_at: timestamp('resuelta_at', { withTimezone: true }),
  cancelada_por: uuid('cancelada_por').references(() => usuarios.id),
  cancelada_at: timestamp('cancelada_at', { withTimezone: true }),
  motivo_cancelacion: text('motivo_cancelacion'),
  creada_por: uuid('creada_por').references(() => usuarios.id),
  created_at: creado(),
})

export type TipoActa = 'Entrega' | 'Recibido'

export const actas = pgTable('actas', {
  id: id(),
  consecutivo: bigint('consecutivo', { mode: 'number' }).generatedByDefaultAsIdentity(),
  tipo: text('tipo').$type<TipoActa>().notNull(),
  placa: text('placa').notNull(),
  acta_entrega_id: uuid('acta_entrega_id'),
  fecha: date('fecha').notNull().default(sql`current_date`),
  cliente: text('cliente'),
  conductor: text('conductor'),
  kilometraje: integer('kilometraje'),
  nivel_combustible: text('nivel_combustible'),
  checklist: jsonb('checklist'),
  observaciones: text('observaciones'),
  fotos_urls: text('fotos_urls').array().notNull().default(sql`'{}'`),
  firma_url: text('firma_url'),
  // Firma del cliente desde el enlace publico.
  bloqueada: boolean('bloqueada').notNull().default(false),
  nombre_cliente: text('nombre_cliente'),
  observaciones_cliente: text('observaciones_cliente'),
  fotos_urls_cliente: text('fotos_urls_cliente').array().notNull().default(sql`'{}'`),
  firma_cliente_url: text('firma_cliente_url'),
  firmada_en: timestamp('firmada_en', { withTimezone: true }),
  // Eliminacion (no se borra: queda marcada).
  eliminada_en: timestamp('eliminada_en', { withTimezone: true }),
  eliminada_por_email: text('eliminada_por_email'),
  motivo_eliminacion: text('motivo_eliminacion'),
  creada_por: uuid('creada_por').references(() => usuarios.id),
  created_at: creado(),
}, (t) => [
  uniqueIndex('actas_consecutivo_unico').on(t.consecutivo),
  // Cada entrega se cierra con un solo recibido (sin contar los eliminados).
  uniqueIndex('actas_un_recibido_por_entrega').on(t.acta_entrega_id).where(sql`acta_entrega_id is not null and eliminada_en is null`),
  index('actas_placa').on(t.placa),
])

export const vehiculo_estados = pgTable('vehiculo_estados', {
  id: id(),
  placa: text('placa').notNull(),
  checklist: jsonb('checklist').notNull(),
  fotos: text('fotos').array().notNull().default(sql`'{}'`),
  observaciones: text('observaciones'),
  creado_por: uuid('creado_por').references(() => usuarios.id),
  creado_por_email: text('creado_por_email'),
  created_at: creado(),
}, (t) => [index('vehiculo_estados_placa').on(t.placa, t.created_at)])

// ---- Inventario ----
export const inv_activos = pgTable('inv_activos', {
  id: text('id').primaryKey(),
  categoria: text('categoria').notNull(),
  tipo: text('tipo'),
  marca: text('marca'),
  linea: text('linea'),
  clase: text('clase'),
  tipo_servicio: text('tipo_servicio'),
  modelo: integer('modelo'),
  created_at: creado(),
})

const n = (c: string) => numeric(c, { mode: 'number' })
export const inv_ingresos = pgTable('inv_ingresos', {
  id: id(),
  activo_id: text('activo_id').notNull().references(() => inv_activos.id),
  en_inventario: boolean('en_inventario').notNull().default(true),
  situacion: text('situacion').notNull(),
  origen: text('origen'),
  fecha_recuperado: date('fecha_recuperado'),
  fecha_ingreso: date('fecha_ingreso').notNull(),
  fecha_solicitud_avaluo: date('fecha_solicitud_avaluo'),
  km_hr: n('km_hr'),
  ciudad: text('ciudad'),
  parqueadero: text('parqueadero'),
  direccion: text('direccion'),
  proyecto_cliente: text('proyecto_cliente'),
  ultimo_contrato: text('ultimo_contrato'),
  administrador_flota: text('administrador_flota'),
  doc_fotos: text('doc_fotos'),
  doc_video: text('doc_video'),
  doc_avaluo: text('doc_avaluo'),
  doc_acta_valor: text('doc_acta_valor'),
  doc_tarjeta: text('doc_tarjeta'),
  doc_improntas: text('doc_improntas'),
  reclamacion_siniestros: text('reclamacion_siniestros'),
  fecha_ultima_acta_valor: date('fecha_ultima_acta_valor'),
  tiempo_reparacion: n('tiempo_reparacion'),
  link_carpeta: text('link_carpeta'),
  pag_web: text('pag_web'),
  costo_reparaciones: n('costo_reparaciones'),
  costo_recolocar: n('costo_recolocar'),
  valor_venta_propuesto: n('valor_venta_propuesto'),
  calificacion: n('calificacion'),
  detalle_reparaciones: text('detalle_reparaciones'),
  valor_vpn: n('valor_vpn'),
  nivel_combustible: n('nivel_combustible'),
  fecha_revision_combustible: date('fecha_revision_combustible'),
  vence_soat: date('vence_soat'),
  vence_rtm: date('vence_rtm'),
  observaciones_estado: text('observaciones_estado'),
  fecha_salida: date('fecha_salida'),
  valor_vendido: n('valor_vendido'),
  vendido_por: text('vendido_por'),
  fuente_venta: text('fuente_venta'),
  traspaso_a: text('traspaso_a'),
  facturado_a: text('facturado_a'),
  notas_venta: text('notas_venta'),
  actualizado_por: uuid('actualizado_por').references(() => usuarios.id),
  updated_at: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  created_at: creado(),
}, (t) => [
  index('inv_ingresos_activo').on(t.activo_id),
  // Un activo solo puede tener un ingreso abierto (en inventario) a la vez.
  uniqueIndex('inv_un_ingreso_abierto').on(t.activo_id).where(sql`en_inventario`),
])

export const inv_ofertas = pgTable('inv_ofertas', {
  id: id(),
  ingreso_id: uuid('ingreso_id').notNull().references(() => inv_ingresos.id, { onDelete: 'cascade' }),
  fecha: date('fecha').notNull().default(sql`current_date`),
  ofertante: text('ofertante').notNull(),
  valor: n('valor').notNull(),
  fuente: text('fuente'),
  estado: text('estado').notNull().default('EN COMITÉ'),
  notas: text('notas'),
  creada_por: uuid('creada_por').references(() => usuarios.id),
  created_at: creado(),
})

// ---- Gestión de flota ----
export const TIPOS_MANTENIMIENTO = ['Preventivo', 'Correctivo'] as const
export const mantenimientos = pgTable('mantenimientos', {
  id: id(),
  placa: text('placa').notNull(),
  fecha: date('fecha').notNull(),
  km: integer('km').notNull(),
  tipo: text('tipo').notNull().default('Preventivo'),
  items: text('items').array().notNull().default(sql`'{}'`), // claves de MTO_ITEMS que se cambiaron
  taller: text('taller'),
  ciudad: text('ciudad'),
  costo_mano_obra: numeric('costo_mano_obra', { mode: 'number' }),
  descripcion: text('descripcion'),
  factura: text('factura'), // clave del archivo
  creado_por: uuid('creado_por').references(() => usuarios.id),
  created_at: creado(),
}, (t) => [index('mantenimientos_placa').on(t.placa, t.fecha)])

// Guía de precios: cada repuesto comprado (suelto o dentro de un mantenimiento).
export const repuestos = pgTable('repuestos', {
  id: id(),
  mantenimiento_id: uuid('mantenimiento_id').references(() => mantenimientos.id, { onDelete: 'cascade' }),
  placa: text('placa'),
  referencia_vehiculo: text('referencia_vehiculo'),
  fecha: date('fecha').notNull(),
  repuesto: text('repuesto').notNull(),
  marca: text('marca'),
  proveedor: text('proveedor'),
  ciudad: text('ciudad'),
  cantidad: numeric('cantidad', { mode: 'number' }).notNull().default(1),
  valor_unitario: numeric('valor_unitario', { mode: 'number' }).notNull(),
  creado_por: uuid('creado_por').references(() => usuarios.id),
  created_at: creado(),
}, (t) => [index('repuestos_nombre').on(t.repuesto)])

export const TIPOS_DOCUMENTO = ['SOAT', 'Revisión técnico-mecánica', 'Póliza', 'Tarjeta de propiedad', 'Impuesto', 'Factura', 'Contrato', 'Otro'] as const
export const documentos_vehiculo = pgTable('documentos_vehiculo', {
  id: id(),
  placa: text('placa').notNull(),
  tipo: text('tipo').notNull(),
  nombre: text('nombre').notNull(),
  archivo: text('archivo').notNull(),
  vence: date('vence'),
  notas: text('notas'),
  subido_por: uuid('subido_por').references(() => usuarios.id),
  subido_por_email: text('subido_por_email'),
  eliminado_en: timestamp('eliminado_en', { withTimezone: true }),
  created_at: creado(),
}, (t) => [index('documentos_placa').on(t.placa)])

// Parámetros editables por el administrador (tarifas, km permitidos…).
export const parametros = pgTable('parametros', {
  clave: text('clave').primaryKey(),
  valor: jsonb('valor').notNull(),
  updated_at: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

// ---- Operaciones: inspecciones de activos nuevos (entrega y recibido, con firma del cliente) ----
export const inspecciones = pgTable('inspecciones', {
  id: id(),
  consecutivo: bigint('consecutivo', { mode: 'number' }).generatedByDefaultAsIdentity(),
  tipo: text('tipo').$type<TipoActa>().notNull(),
  activo: text('activo').notNull(), // placa o serie
  descripcion_activo: text('descripcion_activo'),
  categoria: text('categoria'),
  cliente: text('cliente').notNull(),
  contrato: text('contrato'),
  ciudad: text('ciudad'),
  direccion: text('direccion'),
  fecha: date('fecha').notNull().default(sql`current_date`),
  km_horas: integer('km_horas'),
  nivel_combustible: text('nivel_combustible'),
  checklist: jsonb('checklist'),
  observaciones: text('observaciones'),
  fotos: text('fotos').array().notNull().default(sql`'{}'`),
  firma_url: text('firma_url'),
  bloqueada: boolean('bloqueada').notNull().default(false),
  nombre_cliente: text('nombre_cliente'),
  observaciones_cliente: text('observaciones_cliente'),
  firma_cliente_url: text('firma_cliente_url'),
  firmada_en: timestamp('firmada_en', { withTimezone: true }),
  eliminada_en: timestamp('eliminada_en', { withTimezone: true }),
  creada_por: uuid('creada_por').references(() => usuarios.id),
  creada_por_email: text('creada_por_email'),
  created_at: creado(),
}, (t) => [uniqueIndex('inspecciones_consecutivo').on(t.consecutivo), index('inspecciones_activo').on(t.activo)])

// ---- Recobros: cada informe guarda todas sus versiones (nunca se sobrescribe) ----
export const ESTADOS_RECOBRO = ['Borrador', 'Enviado al cliente', 'En gestión', 'Pagado', 'Anulado'] as const
export const recobros = pgTable('recobros', {
  id: id(),
  consecutivo: bigint('consecutivo', { mode: 'number' }).generatedByDefaultAsIdentity(),
  version_actual: integer('version_actual').notNull().default(1),
  // Copia de la última versión (para buscar y filtrar sin abrir el historial).
  cliente: text('cliente').notNull(),
  placa: text('placa'),
  tipo: text('tipo').notNull(),
  estado: text('estado').notNull().default('Borrador'),
  total: numeric('total', { mode: 'number' }).notNull().default(0),
  fecha: date('fecha').notNull(),
  responsable: text('responsable'),
  creado_por: uuid('creado_por').references(() => usuarios.id),
  updated_at: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  created_at: creado(),
}, (t) => [uniqueIndex('recobros_consecutivo').on(t.consecutivo)])

export const recobro_versiones = pgTable('recobro_versiones', {
  id: id(),
  recobro_id: uuid('recobro_id').notNull().references(() => recobros.id, { onDelete: 'cascade' }),
  version: integer('version').notNull(),
  datos: jsonb('datos').notNull(), // todo el informe: cliente, placa, contrato, items, observaciones…
  nota: text('nota'), // qué se corrigió
  creado_por: uuid('creado_por').references(() => usuarios.id),
  creado_por_email: text('creado_por_email'),
  created_at: creado(),
}, (t) => [uniqueIndex('recobro_version_unica').on(t.recobro_id, t.version)])

export type Vehiculo = typeof vehiculos.$inferSelect
export type Solicitud = typeof solicitudes.$inferSelect
export type Acta = typeof actas.$inferSelect
export type Usuario = typeof usuarios.$inferSelect
export type Historial = typeof historial.$inferSelect
export type VehiculoEstado = typeof vehiculo_estados.$inferSelect
export type InvActivo = typeof inv_activos.$inferSelect
export type InvIngreso = typeof inv_ingresos.$inferSelect
export type InvOferta = typeof inv_ofertas.$inferSelect
export type Mantenimiento = typeof mantenimientos.$inferSelect
export type Repuesto = typeof repuestos.$inferSelect
export type DocumentoVehiculo = typeof documentos_vehiculo.$inferSelect
export type Inspeccion = typeof inspecciones.$inferSelect
export type Recobro = typeof recobros.$inferSelect
