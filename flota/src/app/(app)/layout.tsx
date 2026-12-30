import { count, eq } from 'drizzle-orm'
import { redirect } from 'next/navigation'
import { Marco } from '@/components/marco'
import { cerrarSesion, exigirUsuario } from '@/server/auth/sesion'
import { db } from '@/server/db'
import { solicitudes } from '@/server/db/schema'

// Todas las pantallas con sesion pasan por aqui: sin sesion, al login.
export default async function LayoutApp({ children }: { children: React.ReactNode }) {
  const u = await exigirUsuario()
  const [{ n }] = u.rol === 'admin'
    ? await db.select({ n: count() }).from(solicitudes).where(eq(solicitudes.estado, 'Pendiente'))
    : [{ n: 0 }]
  async function salir() {
    'use server'
    await cerrarSesion()
    redirect('/login')
  }
  return <Marco usuario={{ email: u.email, nombre: u.nombre, rol: u.rol }} pendientes={n} salir={salir}>{children}</Marco>
}
