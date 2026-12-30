// URL para mostrar una foto o firma guardada (clave de src/server/archivos.ts) dentro de la app, con sesion.
export const urlArchivo = (clave?: string | null) =>
  (clave ? `/api/archivos/${clave.split('/').map(encodeURIComponent).join('/')}` : '')

// Lo mismo para el cliente sin sesion, desde el enlace publico de su acta.
export const urlArchivoPublico = (actaId: string, clave?: string | null) =>
  (clave ? `/api/publico/actas/${actaId}/archivo?k=${encodeURIComponent(clave)}` : '')

export const urlArchivoInspeccion = (id: string, clave?: string | null) =>
  (clave ? `/api/publico/inspecciones/${id}/archivo?k=${encodeURIComponent(clave)}` : '')
