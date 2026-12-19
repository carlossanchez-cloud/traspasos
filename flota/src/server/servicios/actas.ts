import 'server-only'
import { desc, isNull } from 'drizzle-orm'
import { db } from '@/server/db'
import { actas } from '@/server/db/schema'

export const listarActasActivas = () => db.select().from(actas).where(isNull(actas.eliminada_en)).orderBy(desc(actas.created_at))
