import { exigirUsuario } from '@/server/auth/sesion'
import { inspeccionPorId } from '@/server/servicios/inspecciones'
import { FormularioInspeccion } from './formulario'

export const metadata = { title: 'Nueva inspección' }

export default async function PaginaNuevaInspeccion({ searchParams }: { searchParams: Promise<{ tipo?: string; de?: string }> }) {
  await exigirUsuario('admin', 'gestor')
  const { tipo, de } = await searchParams
  // "Recibir" desde una entrega: arranca con los datos del activo y del cliente.
  const base = de ? await inspeccionPorId(de) : null
  const inicial = base ? { activo: base.activo, descripcion_activo: base.descripcion_activo, categoria: base.categoria, cliente: base.cliente, contrato: base.contrato, ciudad: base.ciudad, direccion: base.direccion } : {}
  return <FormularioInspeccion tipo={tipo === 'Recibido' ? 'Recibido' : 'Entrega'} inicial={inicial} />
}
