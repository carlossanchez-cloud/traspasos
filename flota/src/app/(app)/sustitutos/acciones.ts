'use server'
import { revalidatePath } from 'next/cache'
import { permitir } from '@/server/auth/sesion'
import { ejecutar, falla, leerForm } from '@/server/accion'
import { guardarArchivo } from '@/server/archivos'
import { crearVehiculo, editarVehiculo, eliminarVehiculo, revisarRecepcion } from '@/server/servicios/vehiculos'
import { asignarTercerizado, asignarVehiculo, cancelarSolicitud, crearSolicitud } from '@/server/servicios/solicitudes'

// Acciones del modulo Sustitutos. Cada una revisa el rol en el servidor (no basta con esconder el boton).
const refrescar = () => revalidatePath('/', 'layout')

export async function guardarVehiculoAccion(id: string | null, fd: FormData) {
  return ejecutar(async () => {
    await permitir('admin')
    const d: Record<string, any> = leerForm(fd)
    if (d.mto_detalle) { try { d.mto_detalle = JSON.parse(d.mto_detalle) } catch { falla('Mantenimiento con datos no válidos.') } }
    const foto = fd.get('foto')
    const placa = String(d.placa ?? '').toUpperCase().replace(/\s+/g, '') || 'sin-placa'
    const fotoPath = foto instanceof File && foto.size > 0 ? await guardarArchivo(`vehiculos/${placa}`, foto) : null
    if (id) await editarVehiculo(id, d, fotoPath)
    else await crearVehiculo(d, fotoPath)
    refrescar()
    return undefined
  })
}

export async function eliminarVehiculoAccion(id: string) {
  return ejecutar(async () => { await permitir('admin'); await eliminarVehiculo(id); refrescar(); return undefined })
}

export async function revisarRecepcionAccion(placa: string, destino: 'Disponible' | 'Taller', nota: string) {
  return ejecutar(async () => { await permitir('admin'); await revisarRecepcion(placa, destino, nota); refrescar(); return undefined })
}

export async function crearSolicitudAccion(fd: FormData) {
  return ejecutar(async () => { const u = await permitir('admin', 'gestor'); await crearSolicitud(leerForm(fd), u); refrescar(); return undefined })
}

export async function asignarVehiculoAccion(solicitudId: string, placa: string) {
  return ejecutar(async () => { const u = await permitir('admin'); await asignarVehiculo(solicitudId, placa, u); refrescar(); return undefined })
}

export async function asignarTercerizadoAccion(solicitudId: string, proveedor: string, tarifa: number) {
  return ejecutar(async () => { const u = await permitir('admin'); await asignarTercerizado(solicitudId, proveedor, Number(tarifa), u); refrescar(); return undefined })
}

export async function cancelarSolicitudAccion(solicitudId: string, motivo: string) {
  return ejecutar(async () => { const u = await permitir('admin'); await cancelarSolicitud(solicitudId, motivo, u); refrescar(); return undefined })
}
