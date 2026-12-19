// Las filas de la base traen fechas (Date). Para pasarlas a componentes del navegador y usar la logica de dominio
// (que compara created_at como texto) se convierten a texto ISO.
export type Plano<T> = { [K in keyof T]: T[K] extends Date ? string : T[K] extends Date | null ? string | null : T[K] }
export const plano = <T,>(x: T): T extends (infer U)[] ? Plano<U>[] : Plano<T> => JSON.parse(JSON.stringify(x))
