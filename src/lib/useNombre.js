import { useAuth } from './AuthProvider'

const capital = (t) => t.charAt(0).toUpperCase() + t.slice(1)

// Nombre para mostrar: el de la cuenta de Google o, si no hay, el del correo (alejandro.duenas -> Alejandro).
export function useNombre() {
  const { session, profile } = useAuth()
  const meta = session?.user?.user_metadata || {}
  const correo = profile?.email || session?.user?.email || ''
  return { nombre: meta.full_name || meta.name || capital(correo.split('@')[0].split('.')[0] || ''), correo }
}
