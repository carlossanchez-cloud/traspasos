import { asc, eq } from 'drizzle-orm'
import { db } from '@/server/db'
import { ROLES, usuarios, type Rol, type Usuario } from '@/server/db/schema'
import { falla } from '@/server/accion'

export const listarUsuarios = () => db.select().from(usuarios).orderBy(asc(usuarios.email))

// Solo el admin cambia roles, y nunca el suyo (para no quedarse sin acceso de administrador). El rol se lee de la
// base en cada pedido, así que el cambio aplica de inmediato.
export async function cambiarRol(quien: Usuario, id: string, rol: Rol) {
  if (!ROLES.includes(rol)) falla('Rol no válido.')
  if (id === quien.id) falla('No puedes cambiar tu propio rol.')
  const r = await db.update(usuarios).set({ rol }).where(eq(usuarios.id, id)).returning({ email: usuarios.email })
  if (!r.length) falla('El usuario no existe.')
  return r[0].email
}
