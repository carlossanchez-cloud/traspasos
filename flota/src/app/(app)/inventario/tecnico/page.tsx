import { exigirUsuario } from '@/server/auth/sesion'
import { listarInventario } from '@/server/servicios/inventario'
import { plano } from '@/lib/plano'
import { TecnicoVista } from './vista'

export const metadata = { title: 'Inventario · Técnico' }

export default async function PaginaTecnico() {
  const u = await exigirUsuario()
  const { activos, ingresos } = await listarInventario()
  return <TecnicoVista activos={plano(activos)} ingresos={plano(ingresos)} esAdmin={u.rol === 'admin'} />
}
