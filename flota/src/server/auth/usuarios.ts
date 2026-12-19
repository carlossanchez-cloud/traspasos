import 'server-only'
import { eq } from 'drizzle-orm'
import { db } from '@/server/db'
import { usuarios, type Rol } from '@/server/db/schema'

// Correos que entran como Administrador general la primera vez (los demas @rentandes.com entran como Lector y un
// administrador les cambia el rol). Se puede ajustar con ADMIN_EMAILS (separados por coma).
const ADMINS = (process.env.ADMIN_EMAILS ?? 'carlos.sanchez@rentandes.com,alejandro.duenas@rentandes.com')
  .split(',').map((e) => e.trim().toLowerCase()).filter(Boolean)

export const DOMINIO = '@rentandes.com'

export async function usuarioPorCorreo(email: string, nombre?: string | null, rolInicial?: Rol) {
  const correo = email.trim().toLowerCase()
  const [existente] = await db.select().from(usuarios).where(eq(usuarios.email, correo)).limit(1)
  if (existente) return existente
  const [nuevo] = await db.insert(usuarios).values({
    email: correo, nombre: nombre ?? null, rol: rolInicial ?? (ADMINS.includes(correo) ? 'admin' : 'lector'),
  }).returning()
  return nuevo
}
