import { exigirUsuario } from '@/server/auth/sesion'
import { listarInventario } from '@/server/servicios/inventario'
import { plano } from '@/lib/plano'
import { ComercialVista } from './vista'

export const metadata = { title: 'Inventario · Comercial' }

export default async function PaginaComercial() {
  const u = await exigirUsuario()
  const { ingresos } = await listarInventario()
  return <ComercialVista ingresos={plano(ingresos)} esAdmin={u.rol === 'admin'} />
}
