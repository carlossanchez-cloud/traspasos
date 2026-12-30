import { exigirUsuario } from '@/server/auth/sesion'
import { listarInventario } from '@/server/servicios/inventario'
import { plano } from '@/lib/plano'
import { ResumenInventario } from './vista'

export const metadata = { title: 'Inventario' }

export default async function PaginaInventario() {
  await exigirUsuario()
  const { ingresos } = await listarInventario()
  return <ResumenInventario ingresos={plano(ingresos)} />
}
