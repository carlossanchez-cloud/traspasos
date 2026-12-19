// Next llama a register() una vez al arrancar el servidor. En la imagen Docker (MIGRAR_AL_INICIAR=1) aplica las
// migraciones de drizzle/ antes de atender pedidos; en desarrollo se usa `npm run db:migrate`.
export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs' && process.env.MIGRAR_AL_INICIAR === '1') {
    const { migrarAlIniciar } = await import('./server/db/migrar-al-iniciar')
    await migrarAlIniciar()
  }
}
