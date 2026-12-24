import test from 'node:test'
import assert from 'node:assert/strict'
import {
  parseNum, nuevaLinea, netoLinea, totales, totalesDe, adicDesdeDcto, presentacionCliente, lineasIncluidas,
  modeloInforme, csvInforme, nombreArchivo, lineaDesdeFila, leerCotizacionSinIA, adivinarSistema, adivinarActividad,
  VALOR_HORA_GESTOR, COP,
} from './recobroCorrectivo.js'

test('parseNum entiende los formatos colombianos', () => {
  assert.equal(parseNum('300000'), 300000)
  assert.equal(parseNum('$ 85.000'), 85000)
  assert.equal(parseNum('106.814 km'), 106814)
  assert.equal(parseNum('1.234.567,5'), 1234567.5)
  assert.equal(parseNum('12,5'), 12.5)
  assert.equal(parseNum('1,234,567'), 1234567)
  assert.equal(parseNum(''), 0)
  assert.equal(parseNum('abc'), 0)
  assert.equal(parseNum(7), 7)
})

test('neto normal: precio × cant × (1 − dcto) × (1 + adic) × prorrateo (ejemplo del generador: 315.000)', () => {
  const l = { ...nuevaLinea(), precio: '300000', cantidad: '1', adic: '5' }
  assert.equal(netoLinea(l), 315000)
  const conDcto = { ...l, dcto: '20', adic: '15', prorr: '50' }
  assert.equal(Math.round(netoLinea(conDcto)), Math.round(300000 * 0.8 * 1.15 * 0.5))
})

test('prorrateo vacío cuenta como 100 %', () => {
  assert.equal(netoLinea({ ...nuevaLinea(), precio: '1000', prorr: '' }), 1000)
})

test('servicio adicional: (precio × cant + horas × $30.251) × (1 + dificultad), sin dcto/adic/prorrateo', () => {
  assert.equal(VALOR_HORA_GESTOR, 30251)
  const l = { ...nuevaLinea(), precio: '100000', cantidad: '2', dcto: '50', adic: '10', prorr: '20', servAdic: true, horas: '3', dificultad: 35 }
  assert.equal(netoLinea(l), (200000 + 3 * 30251) * 1.35)
})

test('totales: administración 10 % e IVA 19 % (ejemplo del generador)', () => {
  const t = totales(315000)
  assert.equal(t.admin, 31500)
  assert.equal(t.antes, 346500)
  assert.equal(Math.round(t.iva), 65835)
  assert.equal(Math.round(t.total), 412335)
  assert.equal(COP(t.total), '$412.335')
})

test('solo cuentan las líneas marcadas', () => {
  const a = { ...nuevaLinea(), incluir: true, precio: '300000', adic: '5' }
  const b = { ...nuevaLinea(), incluir: false, precio: '999999' }
  assert.equal(Math.round(totalesDe([a, b]).total), 412335)
  assert.equal(lineasIncluidas([a, b]).length, 1)
})

test('con descuento, el adicional sugerido es descuento − 5', () => {
  assert.equal(adicDesdeDcto('20'), '15')
  assert.equal(adicDesdeDcto('3'), '0')
  assert.equal(adicDesdeDcto('0'), null)
  assert.equal(adicDesdeDcto('12,5'), '7.5')
})

test('al cliente no se le muestra el adicional: queda dentro del precio o del descuento', () => {
  // Sin descuento y con 5 % adicional: el precio sube y el descuento queda en 0.
  const sube = presentacionCliente({ precio: 300000, cant: 1, prorr: 100, neto: 315000 })
  assert.equal(sube.precio, 315000)
  assert.equal(sube.dcto, 0)
  // Descuento 20 % y adicional 15 %: se ve un descuento del 8 % sobre el precio original.
  const neto = 300000 * 0.8 * 1.15
  const baja = presentacionCliente({ precio: 300000, cant: 1, prorr: 100, neto })
  assert.equal(baja.precio, 300000)
  assert.equal(Math.round(baja.dcto * 100) / 100, 8)
})

test('modelo del informe y CSV', () => {
  const estado = {
    fDilig: '2026-12-24', fOcurr: '2026-12-20', placa: 'abc123', cliente: 'Cliente S.A.S', proveedor: 'Taller X', tipo: 'CORRECTIVO',
    kmAplica: true, km: '106.814', lineas: [{ ...nuevaLinea(), incluir: true, descripcion: 'arreglo bomper', precio: '300000', adic: '5' }],
  }
  const m = modeloInforme(estado)
  assert.equal(m.placa, 'ABC123')
  assert.equal(m.dilig, '24/12/2026')
  assert.equal(m.gCargo, 'Administrador de flota')
  assert.equal(Math.round(m.total), 412335)
  assert.equal(nombreArchivo(m, 'pdf'), 'Informe_recobro_ABC123.pdf')
  const csv = csvInforme(m)
  assert.ok(csv.startsWith('\uFEFF'))
  assert.match(csv, /"arreglo bomper";"Mo";"1";"315000";"0%";"315000";"100%";"315000"/)
  assert.match(csv, /"Valor total";"412335"/)
  assert.equal(modeloInforme({ ...estado, kmAplica: false }).km, '')
})

test('lectura sin IA: fila con cantidad, valor unitario y total', () => {
  const l = lineaDesdeFila('1  Servicio / Cambio de pastillas de freno delanteras  2  85.000  170.000')
  assert.equal(l.descripcion, 'Cambio de pastillas de freno delanteras')
  assert.equal(l.cantidad, 2)
  assert.equal(l.precio, 85000)
  assert.equal(l.sistema, 'Frenos')
  assert.equal(l.actividad, 'Mano de obra')
})

test('lectura sin IA: deduce la cantidad del total cuando no viene', () => {
  const l = lineaDesdeFila('Producto / Filtro de aceite  $ 32.000  $ 96.000')
  assert.equal(l.cantidad, 3)
  assert.equal(l.precio, 32000)
  assert.equal(l.sistema, 'Motor')
  assert.equal(l.actividad, 'Insumo')
})

test('lectura sin IA: ignora subtotales, IVA y encabezados', () => {
  assert.equal(lineaDesdeFila('Subtotal  1.250.000'), null)
  assert.equal(lineaDesdeFila('IVA 19%  237.500'), null)
  assert.equal(lineaDesdeFila('Descripción  Cant  Valor unitario  Total'), null)
  assert.equal(lineaDesdeFila('TOTAL  1.487.500'), null)
})

test('lectura sin IA: cotización completa con placa y kilometraje', () => {
  const texto = ['TALLER EJEMPLO S.A.S', 'Placa: FRT-482  Kilometraje: 106.814', 'Descripción  Cant  Valor unitario  Total',
    'Servicio / Alineación y balanceo  1  120.000  120.000', 'Producto / Bombillo stop trasero  2  18.500  37.000', 'Subtotal  157.000'].join('\n')
  const r = leerCotizacionSinIA(texto)
  assert.equal(r.cabecera.placa, 'FRT482')
  assert.equal(r.cabecera.kilometraje, '106.814')
  assert.equal(r.lineas.length, 2)
  assert.equal(r.lineas[0].sistema, 'Llantas')
  assert.equal(r.lineas[1].sistema, 'Eléctrico')
})

// Columnas típicas de las facturas: la columna del IVA (19) no puede quedar como cantidad, y el precio va sin IVA.
const cp = (fila) => { const l = lineaDesdeFila(fila); return l && [l.cantidad, l.precio] }

test('lectura sin IA: la columna % IVA (19) no se toma como cantidad', () => {
  // Cant | Vr. unitario | % IVA | Vr. IVA | Vr. total
  assert.deepEqual(cp('Pastillas de freno delanteras  2  120.000  19  45.600  285.600'), [2, 120000])
  assert.deepEqual(cp('Cambio de aceite  1  85.000  19  16.150  101.150'), [1, 85000])
  // Con decimales y el IVA al final
  assert.deepEqual(cp('Aceite 5W30 sintético  4,00  45.000,00  19,00  180.000,00'), [4, 45000])
  // IVA con signo %
  assert.deepEqual(cp('Revisión sistema eléctrico  1  60.000  19%  60.000'), [1, 60000])
  // Sin columna de cantidad: solo valor unitario, % IVA y total
  assert.deepEqual(cp('Escaneo computarizado  70.000  19  83.300'), [1, 70000])
  // Código y n.º de ítem antes de la descripción
  assert.deepEqual(cp('3  RF-2231  Amortiguador delantero  UND  2  210.000  420.000  19  79.800  499.800'), [2, 210000])
})

test('lectura sin IA: una cantidad de 5 no se confunde con el IVA del 5 %', () => {
  assert.deepEqual(cp('Refrigerante  5  12.000  60.000'), [5, 12000])
})

test('lectura sin IA: descuento del taller en la fila → precio neto sin IVA', () => {
  // Cant | Vr. unitario | % Dcto | Vr. dcto | Subtotal | IVA | Total
  assert.deepEqual(cp('Disco de freno  2  120.000  10  24.000  216.000  41.040  257.040'), [2, 108000])
})

test('lectura sin IA: si los precios traen el IVA incluido, se les quita', () => {
  const texto = ['Descripción  Cant  Valor  Total', 'Filtro de aceite  1  35.700  35.700', 'Mano de obra cambio de aceite  1  59.500  59.500',
    'Subtotal  80.000', 'IVA 19%  15.200', 'Total  95.200'].join('\n')
  const r = leerCotizacionSinIA(texto)
  assert.equal(r.ivaIncluido, true)
  assert.deepEqual(r.lineas.map((l) => l.precio), [30000, 50000])
})

test('lectura sin IA: precios ya sin IVA se dejan como vienen', () => {
  const texto = ['Filtro de aceite  1  30.000  19  5.700  35.700', 'Mano de obra cambio de aceite  1  50.000  19  9.500  59.500',
    'Subtotal  80.000', 'IVA  15.200', 'Total  95.200'].join('\n')
  const r = leerCotizacionSinIA(texto)
  assert.equal(r.ivaIncluido, false)
  assert.deepEqual(r.lineas.map((l) => [l.cantidad, l.precio]), [[1, 30000], [1, 50000]])
})

test('lectura sin IA: solo la tabla de ítems, no el NIT ni los datos del taller o del cliente', () => {
  const texto = ['AUTOSERVICIO EL PROGRESO S.A.S', 'TALLER  SAS  900.123.456', 'NIT  900.123.456  -7', 'Calle 10 # 20-30  Tel  601 3456789',
    'Cliente: RENTANDES  830.000.000', 'Placa: FRT482', 'Factura electrónica de venta  FE  1.234',
    'Item  Descripción  Cant  Vr. Unitario  % IVA  Total', '1  Pastillas de freno delanteras  2  120.000  19  285.600',
    '2  Mano de obra cambio de pastillas  1  80.000  19  95.200', 'Subtotal  320.000', 'IVA  60.800', 'Total  380.800',
    'Son: trescientos ochenta mil ochocientos pesos', 'Consignar en Banco de Bogotá cuenta de ahorros  1.234.567',
    '--- Página 2 ---', 'Resolución DIAN 18764000001  del 2026  rango 1  5.000'].join('\n')
  const r = leerCotizacionSinIA(texto)
  assert.deepEqual(r.lineas.map((l) => [l.descripcion, l.cantidad, l.precio]),
    [['Pastillas de freno delanteras', 2, 120000], ['Mano de obra cambio de pastillas', 1, 80000]])
})

test('lectura sin IA: sin encabezado de tabla, solo filas cuyos números cuadran', () => {
  const texto = ['TALLER  SAS  900.123.456', 'Escaneo computarizado  1  70.000  70.000', 'Garantía de 30 días  2.000', 'Bombillo stop  2  9.000  18.000'].join('\n')
  assert.deepEqual(leerCotizacionSinIA(texto).lineas.map((l) => l.descripcion), ['Escaneo computarizado', 'Bombillo stop'])
  assert.equal(lineaDesdeFila('TALLER  SAS  900.123.456'), null)
  assert.equal(lineaDesdeFila('Servicios Automotrices  900.123.456'), null)
})

test('adivina sistema y actividad', () => {
  assert.equal(adivinarSistema('Disco de embrague'), 'Transmisión')
  assert.equal(adivinarSistema('Filtro de cabina'), 'Aire Acondicionado')
  assert.equal(adivinarSistema('Terminal de dirección'), 'Dirección')
  assert.equal(adivinarSistema('Algo sin pistas'), 'Carrocería')
  assert.equal(adivinarActividad('Repuesto original'), 'Repuestos')
})
