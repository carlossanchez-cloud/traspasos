// Recorrido completo del modulo Sustitutos con la base simulada (mock.mjs): cada paso queda PASA / FALLA, con
// captura de pantalla de los que fallan y los errores de JavaScript de la pagina.
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs'
import { jsPDF } from 'jspdf'
import { nuevaDB, instalar, firmaCliente } from './mock.mjs'

const dir = new URL('.', import.meta.url).pathname // aqui quedan las capturas de los pasos que fallan
const BASE = 'http://localhost:4173'
const FOTO = dir + 'foto.png'
const db = nuevaDB()
const res = []
const errores = []

const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' })
const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true })
const p = await ctx.newPage()
p.on('pageerror', (e) => errores.push(`JS: ${e.message}`))
p.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) errores.push(`consola: ${m.text().slice(0, 200)}`) })
p.on('popup', (pp) => pp.close().catch(() => {}))
await instalar(p, db)

let n = 0
async function paso(nombre, fn) {
  n++
  try { await fn(); res.push(['PASA', nombre]) } catch (e) {
    const t = await p.locator('.fixed.bottom-4 span').first().textContent({ timeout: 500 }).catch(() => '')
    res.push(['FALLA', nombre, e.message.split('\n')[0].slice(0, 220) + (t ? ` [aviso en pantalla: ${t}]` : '')])
    await p.screenshot({ path: `${dir}falla-${String(n).padStart(2, '0')}.png` }).catch(() => {})
    await p.keyboard.press('Escape').catch(() => {})
  }
}
const ok = (cond, msg) => { if (!cond) throw new Error(msg) }
const toast = async (re) => { await p.getByText(re).first().waitFor({ timeout: 6000 }) }
const ir = async (ruta) => { await p.goto(BASE + ruta); await p.waitForLoadState('networkidle') }
const veh = (placa) => db.vehicles.find((v) => v.placa === placa)
const tarjeta = (placa) => p.locator('div[role=button]').filter({ hasText: placa }).first()
const descarga = async (boton) => { const [d] = await Promise.all([p.waitForEvent('download', { timeout: 30000 }), boton.click()]); return d.suggestedFilename() }

// ================= FLOTA =================
await paso('Flota: carga con contadores y tarjetas', async () => {
  await ir('/sustitutos')
  await p.getByText('LHV966').first().waitFor()
  ok(await p.getByText('Total flota').isVisible(), 'no se ve Total flota')
  ok((await p.locator('div[role=button]').count()) === 4, 'no hay 4 tarjetas')
})
await paso('Flota: filtro por ciudad cambia contadores y tarjetas', async () => {
  await p.locator('select').filter({ hasText: 'Todas' }).selectOption('Bogotá')
  await p.getByText('Flota Bogotá').waitFor()
  ok((await p.locator('div[role=button]').count()) === 2, 'con Bogotá no quedan 2 tarjetas')
  await p.locator('select').filter({ hasText: 'Todas' }).selectOption('Todas')
})
await paso('Flota: filtro por estado', async () => {
  await p.locator('select').filter({ hasText: 'Todos' }).selectOption('Taller')
  ok((await p.locator('div[role=button]').count()) === 1, 'con Taller no queda 1 tarjeta')
  await p.locator('select').filter({ hasText: 'Todos' }).selectOption('Todos')
})
await paso('Flota: buscador por placa', async () => {
  await p.getByPlaceholder(/Buscar placa/).fill('lqs')
  ok((await p.locator('div[role=button]').count()) === 1, 'buscar "lqs" no deja 1 tarjeta')
  await p.getByPlaceholder(/Buscar placa/).fill('')
})
await paso('Flota: desplegables por ciudad y por tipo', async () => {
  await p.getByText(/Vehículos por ciudad/).click()
  await p.locator('details').getByText('Medellín').waitFor()
  await p.getByText(/Vehículos por tipo/).click()
})
await paso('Flota: Nuevo vehículo se guarda', async () => {
  await p.getByRole('button', { name: /Nuevo vehículo/ }).click()
  await p.getByLabel('Placa').fill('PRB123')
  await p.getByLabel('Modelo').fill('RENAULT DUSTER 1.3')
  await p.getByRole('dialog').getByLabel('Ciudad').selectOption('Pereira')
  await p.getByRole('button', { name: 'Guardar', exact: true }).click()
  await p.getByText('PRB123').first().waitFor()
  ok(veh('PRB123'), 'no se guardó en la base')
})
await paso('Flota: editar vehículo (cambiar a Taller) se guarda', async () => {
  await tarjeta('PRB123').click()
  await p.getByRole('dialog').getByLabel('Estado').selectOption('Taller')
  await p.getByRole('button', { name: 'Guardar', exact: true }).click()
  await p.waitForTimeout(800)
  ok(veh('PRB123').estado === 'Taller', `estado quedó ${veh('PRB123').estado}`)
})
await paso('Flota: Ver ficha abre la Ficha', async () => {
  await ir('/sustitutos')
  await tarjeta('LHV966').getByRole('link', { name: /Ver ficha/ }).click()
  await p.getByText('Fotos y estado actual').waitFor()
})
await paso('Ficha: Descargar PDF', async () => {
  const f = await descarga(p.getByRole('button', { name: /Descargar PDF/ }))
  ok(/Ficha_LHV966/.test(f), `archivo ${f}`)
})
await paso('Ficha: registrar estado actual (con novedad y foto)', async () => {
  await p.getByRole('button', { name: /Registrar estado actual/ }).click()
  await p.locator('input[type=file]:not([capture])').first().setInputFiles(FOTO)
  await p.getByRole('button', { name: /Detalle/ }).first().click()
  await p.getByText('Capó').locator('..').getByRole('button', { name: 'Regular' }).click()
  await p.getByPlaceholder('Observación...').first().fill('rayón leve')
  await p.getByRole('button', { name: /Guardar estado actual/ }).click()
  await p.getByText(/Detalles que tiene hoy \(1\)/).waitFor()
  const e = db.vehiculo_estados.at(-1)
  ok(e?.placa === 'LHV966' && e.fotos.length === 1, 'no se guardó el estado actual con su foto')
})

// ================= SOLICITAR =================
await paso('Solicitar: no deja enviar sin datos', async () => {
  await ir('/solicitudes')
  await p.getByRole('button', { name: /Enviar solicitud/ }).click()
  await toast(/Completa placa/)
})
await paso('Solicitar: aviso de pico y placa visible', async () => {
  await p.getByText(/pico y placa/).waitFor()
})
await paso('Solicitar: no deja enviar sin fecha de devolución', async () => {
  await p.getByLabel(/Placa de tu vehículo/).fill('abc123')
  await p.getByLabel('Administrador de flota').fill('Prueba')
  await p.getByLabel('Cliente').fill('Cliente E2E')
  await p.getByRole('button', { name: /Enviar solicitud/ }).click()
  await toast(/obligatorias/)
})
await paso('Solicitar: envía la solicitud y sube el número rojo', async () => {
  await p.getByLabel(/Fecha estimada de devolución/).fill('2026-12-31')
  await p.getByRole('button', { name: /Enviar solicitud/ }).click()
  await toast(/Solicitud enviada/)
  ok(db.solicitudes.some((s) => s.cliente_empresa === 'Cliente E2E' && s.placa_contrato === 'ABC123'), 'no quedó en la base (o la placa no quedó en mayúscula)')
  await p.getByRole('link', { name: /Asignaciones/ }).getByText('4').waitFor()
})

// ================= ASIGNACIONES =================
await paso('Asignaciones: pestañas y 4 pendientes', async () => {
  await ir('/asignaciones')
  await p.getByRole('button', { name: /Pendientes por asignar\s*4/ }).waitFor()
})
await paso('Asignaciones: Ver y asignar muestra la solicitud completa y días requeridos', async () => {
  await p.getByRole('listitem').filter({ hasText: /Bavaria/ }).getByRole('button', { name: /Ver y asignar/ }).click()
  await p.getByText('Días requeridos').waitFor()
  await p.getByText('Platón descubierto').last().waitFor()
})
await paso('Asignaciones: asignar LQS688 → En proceso de entrega', async () => {
  await p.getByRole('dialog').or(p.locator('.fixed.inset-0')).getByText('LQS688').click()
  await p.getByRole('button', { name: 'Confirmar asignación' }).click()
  await toast(/LQS688 asignado/)
  ok(veh('LQS688').estado === 'En proceso de entrega', `estado ${veh('LQS688').estado}`)
  // De una vez sale el número rojo junto a Actas en el menú: falta llenar el acta de entrega.
  await p.getByRole('link', { name: /^Actas/ }).first().getByText('1').waitFor()
})
await paso('Asignaciones: sin carros en la ciudad → arrendamiento tercerizado', async () => {
  await p.getByRole('listitem').filter({ hasText: /Colgate/ }).getByRole('button', { name: /Ver y asignar/ }).click()
  await p.getByRole('button', { name: /Arrendamiento tercerizado/ }).click()
  await p.getByPlaceholder('Ej.: Localiza, 4WD').fill('Localiza')
  await p.getByPlaceholder('Ej.: 180000').fill('180000')
  await p.getByText(/Costo estimado/).waitFor()
  await p.getByRole('button', { name: /Confirmar asignación tercerizada/ }).click()
  await toast(/tercerizado/)
  ok(db.solicitudes.find((s) => s.cliente_empresa === 'Colgate').tercerizado, 'no quedó tercerizada')
})
await paso('Asignaciones: sin carros en la ciudad → lista de disponibles en otras ciudades', async () => {
  await p.getByRole('listitem').filter({ hasText: /Comapan/ }).getByRole('button', { name: /Ver y asignar/ }).click()
  await p.getByRole('button', { name: /Asignar un vehículo disponible de otra ciudad \(1\)/ }).click()
  await p.getByText('Disponibles en otras ciudades').waitFor()
  await p.locator('label').filter({ hasText: 'LHV966' }).filter({ hasText: 'Bogotá' }).click()
  await p.getByText(/Hay que llevar LHV966 de Bogotá a Cali/).waitFor()
  await p.locator('div.rounded-xl').filter({ hasText: 'Disponibles en otras ciudades' }).last().getByRole('button', { name: 'Cerrar', exact: true }).click()
  await p.getByText('Disponibles en otras ciudades').waitFor({ state: 'detached' })
  await p.keyboard.press('Escape')
})
await paso('Asignaciones: cancelar una solicitud con motivo', async () => {
  await p.getByRole('listitem').filter({ hasText: /Comapan/ }).getByRole('button', { name: /Ver y asignar/ }).click()
  await p.getByRole('button', { name: 'Cancelar solicitud', exact: true }).click()
  await p.getByRole('button', { name: /Confirmar cancelación/ }).click()
  await toast(/motivo/)
  await p.getByPlaceholder(/ya no necesita/).fill('El cliente ya no lo necesita')
  await p.getByRole('button', { name: /Confirmar cancelación/ }).click()
  await toast(/cancelada/)
  ok(db.solicitudes.find((s) => s.cliente_empresa === 'Comapan').estado === 'Cancelada', 'no quedó cancelada')
})
await paso('Asignaciones: Completadas → Ver → compartir y Descargar PDF', async () => {
  await p.getByRole('button', { name: /Completadas/ }).click()
  await p.getByRole('listitem').filter({ hasText: /Bavaria/ }).getByRole('button', { name: 'Ver', exact: true }).click()
  await p.getByText('Vehículo asignado').first().waitFor()
  ok(await p.getByRole('link', { name: 'WhatsApp' }).isVisible(), 'no hay botón WhatsApp')
  const f = await descarga(p.getByRole('button', { name: /Descargar PDF/ }))
  ok(/Asignacion_LQS688/.test(f), `archivo ${f}`)
  await p.keyboard.press('Escape')
})
await paso('Asignaciones: pestaña Canceladas', async () => {
  await ir('/asignaciones')
  await p.getByRole('button', { name: /Canceladas\s*1/ }).click()
  await p.getByText(/El cliente ya no lo necesita/).waitFor()
})

// ================= ACTAS: ciclo completo =================
async function llenarActa(conNovedadPrevia) {
  await p.getByLabel('Conductor').fill('Juan Conductor')
  await p.getByLabel('Kilometraje').fill('30500')
  await p.getByRole('button', { name: /Subir o repetir una por una/ }).click()
  const inputs = p.locator('input[type=file]:not([capture])')
  for (let i = 0; i < 6; i++) await inputs.nth(i).setInputFiles(FOTO)
  if (conNovedadPrevia) {
    // El checklist arranca con el estado actual (Capó Regular): esa novedad pide su foto.
    const sec = p.locator('div').filter({ has: p.getByText('Fotos de las novedades (obligatorias)') }).last()
    await sec.locator('input[type=file]:not([capture])').first().setInputFiles(FOTO)
  }
  const c = p.locator('canvas').last(); await c.scrollIntoViewIfNeeded(); await p.waitForTimeout(300); const bx = await c.boundingBox()
  await p.mouse.move(bx.x + 20, bx.y + 20); await p.mouse.down(); await p.mouse.move(bx.x + 120, bx.y + 60, { steps: 5 }); await p.mouse.up()
}
let entrega
await paso('Actas: el carro asignado aparece en "Actas incompletas" → falta llenar el acta de entrega', async () => {
  await ir('/actas')
  await p.getByRole('region', { name: 'Actas incompletas' }).getByText(/Falta llenar el acta de entrega \(1\)/).waitFor()
})
await paso('Actas: Llenar acta de entrega abre el formulario con placa y cliente', async () => {
  await p.getByRole('button', { name: /Llenar acta de entrega/ }).click()
  await p.getByText('Nueva acta: Entregado al cliente').waitFor()
  ok(await p.getByLabel('Cliente', { exact: true }).inputValue() === 'Bavaria', 'cliente no prellenado')
})
await paso('Actas: no guarda sin fotos del recorrido', async () => {
  await p.getByRole('button', { name: /Guardar acta/ }).click()
  await toast(/Faltan fotos del recorrido/)
})
await paso('Actas: guardar acta de entrega completa', async () => {
  await llenarActa(false)
  await p.getByRole('button', { name: /Guardar acta/ }).click()
  await toast(/Acta guardada/)
  entrega = db.actas.find((a) => a.placa === 'LQS688' && a.tipo === 'Entrega')
  ok(entrega?.consecutivo, 'no quedó el acta en la base con su número')
  // Sigue incompleta hasta que firme el cliente: pasa a "Falta la firma del cliente", con Enviar para firma.
  const r = p.getByRole('region', { name: 'Actas incompletas' })
  await r.getByText(/Falta la firma del cliente \(1\)/).waitFor()
  ok(await r.getByRole('button', { name: 'Enviar para firma' }).isVisible(), 'no se puede enviar para firma desde Actas incompletas')
  await p.getByRole('link', { name: /^Actas/ }).first().getByText('1').waitFor()
})
await paso('Actas: firma del cliente (simulada) → vehículo Asignado', async () => {
  firmaCliente(db, entrega.id)
  ok(veh('LQS688').estado === 'Asignado', `estado ${veh('LQS688').estado}`)
  await ir('/sustitutos')
  await tarjeta('LQS688').getByText('ASIGNADO').waitFor()
  // Con la firma ya no queda nada incompleto: desaparece el número rojo de Actas.
  await p.waitForFunction(() => !/\d/.test([...document.querySelectorAll('aside a')].find((a) => a.textContent.startsWith('Actas'))?.textContent.replace('Actas', '') ?? '1'))
})
await paso('Flota: tarjeta asignada con ✓ acta de entrega y ✕ recibido', async () => {
  const t = tarjeta('LQS688')
  ok(await t.getByText('Acta de entrega').isVisible(), 'no se ve el control de actas')
})
await paso('Actas: ver acta → Descargar PDF', async () => {
  await ir('/actas')
  await p.getByRole('button', { name: /Entregado y recibido|Pendientes por recibir/ }).first().click()
  await p.getByText(/Entregado al cliente · Bavaria/).first().click()
  const f = await descarga(p.getByRole('button', { name: /Descargar PDF/ }))
  ok(/Acta_Entregado_al_cliente_LQS688/.test(f), `archivo ${f}`)
  await p.keyboard.press('Escape')
})
let recibido
await paso('Actas: Crear acta recibido por Rentandes (tipo y placa fijos)', async () => {
  await ir('/actas')
  await p.getByRole('button', { name: /Crear acta recibido por Rentandes/ }).first().click()
  await p.getByText('Nueva acta: Recibido por Rentandes').waitFor()
  await llenarActa(false)
  await p.getByRole('button', { name: /Guardar acta/ }).click()
  await toast(/Acta guardada/)
  recibido = db.actas.find((a) => a.placa === 'LQS688' && a.tipo === 'Recibido')
  ok(recibido?.acta_entrega_id === entrega.id, 'el recibido no quedó amarrado a su entrega')
})
await paso('Actas: firma del recibido → En proceso de recepción', async () => {
  firmaCliente(db, recibido.id)
  ok(veh('LQS688').estado === 'En proceso de recepción', `estado ${veh('LQS688').estado}`)
})
await paso('Flota: Revisar recepción → Aceptar → Disponible', async () => {
  await ir('/sustitutos')
  await tarjeta('LQS688').getByRole('button', { name: 'Revisar recepción' }).click()
  await p.getByText(/Compara cómo se entregó/).waitFor()
  await p.getByRole('button', { name: /Aceptar: queda Disponible/ }).click()
  await toast(/quedó Disponible/)
  ok(veh('LQS688').estado === 'Disponible', `estado ${veh('LQS688').estado}`)
})
await paso('Actas: nueva entrega arranca con el estado actual (LHV966)', async () => {
  await ir('/actas')
  await p.getByRole('button', { name: /Nueva acta/ }).click()
  await p.getByLabel(/Placa del vehículo/).selectOption('LHV966')
  await p.getByText(/Arranca con el estado actual/).waitFor()
})
await paso('Actas: acta sin firma → Enviar para firma (WhatsApp/Gmail) y Eliminar con motivo', async () => {
  await p.getByLabel('Cliente', { exact: true }).fill('Cliente borrar')
  await llenarActa(true)
  await p.getByRole('button', { name: /Guardar acta/ }).click()
  await toast(/Acta guardada|Falta la foto/)
  const a = db.actas.find((x) => x.cliente === 'Cliente borrar')
  ok(a, 'no se pudo guardar el acta de prueba (¿pide foto de la novedad?)')
  await ir('/actas')
  // De paso: Enviar para firma del cliente de esta acta sin firmar.
  // Sale en Actas incompletas (falta la firma) y en la lista de abajo; se usa la de la lista.
  await p.getByRole('region', { name: 'Actas incompletas' }).getByText(/Cliente borrar/).waitFor()
  await p.locator('div.px-4.py-3').filter({ hasText: /Cliente borrar/ }).getByRole('button', { name: /Enviar para firma/ }).last().click()
  await p.getByRole('link', { name: /WhatsApp/ }).first().waitFor()
  await p.getByRole('link', { name: /Gmail/ }).first().waitFor()
  await p.keyboard.press('Escape'); await p.getByText('Enviar para firma —').waitFor({ state: 'detached' })
  await p.locator('div.px-4.py-3').filter({ hasText: /Cliente borrar/ }).getByRole('button', { name: /Eliminar/ }).click()
  await p.getByPlaceholder(/placa equivocada/).fill('Prueba E2E')
  await p.getByRole('button', { name: 'Eliminar acta' }).last().click()
  await toast(/eliminada/)
  ok(db.actas.find((x) => x.cliente === 'Cliente borrar').eliminada_en, 'no quedó marcada')
  await p.getByRole('button', { name: /Eliminadas \(1\)/ }).click()
})
await paso('Ficha: ofrece actualizar el estado actual con un acta más reciente', async () => {
  const lhv = veh('LHV966')
  await ir(`/flota/${lhv.id}`)
  await p.getByText('Fotos y estado actual').waitFor()
  // LHV966 tuvo el acta eliminada: no debe ofrecerla. LQS688 (recién recibido) sí.
  await ir(`/flota/${veh('LQS688').id}`)
  await p.getByRole('button', { name: /Ver diferencias/ }).click()
  await p.getByRole('button', { name: /Actualizar estado actual/ }).last().click()
  await toast(/actualizado con el acta/)
  ok(db.vehiculo_estados.some((e) => e.placa === 'LQS688'), 'no se guardó la versión desde el acta')
})

// ================= OTRAS PANTALLAS =================
for (const [ruta, texto] of [['/mapa', /Mapa|Bogotá/], ['/informes', /Informe|Histor/], ['/gastos', /Gastos/], ['/admin', /Ciudades/]]) {
  await paso(`${ruta}: carga sin errores`, async () => { await ir(ruta); await p.getByText(texto).first().waitFor() })
}
await paso('Mapa: punto de partida (pueblo del cliente) + ciudad principal → Ir da distancia y tiempo', async () => {
  const resp = (r, datos) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(datos), headers: { 'access-control-allow-origin': '*' } })
  await p.route('https://nominatim.openstreetmap.org/**', (r) => {
    const q = new URL(r.request().url()).searchParams.get('q')
    return resp(r, /granada/i.test(q)
      ? [{ lat: '3.546', lon: '-73.706', address: { town: 'Granada', state: 'Meta' } }, { lat: '3.547', lon: '-73.707', address: { town: 'Granada', state: 'Meta' } }, { lat: '6.143', lon: '-75.185', address: { town: 'Granada', state: 'Antioquia' } }]
      : /villavicencio/i.test(q) ? [{ lat: '4.142', lon: '-73.6266', address: { city: 'Villavicencio', state: 'Meta' } }] : [])
  })
  // Primero sin servicio de rutas: debe estimar.
  await p.route('https://routing.openstreetmap.de/**', (r) => r.abort())
  await p.route('https://router.project-osrm.org/**', (r) => r.abort())
  await ir('/mapa')
  await p.getByPlaceholder(/Ciudad o pueblo del cliente/).fill('Granada')
  await p.getByRole('button', { name: 'Buscar lugar' }).click()
  await p.getByText(/Hay varios lugares/).waitFor()
  ok(await p.getByRole('button', { name: /^Granada · Meta$/ }).count() === 1, 'Granada (Meta) repetida')
  await p.getByRole('button', { name: /^Granada · Antioquia$/ }).waitFor()
  await p.getByRole('button', { name: /^Granada · Meta$/ }).click()
  await p.getByText('Granada, Meta').waitFor()
  await p.getByRole('button', { name: /^Ir$/ }).click()
  await p.getByText(/Estimado: no se pudo consultar la ruta exacta/).waitFor()
  // Con servicio de rutas.
  await p.unroute('https://routing.openstreetmap.de/**')
  await p.route('https://routing.openstreetmap.de/**', (r) => resp(r, { code: 'Ok', routes: [{ distance: 118500, duration: 9000, geometry: { coordinates: [[-73.6266, 4.142], [-73.9, 4.4], [-74.0817, 4.6097]] } }] }))
  await p.getByRole('button', { name: 'Cambiar' }).click()
  await p.getByPlaceholder(/Ciudad o pueblo del cliente/).fill('Villavicencio')
  await p.getByPlaceholder(/Ciudad o pueblo del cliente/).press('Enter')
  await p.getByText('Villavicencio, Meta').waitFor()
  const sel = p.getByLabel(/Ciudad principal/)
  ok((await sel.locator('option').first().textContent()).startsWith('Bogotá'), 'Bogotá no sale primero (la más cercana)')
  await sel.selectOption('Bogotá')
  await p.getByRole('button', { name: /^Ir$/ }).click()
  await p.getByText('2 h 30 min').waitFor()
  await p.getByText(/119 km por carretera/).waitFor()
  ok(await p.locator('path.leaflet-interactive').count() > 0, 'no se dibujó la ruta')
  const href = await p.getByRole('link', { name: /Google Maps/ }).getAttribute('href')
  ok(href.includes('origin=4.142,-73.6266') && href.includes('destination=4.6097,-74.0817'), 'link de Google Maps mal: ' + href)
  for (const h of ['nominatim.openstreetmap.org', 'routing.openstreetmap.de', 'router.project-osrm.org']) await p.unroute(`https://${h}/**`)
})
await paso('Admin: agregar ciudad', async () => {
  await ir('/admin')
  await p.getByPlaceholder(/nueva ciudad/).fill('Manizales')
  await p.getByRole('button', { name: /Agregar/ }).click()
  await p.waitForTimeout(500)
  ok(db.ciudades.some((c) => c.nombre === 'Manizales'), 'no se agregó')
})
await paso('Admin: completar procesos pendientes deja la flota sin nada a medias', async () => {
  // A medias: uno en proceso de entrega sin acta y otro en proceso de recepción (sin la base, como en Supabase).
  Object.assign(veh('LQT235'), { estado: 'En proceso de entrega', cliente: 'Prueba automática' })
  const otro = db.vehicles.find((v) => v.estado === 'Disponible')
  otro.estado = 'En proceso de recepción'
  db.actas.push({ id: 'suelta-1', tipo: 'Entrega', placa: otro.placa, cliente: 'Suelta', checklist: {}, bloqueada: false, created_at: new Date().toISOString(), consecutivo: ++db.consecutivo })
  await ir('/admin')
  await p.getByRole('button', { name: /Revisar qué falta/ }).click()
  await p.getByText(/en proceso de entrega → quedan Asignados/).waitFor()
  await p.getByRole('button', { name: /Completar todo/ }).click()
  await p.getByText('Resultado').waitFor({ timeout: 20000 })
  const enProceso = db.vehicles.filter((v) => v.estado.startsWith('En proceso')).map((v) => v.placa)
  ok(!enProceso.length, 'quedaron en proceso: ' + enProceso)
  ok(!db.actas.some((a) => !a.bloqueada && !a.eliminada_en), 'quedó un acta sin firma')
  ok(veh('LQT235').estado === 'Asignado', 'LQT235 no quedó Asignado')
  ok(otro.estado === 'Disponible', `${otro.placa} no quedó Disponible`)
  const firmada = db.actas.find((a) => a.placa === 'LQT235' && a.tipo === 'Entrega')
  ok(firmada?.firma_cliente_url?.startsWith(`publicas/${firmada.id}/`) && /automática/.test(firmada.nombre_cliente), 'la entrega automática no quedó firmada')
  // Cada asignado tiene su entrega abierta (para hacerle el recibido) y los demás ninguna.
  const abierta = (placa) => db.actas.some((e) => e.tipo === 'Entrega' && e.placa === placa && !e.eliminada_en && !db.actas.some((x) => x.acta_entrega_id === e.id && !x.eliminada_en))
  const mal = db.vehicles.filter((v) => (v.estado === 'Asignado') !== abierta(v.placa)).map((v) => v.placa)
  ok(!mal.length, 'actas sin cuadrar: ' + mal + ' ' + JSON.stringify(mal.map((x) => [veh(x).estado, db.actas.filter((a) => a.placa === x).map((a) => [a.tipo, a.bloqueada, !!a.eliminada_en, a.id.slice(0, 6), (a.acta_entrega_id || '').slice(0, 6)])])))
  await p.getByRole('button', { name: /Revisar qué falta/ }).click()
  await p.getByText(/No hay procesos pendientes/).waitFor()
})
await paso('Recobros: inicio con los 4 tipos y cada uno abre su página', async () => {
  await ir('/recobros')
  const tipos = ['Recobro por kilometraje en exceso', 'Recobro por finalización de contrato',
    'Recobro por mantenimientos correctivos no incluidos', 'Recobro por servicios adicionales']
  for (const t of tipos) ok(await p.getByRole('heading', { name: t }).isVisible(), `no se ve ${t}`)
  await p.getByRole('link', { name: /Recobro por finalización de contrato/ }).click()
  await p.getByRole('heading', { level: 1, name: 'Recobro por finalización de contrato' }).waitFor()
  // Menú lateral del módulo: Inicio y los 4 tipos
  await p.getByRole('link', { name: /^Servicios adicionales/ }).first().click()
  await p.getByRole('heading', { level: 1, name: 'Recobro por servicios adicionales' }).waitFor()
  await p.getByRole('link', { name: /^Inicio/ }).first().click()
  await p.getByRole('heading', { level: 1, name: 'Recobros' }).waitFor()
})
await paso('Recobros correctivos: lee la cotización (sin IA), calcula el total y descarga PDF y CSV', async () => {
  // Cotización de prueba con texto real; en esta prueba la IA no existe, así que debe entrar el lector sin IA.
  const doc = new jsPDF({ unit: 'mm', format: 'letter' })
  // Encabezado con el nombre y el NIT del taller: no debe volverse una línea.
  doc.setFontSize(10); doc.text('TALLER EJEMPLO SAS', 14, 12); doc.text('900.123.456', 120, 12)
  doc.text('Placa: FRT482', 14, 20); doc.text('Kilometraje: 106.814', 80, 20)
  // Con columna de IVA (19): no debe quedar como cantidad, y el precio debe quedar sin IVA.
  ;[['Descripción', 'Cant', 'Vr. unitario', '% IVA', 'Vr. IVA', 'Total'], ['Servicio / Cambio de pastillas de freno', '1', '85.000', '19', '16.150', '101.150'],
    ['Servicio / Arreglo bomper delantero', '1', '300.000', '19', '57.000', '357.000'], ['TOTAL', '', '', '', '', '458.150']]
    .forEach((f, i) => { const y = 34 + i * 8; [14, 100, 115, 140, 155, 180].forEach((x, j) => doc.text(f[j], x, y)) })
  const cotizacion = { name: 'cotizacion.pdf', mimeType: 'application/pdf', buffer: Buffer.from(doc.output('arraybuffer')) }
  // Portada del tipo: dos caminos, crear informe o ver el historial.
  await ir('/recobros/mantenimientos-correctivos')
  await p.getByRole('heading', { level: 1, name: 'Recobro por mantenimientos correctivos no incluidos' }).waitFor()
  await p.getByText('Todavía no hay informes guardados').waitFor()
  await p.getByRole('link', { name: /Crear informe de recobro/ }).click()
  await p.getByRole('button', { name: 'Empezar otro informe' }).waitFor()
  await p.locator('input[type=file][accept="application/pdf"]').setInputFiles(cotizacion)
  await p.getByText(/Leí el PDF sin IA: 2 líneas/).waitFor({ timeout: 20000 })
  ok(await p.getByLabel('Placa').inputValue() === 'FRT482', 'no tomó la placa de la cotización')
  ok(await p.getByLabel('Sistema, línea 2').inputValue() === 'Carrocería', 'no adivinó el sistema')
  ok(await p.getByLabel('Cantidad, línea 2').inputValue() === '1', 'tomó el 19 del IVA como cantidad')
  ok(await p.getByLabel('Precio unitario sin IVA, línea 2').inputValue() === '300000', 'el precio no quedó sin IVA')
  // $300.000 con 5 % adicional → 315.000 + 10 % administración + 19 % IVA = $412.335
  await p.getByLabel('Incluir línea 2').check()
  await p.getByLabel('% adicional base, línea 2').fill('5')
  await p.getByLabel('Totales del recobro').getByText('$412.335').waitFor()
  // Descuento 20 → adicional sugerido 15; servicio adicional habilita las horas del gestor ($30.251 c/u)
  await p.getByLabel('% descuento, línea 1').fill('20')
  ok(await p.getByLabel('% adicional base, línea 1').inputValue() === '15', 'no sugirió el adicional (descuento − 5)')
  ok(await p.getByLabel('Horas del gestor, línea 1').isDisabled(), 'las horas deberían estar apagadas sin servicio adicional')
  await p.getByLabel('Servicio adicional, línea 1').check()
  await p.getByLabel('Horas del gestor, línea 1').fill('2')
  await p.getByText('$181.878').waitFor() // (85.000 + 2 × 30.251) × 1,25
  ok(/\.pdf$/.test(await descarga(p.getByRole('button', { name: 'Descargar PDF membreteado' }))), 'no descargó el PDF')
  // Al descargar el PDF queda guardado en el historial (datos + PDF)
  await p.getByText(/guardado en el historial como el informe N\.º 1\./).waitFor({ timeout: 10000 })
  const r = db.recobro_informes[0]
  ok(db.recobro_informes.length === 1 && r.tipo === 'correctivos' && r.placa === 'FRT482' && /^correctivos\/.+\.pdf$/.test(r.pdf_path), 'no guardó bien el informe')
  ok(r.valor_total === 412335, `valor total guardado: ${r.valor_total}`) // solo la línea incluida
  ok(db.log.some((l) => l.startsWith('POST /storage/v1/object/recobros/correctivos/')), 'no subió el PDF')
  ok(/\.csv$/.test(await descarga(p.getByRole('button', { name: 'Descargar datos (CSV)' }))), 'no descargó el CSV')
  ok(await p.getByRole('navigation', { name: 'Otros recobros' }).isVisible(), 'no se ven los otros recobros')
})
await paso('Recobros correctivos: historial con versiones, PDF guardado y corregir', async () => {
  // Descargar otra vez sin cambios no repite el informe; con un cambio queda como versión 2.
  await descarga(p.getByRole('button', { name: 'Descargar PDF membreteado' }))
  await p.getByText(/Ya estaba guardado en el historial como el informe N\.º 1/).waitFor()
  ok(db.recobro_informes.length === 1, 'repitió el informe sin cambios')
  await p.getByLabel('Cliente (final)').fill('Bavaria')
  await descarga(p.getByRole('button', { name: 'Descargar PDF membreteado' }))
  await p.getByText(/informe N\.º 1, versión 2/).waitFor({ timeout: 10000 })
  ok(db.recobro_informes.length === 2 && db.recobro_informes[1].informe_id === db.recobro_informes[0].informe_id, 'la versión 2 no quedó en el mismo informe')
  // Historial: un informe con 2 versiones, de cualquier persona del equipo
  await p.getByRole('link', { name: 'Ver historial' }).click()
  await p.getByRole('heading', { level: 1, name: 'Historial de recobros' }).waitFor()
  db.recobro_informes.push({ ...db.recobro_informes[0], id: 'otro', numero: 9, informe_id: 'otro-informe', placa: 'LQS688', cliente: 'Colgate', creado_por_email: 'gestor@rentandes.com', creado_por_nombre: 'Laura', created_at: '2026-12-01T10:00:00Z' })
  await ir('/recobros/mantenimientos-correctivos/historial')
  await p.getByText('2 informes').waitFor()
  await p.getByRole('button', { name: 'Los míos' }).click()
  await p.getByText('1 informe', { exact: true }).waitFor()
  await p.getByRole('button', { name: 'Todos' }).click()
  await p.getByPlaceholder(/Buscar por placa/).fill('colgate')
  await p.getByText('1 informe', { exact: true }).waitFor()
  await p.getByPlaceholder(/Buscar por placa/).fill('')
  await p.getByRole('button', { name: '2 versiones' }).first().click()
  await p.getByRole('list', { name: 'Versiones del informe 1' }).waitFor()
  ok(/_N1_v2\.pdf$/.test(await descarga(p.getByRole('button', { name: 'Descargar el PDF del informe 1' }))), 'no descargó el PDF guardado')
  // Corregir: abre el informe en el formulario (como el borrador es el mismo informe, no pide confirmar)
  await p.getByRole('button', { name: 'Abrir el informe 9 para corregirlo' }).click()
  await p.getByRole('button', { name: /Reemplaza tu borrador/ }).waitFor()
  await p.getByRole('button', { name: 'Abrir el informe 1 para corregirlo' }).click()
  await p.waitForURL(/mantenimientos-correctivos\/nuevo$/)
  ok(await p.getByLabel('Cliente (final)').inputValue() === 'Bavaria', 'no abrió el informe guardado')
  // La portada cuenta los informes y ofrece continuar el borrador
  await ir('/recobros/mantenimientos-correctivos')
  await p.getByText('2 informes guardados').waitFor()
  await p.getByRole('link', { name: /Continuar informe/ }).waitFor()
})
await paso('Recobros: sin el paso SQL 32, avisa y el PDF se descarga igual', async () => {
  const guardados = db.recobro_informes
  delete db.recobro_informes
  try {
    await ir('/recobros/servicios-adicionales/historial')
    await p.getByText('El historial todavía no está en la base de datos.').waitFor()
    await ir('/recobros/mantenimientos-correctivos/nuevo')
    await p.getByLabel('Placa').fill('ZZZ999')
    ok(/\.pdf$/.test(await descarga(p.getByRole('button', { name: 'Descargar PDF membreteado' }))), 'no descargó el PDF')
    await p.getByText(/falta que Carlos prepare la base de datos \(paso 32\)/).waitFor({ timeout: 10000 })
  } finally { db.recobro_informes = guardados }
})
await paso('Menú lateral: todos los enlaces abren', async () => {
  // Las pantallas de Sustitutos salen en el menú lateral cuando se está dentro del módulo.
  await ir('/sustitutos')
  for (const name of ['Flota', 'Mapa', 'Solicitar', 'Asignaciones', 'Actas', 'Informes', 'Gastos', 'Administrador', 'Sustitutos', 'Menú principal']) {
    await p.getByRole('link', { name: new RegExp(`^${name}`) }).first().click(); await p.waitForTimeout(300)
  }
  ok(p.url().endsWith('/'), 'Menú principal no lleva al inicio')
})

await b.close()
const fallas = res.filter((r) => r[0] === 'FALLA')
console.log(res.map((r) => r.join(' | ')).join('\n'))
console.log(`\n${res.length - fallas.length} pasan, ${fallas.length} fallan`)
console.log('\nErrores de JavaScript/consola:\n' + ([...new Set(errores)].join('\n') || '(ninguno)'))
