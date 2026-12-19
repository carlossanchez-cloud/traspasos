import { exigirUsuario } from '@/server/auth/sesion'
import { listarVehiculos } from '@/server/servicios/vehiculos'
import { listarDocumentos } from '@/server/servicios/gestion-flota'
import { plano } from '@/lib/plano'
import { DocumentalVista } from './vista'

export const metadata = { title: 'Gestión documental' }

export default async function PaginaDocumental() {
  await exigirUsuario('admin')
  const [vehiculos, documentos] = await Promise.all([listarVehiculos(), listarDocumentos()])
  return <DocumentalVista vehiculos={vehiculos.map((v) => ({ placa: v.placa, modelo: v.modelo, ciudad: v.ciudad, soat: v.soat, rtm: v.rtm, aseguradora: v.aseguradora, seguro_activo: v.seguro_activo }))} documentos={plano(documentos)} />
}
