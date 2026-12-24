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

test('adivina sistema y actividad', () => {
  assert.equal(adivinarSistema('Disco de embrague'), 'Transmisión')
  assert.equal(adivinarSistema('Filtro de cabina'), 'Aire Acondicionado')
  assert.equal(adivinarSistema('Terminal de dirección'), 'Dirección')
  assert.equal(adivinarSistema('Algo sin pistas'), 'Carrocería')
  assert.equal(adivinarActividad('Repuesto original'), 'Repuestos')
})
