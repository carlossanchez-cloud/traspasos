// Imagen de cada vehiculo en Flota: render del modelo (public/img/vehicles/fleet) por placa o, si la placa no esta
// en la lista, por el modelo registrado (p. ej. "JAC T8 2023 MT 4X4"); si tampoco, el render generico del tipo.
const R = (n: string) => `/img/vehicles/fleet/${n}.png`
const amarok = R('amarok'), kangoo = R('kangoo'), grandVitara = R('grand-vitara'), jacT8 = R('jac-t8')
const fordEscape = R('ford-escape'), captiva = R('captiva'), colorado = R('colorado'), oroch = R('oroch'), duster = R('duster')

export const FLEET_PHOTOS: Record<string, string> = {
  LHV915: amarok, LHV917: amarok, LQS678: amarok, LQS688: amarok, LQS690: amarok,
  LQL065: kangoo, LZL869: kangoo, LZL872: kangoo, LZL873: kangoo, LZL879: kangoo, LZL880: kangoo, LZL881: kangoo,
  NFZ931: grandVitara, NFV258: grandVitara, LHT164: grandVitara,
  LQT234: jacT8, LQT236: jacT8, LUY174: jacT8, LUY210: jacT8,
  LHV966: fordEscape, LUX232: captiva, LQS871: colorado, LQT877: oroch, LQW524: duster,
}

const POR_MODELO: [RegExp, string][] = [
  [/amarok/i, amarok], [/kangoo/i, kangoo], [/vitara/i, grandVitara], [/jac\s*t\s*8/i, jacT8],
  [/escape/i, fordEscape], [/captiva/i, captiva], [/colorado/i, colorado], [/oroch/i, oroch], [/duster/i, duster],
]

const GENERICO: Record<string, string> = {
  'Automóvil': '/img/vehicles/automovil.png', Camioneta: '/img/vehicles/camioneta.png', Pickup: '/img/vehicles/pickup.png',
}

export const renderDe = (v: { placa?: string | null; modelo?: string | null; tipo_vehiculo?: string | null }) =>
  FLEET_PHOTOS[v.placa?.toUpperCase() ?? '']
  ?? POR_MODELO.find(([p]) => p.test(v.modelo ?? ''))?.[1]
  ?? GENERICO[v.tipo_vehiculo ?? ''] ?? GENERICO['Automóvil']
