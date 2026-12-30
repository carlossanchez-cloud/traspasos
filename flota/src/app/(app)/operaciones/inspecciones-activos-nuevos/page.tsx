import { exigirUsuario } from '@/server/auth/sesion'
import { listarInspecciones } from '@/server/servicios/inspecciones'
import { plano } from '@/lib/plano'
import { InspeccionesVista } from './vista'

export const metadata = { title: 'Inspecciones activos nuevos' }

export default async function PaginaInspecciones({ searchParams }: { searchParams: Promise<{ ver?: string; enviar?: string }> }) {
  const u = await exigirUsuario()
  const { ver, enviar } = await searchParams
  return <InspeccionesVista inspecciones={plano(await listarInspecciones())} rol={u.rol} verId={ver ?? null} abrirEnviar={enviar === '1'} />
}
