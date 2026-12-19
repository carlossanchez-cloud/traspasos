import { count } from 'drizzle-orm'
import { exigirUsuario } from '@/server/auth/sesion'
import { db } from '@/server/db'
import { vehiculos } from '@/server/db/schema'
import { listarCiudades } from '@/server/servicios/vehiculos'
import { listarUsuarios } from '@/server/servicios/usuarios'
import { plano } from '@/lib/plano'
import { AdminVista } from './vista'

export const metadata = { title: 'Administrador' }

export default async function PaginaAdmin() {
  const u = await exigirUsuario('admin')
  const [ciudades, usuarios, porCiudad] = await Promise.all([
    listarCiudades(), listarUsuarios(),
    db.select({ ciudad: vehiculos.ciudad, n: count() }).from(vehiculos).groupBy(vehiculos.ciudad),
  ])
  return <AdminVista yo={u.id} ciudades={ciudades} usuarios={plano(usuarios)} vehiculosPorCiudad={Object.fromEntries(porCiudad.map((c) => [c.ciudad, c.n]))} />
}
