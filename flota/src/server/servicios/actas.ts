import 'server-only'
import { and, desc, eq, isNull } from 'drizzle-orm'
import { db } from '@/server/db'
import { actas } from '@/server/db/schema'

export const listarActasActivas = () => db.select().from(actas).where(isNull(actas.eliminada_en)).orderBy(desc(actas.created_at))
export const actasDePlaca = (placa: string) => db.select().from(actas).where(and(eq(actas.placa, placa), isNull(actas.eliminada_en))).orderBy(desc(actas.created_at))
