import 'server-only'
import { Google } from 'arctic'

export const googleConfigurado = () => Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET)

export const google = () => new Google(
  process.env.GOOGLE_CLIENT_ID!, process.env.GOOGLE_CLIENT_SECRET!,
  `${process.env.APP_URL ?? 'http://localhost:3000'}/api/auth/google/callback`,
)
