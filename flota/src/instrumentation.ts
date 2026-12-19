// Next llama a register() una vez al arrancar el servidor.
// - En la imagen Docker (MIGRAR_AL_INICIAR=1): aplica las migraciones antes de atender pedidos.
// - En `npm run dev`: además carga los datos de prueba si la base está vacía (sin detener la app si falla).
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return
  if (process.env.MIGRAR_AL_INICIAR === '1') {
    const { migrarAlIniciar } = await import('./server/db/migrar-al-iniciar')
    await migrarAlIniciar()
  } else if (process.env.NODE_ENV !== 'production') {
    const { prepararBaseDesarrollo } = await import('./server/db/migrar-al-iniciar')
    await prepararBaseDesarrollo()
  }
}
