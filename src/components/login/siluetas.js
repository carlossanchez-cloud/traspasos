// Siluetas de perfil para el fondo del inicio de sesión: vehículos livianos, pesados y maquinaria, y el horizonte
// (puerto, ciudad, obra y cordillera). Se dibujan en decímetros con la y hacia arriba desde el piso, mirando a la
// derecha, y aquí se convierten a coordenadas SVG (la y hacia abajo).

const f = (n) => Math.round(n * 100) / 100

// Contorno cerrado. Un punto { rueda: x, r, R, y } corta el guardabarros: arco de radio R sobre la rueda de radio r
// centrada en x, a la altura y del borde inferior (se recorre de adelante hacia atrás).
function perfil(alto, puntos) {
  return puntos.map((p, i) => {
    const c = i ? 'L' : 'M'
    if (p.rueda === undefined) return `${c}${f(p[0])} ${f(alto - p[1])}`
    const { rueda: x, r, R, y } = p
    const dx = Math.sqrt(R * R - (y - r) ** 2)
    return `${c}${f(x + dx)} ${f(alto - y)}A${R} ${R} 0 ${y < r ? 1 : 0} 0 ${f(x - dx)} ${f(alto - y)}`
  }).join('') + 'Z'
}

// Rectángulo (x1, y1) - (x2, y2) con esquinas redondeadas.
function caja(alto, x1, y1, x2, y2, r = 0) {
  const [t, b] = [alto - y2, alto - y1]
  if (!r) return `M${f(x1)} ${f(t)}H${f(x2)}V${f(b)}H${f(x1)}Z`
  return `M${f(x1 + r)} ${f(t)}H${f(x2 - r)}A${r} ${r} 0 0 1 ${f(x2)} ${f(t + r)}V${f(b - r)}A${r} ${r} 0 0 1 ${f(x2 - r)} ${f(b)}` +
    `H${f(x1 + r)}A${r} ${r} 0 0 1 ${f(x1)} ${f(b - r)}V${f(t + r)}A${r} ${r} 0 0 1 ${f(x1 + r)} ${f(t)}Z`
}

// Línea abierta (para brazos, cilindros y estructuras), con su grosor.
const linea = (alto, puntos, w) => ({ d: 'M' + puntos.map(([x, y]) => `${f(x)} ${f(alto - y)}`).join('L'), w })

// Arma un vehículo. `ruedas`: [x, radio]; `luces`: faro delantero y luz trasera [x, y].
function vehiculo({ ancho, alto, cuerpo, vidrios = [], trazos = [], ruedas = [], frente, atras, brazo }) {
  const P = (pts) => perfil(alto, pts)
  const conv = (lista) => lista.map((x) => (typeof x === 'function' ? x(alto) : Array.isArray(x) ? P(x) : x))
  return {
    ancho, alto,
    cuerpo: conv(cuerpo), vidrios: conv(vidrios), trazos: trazos.map((t) => t(alto)),
    ruedas: ruedas.map(([x, r]) => ({ x, y: alto - r, r })),
    frente: frente && [frente[0], alto - frente[1]], atras: atras && [atras[0], alto - atras[1]],
    brazo: brazo && { pivote: [brazo.pivote[0], alto - brazo.pivote[1]], cuerpo: conv(brazo.cuerpo || []), trazos: brazo.trazos.map((t) => t(alto)) },
  }
}
const C = (...a) => (alto) => caja(alto, ...a)
const L = (pts, w) => (alto) => linea(alto, pts, w)

export const sedan = vehiculo({
  ancho: 46.2, alto: 15,
  cuerpo: [[[0.6, 4.6], [0.2, 7.2], [0.4, 9.4], [1.6, 10.4], [9.5, 10.8], [13.8, 13.9], [16.5, 14.6], [25.5, 14.6], [27.5, 14], [33, 10.9],
    [42, 10.1], [44.6, 9.2], [45.6, 7.6], [45.7, 5.6], [45, 4.6], { rueda: 37.4, r: 3.2, R: 3.75, y: 4.4 }, { rueda: 9, r: 3.2, R: 3.75, y: 4.4 }, [1.2, 4.4]]],
  vidrios: [[[10.6, 10.9], [14.2, 13.6], [16.6, 14], [20.4, 14], [20.4, 10.9]], [[21.2, 10.9], [21.2, 14], [25.3, 14], [27.2, 13.5], [31.6, 10.9]]],
  ruedas: [[9, 3.2], [37.4, 3.2]], frente: [45.2, 8.4], atras: [0.4, 8.8],
})

export const suv = vehiculo({
  ancho: 46.2, alto: 17.6,
  cuerpo: [[[0.6, 5], [0.2, 8], [0.4, 11.2], [1.4, 15.4], [2.6, 16.6], [5, 17], [26.8, 17], [28.6, 16.4], [34.8, 12.2], [42.6, 11.2], [44.8, 10.2],
    [45.7, 8.4], [45.8, 6], [45, 5], { rueda: 37.6, r: 3.6, R: 4.2, y: 4.8 }, { rueda: 9.2, r: 3.6, R: 4.2, y: 4.8 }, [1.2, 4.8]], C(6, 16.8, 24, 17.5, 0.2)],
  vidrios: [[[3.2, 11.8], [4.2, 15.4], [9.6, 15.6], [9.6, 11.8]], [[10.4, 11.8], [10.4, 15.6], [19.6, 15.7], [19.6, 11.8]],
    [[20.4, 11.8], [20.4, 15.7], [27, 15.7], [28.4, 15.2], [32.6, 11.9]]],
  ruedas: [[9.2, 3.6], [37.6, 3.6]], frente: [45.2, 9.4], atras: [0.4, 10.4],
})

export const pickup = vehiculo({
  ancho: 53.2, alto: 18.8,
  cuerpo: [[[0.6, 5.2], [0.2, 8], [0.3, 11.8], [0.9, 12.4], [19.6, 12.4], [20.4, 13], [21.4, 17.6], [22.8, 18.5], [33.4, 18.5], [34.8, 18],
    [40.6, 13.4], [49.8, 12.6], [51.9, 11.6], [52.8, 9.8], [53, 6.6], [52.2, 5.2], { rueda: 42.6, r: 3.9, R: 4.55, y: 4.9 },
    { rueda: 10.6, r: 3.9, R: 4.55, y: 4.9 }, [1.4, 4.9]]],
  vidrios: [[[22, 13.4], [22.6, 17.2], [27.4, 17.3], [27.4, 13.4]], [[28.2, 13.4], [28.2, 17.3], [33.2, 17.3], [34.4, 16.9], [38.6, 13.5]]],
  ruedas: [[10.6, 3.9], [42.6, 3.9]], frente: [52.4, 10.2], atras: [0.4, 11],
})

// Camión con furgón (tipo NPR)
export const furgon = vehiculo({
  ancho: 68.8, alto: 31.2,
  cuerpo: [C(0, 10, 48, 31, 0.6), C(2, 7.4, 62, 10.2),
    [[48.8, 6], [48.8, 25], [49.6, 26.2], [63.4, 26.2], [65, 25.4], [67.6, 18], [68.4, 16.6], [68.6, 8.4], [68, 6], { rueda: 57.5, r: 4.2, R: 4.9, y: 6 }, [50, 6]],
    C(9, 7, 20, 9.6, 0.6)],
  vidrios: [[[52.4, 16.8], [52.4, 24], [62.8, 24], [64.2, 23.4], [65.8, 17]]],
  ruedas: [[14.5, 4.4], [57.5, 4.2]], frente: [68.2, 10], atras: [0.2, 11.4],
})

export const volqueta = vehiculo({
  ancho: 84, alto: 35.6,
  cuerpo: [[[2, 12.6], [0, 29.6], [0.8, 30.4], [52, 30.4], [52.6, 31.6], [55.8, 31.6], [55.8, 29.4], [53, 27.8], [52.8, 12.6]],
    C(1, 8.4, 80, 12.6),
    [[55, 8.4], [55, 29], [55.8, 29.8], [64.6, 29.8], [65.6, 29.2], [69, 23], [78.6, 21.8], [80.6, 20.6], [81.2, 10.6], [83.6, 10.6], [83.8, 7],
      [80.4, 6.6], { rueda: 72.5, r: 5, R: 5.8, y: 7 }, [56, 7]],
    C(57, 5, 66, 9, 1.4), C(54, 24, 54.9, 35.4, 0.3)],
  vidrios: [[[56.6, 22], [56.6, 28.4], [64, 28.4], [65, 27.8], [67.6, 22.6]]],
  ruedas: [[14, 5], [26, 5], [72.5, 5]], frente: [81, 16], atras: [0.8, 13.6],
})

// Tractomula con contenedor de 40 pies
export const tractomula = vehiculo({
  ancho: 166.2, alto: 42.6,
  cuerpo: [C(0, 13.6, 122, 39.6, 0.4), C(2, 10.2, 121, 13.8), C(3, 5.6, 6, 10.4), C(92, 2, 93.6, 10.4), C(90.8, 1.2, 94.8, 2.4, 0.3),
    C(104, 8.8, 162, 12.6),
    [[125, 12.4], [125, 36], [126.4, 37.6], [137.6, 37.6], [138.4, 36.8], [138.4, 35], [146.6, 35], [148, 34.2], [151, 27.2], [152, 26.6],
      [162, 25], [163.6, 23.8], [164.2, 12.4], [166, 12], [166, 7.4], [162.4, 7], { rueda: 156, r: 5, R: 5.9, y: 7 }, [146, 7], [146, 12.4]],
    C(134, 6, 146, 11.6, 2.2), C(138.6, 30, 139.8, 42.4, 0.4), C(150, 16, 152.4, 24, 1), C(151.6, 24, 152.4, 31, 0.3)],
  vidrios: [[[140, 26], [140, 33.6], [146.2, 33.6], [147.2, 33], [149.6, 27.2], [149.6, 26]], C(128, 30, 134, 33, 0.6)],
  ruedas: [[16, 5], [28, 5], [40, 5], [112, 5.2], [124.5, 5.2], [156, 5]], frente: [164, 15], atras: [2.2, 12],
})

// Retroexcavadora: cargador adelante, brazo recogido atrás
export const retro = vehiculo({
  ancho: 77, alto: 39,
  cuerpo: [[[18, 8.6], [18, 19], [24, 21], [44.6, 21], [46, 20.4], [60, 19.2], [62.6, 17.4], [63, 10.6], [61.4, 9.6], { rueda: 55, r: 5.6, R: 6.6, y: 9.6 },
    { rueda: 30, r: 8, R: 9, y: 9.6 }, [18, 9.6]],
  [[24.6, 21], [25, 37], [24.2, 37.6], [24.2, 38.8], [45.4, 38.8], [45.4, 37.6], [44, 37], [43.2, 21]],
  C(48, 20, 49, 29, 0.3), C(14.6, 10, 18.6, 18, 0.6), C(9.8, 0.6, 14, 2, 0.3),
  [[63, 3], [74.6, 3], [76.8, 5], [76, 14.6], [72, 16.2], [66.6, 13.6], [64.4, 9]],
  [[0.6, 10.2], [5.6, 10.6], [6, 15.8], [2.4, 17], [0, 14]]],
  vidrios: [[[26.4, 24], [26.8, 36.2], [34, 36.2], [34, 24]], [[35, 24], [35, 36.2], [42.2, 36.2], [41.6, 24]]],
  trazos: [L([[40, 24], [50, 22], [66, 11]], 2.6), L([[46, 16], [56, 18]], 1.2), L([[18, 12], [12, 2]], 1.8),
    L([[16, 14], [14, 26], [9, 36]], 3.2), L([[9, 36], [3, 15]], 2.4), L([[18, 20], [12, 32]], 1.2)],
  ruedas: [[30, 8], [55, 5.6]], frente: [62.6, 15], atras: [18.2, 16],
})

// Excavadora de orugas. El brazo y el balde van aparte para poder moverlos.
export const excavadora = vehiculo({
  ancho: 87.6, alto: 48.6,
  cuerpo: [C(4, 0, 50, 9.6, 4.8), C(16, 9.4, 38, 11.2),
    [[1.6, 11], [0.4, 12.6], [0.4, 20], [2.4, 21.8], [40.6, 21.8], [41.4, 20.6], [41.4, 11]],
    [[4, 21.6], [4.6, 23.4], [22.4, 23.4], [23.4, 21.6]], C(12, 23, 13, 26.4, 0.3),
    [[27, 21.6], [27, 34.4], [28, 35.2], [36.6, 35.2], [37.8, 34.6], [40.4, 22.6], [40.4, 21.6]]],
  vidrios: [[[28.6, 24], [28.6, 33.6], [36.2, 33.6], [37.2, 33], [38.8, 24]], C(5.6, 1.6, 48.4, 8, 3.2)],
  trazos: [L([[40, 18], [50, 36], [60, 43.5], [69, 41]], 5), L([[38, 13], [52, 33]], 1.8)],
  brazo: {
    pivote: [69, 41],
    trazos: [L([[69, 41], [80, 16]], 3.4), L([[61, 46.8], [72, 44]], 1.4)],
    cuerpo: [[[77.4, 17.6], [84.2, 17.2], [87.2, 10.6], [86.6, 5.2], [83.4, 1.2], [80, 0.4], [79, 2], [81.8, 4], [83, 8.2], [81, 12.6], [77.4, 13.6]]],
  },
})
// Rodillos de la oruga (sobre el vidrio de la oruga)
excavadora.rodillos = [10, 17, 24, 31, 38, 44].map((x) => ({ x, y: excavadora.alto - 4.8, r: 1.5 }))

// ---------- Horizonte: 1600 x 200, la y hacia arriba desde la base ----------
export const HORIZONTE = { ancho: 1600, alto: 200 }
const H = HORIZONTE.alto
const R = (x1, y1, x2, y2) => caja(H, x1, y1, x2, y2)
const Pg = (pts) => perfil(H, pts)

// Grúa pórtico de puerto (STS) en x0, a escala s. Devuelve rellenos, trazos, la luz de la punta y el spreader.
function gruaPuerto(x0, s) {
  const p = ([x, y]) => [x0 + x * s, y * s]
  const T = (pts, w) => linea(H, pts.map(p), w * s)
  const B = (x1, y1, x2, y2) => caja(H, ...p([x1, y1]), ...p([x2, y2]))
  return {
    rellenos: [B(22, 53, 70, 57), B(8, 58, 100, 61.5), B(50, 61.5, 64, 67), B(26, 0, 34, 2), B(56, 0, 64, 2)],
    trazos: [T([[30, 0], [30, 55]], 2.6), T([[60, 0], [60, 55]], 2.6), T([[30, 26], [60, 26]], 2.2), T([[30, 26], [60, 54]], 1.1),
      T([[60, 26], [30, 54]], 1.1), T([[40, 61], [46, 82], [56, 61]], 2.2), T([[46, 82], [98, 61.5]], 0.8), T([[46, 82], [76, 61.5]], 0.8),
      T([[46, 82], [12, 61.5]], 0.8)],
    luz: p([46, 83.5]),
    spreader: { cables: T([[84, 58], [84, 40]], 0.5), caja: B(79, 36, 89, 40), x: x0 + 84 * s },
  }
}
export const gruas = [gruaPuerto(400, 1.75), gruaPuerto(560, 1.6)]

// Buque portacontenedores detrás de las grúas
export const buque = [
  Pg([[380, 0], [770, 0], [792, 22], [372, 22], [372, 6]]),
  R(392, 22, 420, 62), R(388, 62, 424, 66), R(402, 66, 410, 78),
  ...[[430, 40], [470, 46], [510, 38], [550, 50], [590, 44], [630, 36], [670, 42], [710, 30], [745, 26]].map(([x, h]) => R(x, 22, x + 36, h)),
]

// Contenedores apilados en el muelle
export const contenedores = [[300, 3], [336, 2], [690, 2], [726, 3], [762, 1], [1420, 3], [1456, 4], [1492, 2], [1528, 3], [1564, 2]]
  .flatMap(([x, n]) => Array.from({ length: n }, (_, i) => R(x, i * 9, x + 34, i * 9 + 8.2)))

// Bodega con techo en diente de sierra
export const bodega = [Pg([[40, 0], [40, 30], ...[0, 1, 2, 3, 4, 5].flatMap((i) => [[40 + i * 40, 46], [80 + i * 40, 30]]), [280, 0]])]

// Ciudad: edificios con algunas ventanas encendidas
const edificios = [[820, 30, 70], [856, 22, 96], [884, 34, 58], [922, 26, 120], [954, 30, 84], [990, 24, 104], [1020, 34, 66], [1060, 22, 50]]
export const ciudad = edificios.map(([x, w, h]) => R(x, 0, x + w, h))
export const ventanas = edificios.flatMap(([x, w, h], i) =>
  Array.from({ length: Math.floor(h / 14) }, (_, k) => ({ x: x + 5 + ((i * 7 + k * 11) % (w - 10)), y: H - (10 + k * 14), d: (i * 1.7 + k * 0.9) % 6 })))

// Obra: edificio en construcción (estructura) y grúa torre
export const obra = {
  rellenos: [R(1100, 0, 1104, 92), R(1176, 0, 1180, 92), R(1138, 0, 1142, 92), ...[0, 1, 2, 3, 4].map((i) => R(1098, 16 + i * 19, 1182, 19 + i * 19)),
    Pg([[1236, 0], [1262, 18], [1290, 25], [1352, 26], [1384, 16], [1398, 8], [1420, 0]])],
  torre: {
    rellenos: [R(1214, 0, 1220, 168), R(1150, 168, 1290, 172), R(1150, 162, 1166, 168), R(1220, 158, 1232, 168)],
    trazos: [linea(H, [[1217, 168], [1217, 184]], 2.4), linea(H, [[1217, 184], [1150, 172]], 0.7), linea(H, [[1217, 184], [1288, 172]], 0.7),
      ...Array.from({ length: 14 }, (_, i) => linea(H, [[1214, i * 12], [1220, i * 12 + 12]], 0.8))],
    luz: [1217, 186], carro: { x: 1250, cables: linea(H, [[1250, 168], [1250, 128]], 0.5), carga: R(1240, 120, 1260, 128) },
  },
}

// Cordillera: picos y valles alternos que se van subdividiendo con desplazamientos cada vez menores (así se ven
// las crestas naturales). Determinista: con la misma semilla siempre sale igual. `base` y `altura` en fracción del alto.
export function cordillera(ancho, alto, semilla, base = 0.1, altura = 0.6, picos = 9) {
  let s = semilla * 7919 + 13
  const azar = () => (s = (s * 16807) % 2147483647) / 2147483647
  let h = Array.from({ length: picos }, (_, i) => (i % 2 ? 0.15 + azar() * 0.35 : 0.55 + azar() * 0.45))
  let amp = 0.32
  for (let n = 0; n < 6; n++) {
    h = h.flatMap((v, i) => (i < h.length - 1 ? [v, (v + h[i + 1]) / 2 + (azar() - 0.5) * amp] : [v]))
    amp *= 0.55
  }
  const paso = ancho / (h.length - 1)
  const pts = h.map((v, i) => `${f(i * paso)} ${f(alto * (1 - base - Math.max(0, v) * altura))}`)
  return `M0 ${alto}L${pts.join('L')}L${ancho} ${alto}Z`
}
