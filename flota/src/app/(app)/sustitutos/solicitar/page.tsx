import { exigirUsuario } from '@/server/auth/sesion'
import { listarCiudades } from '@/server/servicios/vehiculos'
import { FormularioSolicitud } from './formulario'

export const metadata = { title: 'Solicitar sustituto' }

export default async function PaginaSolicitar() {
  const u = await exigirUsuario()
  return <FormularioSolicitud ciudades={await listarCiudades()} puedeEnviar={u.rol !== 'lector'} esAdmin={u.rol === 'admin'} />
}
