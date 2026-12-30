import { COP, CODIGO_FORMATO, fmtPct, presentacionCliente } from './recobroCorrectivo'

// PDF membreteado del recobro por correctivos, dibujado con jsPDF (texto real, no una captura de pantalla):
// banda petróleo con el logo, datos de la orden, novedad, concepto, fotos, tabla de actividades, totales y firma.

const MARCA = [0, 54, 51]
const ACENTO = [0, 215, 156]
const VERDE = [0, 150, 110]
const TXT = [20, 33, 43]
const GRIS = [91, 103, 114]
const LINEA = [215, 226, 221]

const cargarImagen = (src) => new Promise((resolve) => {
  const img = new Image()
  img.onload = () => resolve(img)
  img.onerror = () => resolve(null)
  img.src = src
})

// Imagen → JPEG de máximo 1400 px (las fotos del celular pesan mucho).
async function aJpeg(src, max = 1400) {
  const img = await cargarImagen(src)
  if (!img) return null
  const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight))
  const cv = document.createElement('canvas')
  cv.width = Math.round(img.naturalWidth * k)
  cv.height = Math.round(img.naturalHeight * k)
  const cx = cv.getContext('2d')
  cx.fillStyle = '#fff'
  cx.fillRect(0, 0, cv.width, cv.height)
  cx.drawImage(img, 0, 0, cv.width, cv.height)
  return { url: cv.toDataURL('image/jpeg', 0.85), w: cv.width, h: cv.height }
}

async function logoPng() {
  const img = await cargarImagen('/rentandes-logo-blanco.png')
  if (!img) return null
  const cv = document.createElement('canvas')
  cv.width = img.naturalWidth
  cv.height = img.naturalHeight
  cv.getContext('2d').drawImage(img, 0, 0)
  return { url: cv.toDataURL('image/png'), w: img.naturalWidth, h: img.naturalHeight }
}

export async function crearPdfRecobro(m, fotos = []) {
  const [{ jsPDF }, { autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')])
  const doc = new jsPDF({ unit: 'mm', format: 'letter', orientation: 'portrait' })
  const W = doc.internal.pageSize.getWidth()
  const H = doc.internal.pageSize.getHeight()
  const M = 14
  const CW = W - 2 * M
  let y = 0
  const salto = (h) => { if (y + h > H - 16) { doc.addPage(); y = 16 } }
  const seccion = (t) => {
    salto(16); y += 3
    doc.setFillColor(...MARCA); doc.rect(M, y, CW, 7, 'F')
    doc.setFillColor(...ACENTO); doc.rect(M, y, 1.4, 7, 'F')
    doc.setFont('helvetica', 'bold'); doc.setFontSize(8.5); doc.setTextColor(255, 255, 255)
    doc.text(t.toUpperCase(), M + 4, y + 4.8)
    y += 10
  }
  const caja = (txt) => {
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(...TXT)
    const lineas = doc.splitTextToSize(txt || '—', CW - 6)
    let i = 0
    while (i < lineas.length) {
      salto(10)
      const caben = Math.max(1, Math.floor((H - 16 - y - 4) / 4.2))
      const trozo = lineas.slice(i, i + caben)
      const h = trozo.length * 4.2 + 4
      doc.setFillColor(248, 251, 250); doc.setDrawColor(...LINEA); doc.roundedRect(M, y, CW, h, 1.5, 1.5, 'FD')
      doc.text(trozo, M + 3, y + 5)
      y += h + 2; i += trozo.length
    }
  }

  // Banda superior con el logo
  doc.setFillColor(...MARCA); doc.rect(0, 0, W, 24, 'F')
  doc.setFillColor(...ACENTO); doc.rect(0, 24, W, 1.2, 'F')
  const logo = await logoPng()
  let xTitulo = M
  if (logo) {
    const h = 12
    const w = h * logo.w / logo.h
    doc.addImage(logo.url, 'PNG', M, 6, w, h)
    xTitulo = M + w + 5
  }
  doc.setFont('helvetica', 'bold'); doc.setFontSize(15); doc.setTextColor(255, 255, 255)
  doc.text('INFORME DE RECOBRO', xTitulo, 13.5)
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5)
  doc.text('Mantenimiento correctivo no incluido', xTitulo, 18.5)
  doc.setFontSize(8)
  doc.text([CODIGO_FORMATO, 'Documento rentandes'], W - M, 11, { align: 'right' })
  y = 30

  seccion('Datos de la orden')
  const datos = [['Fecha diligenciamiento', m.dilig], ['Fecha de ocurrencia', m.ocurr], ['Entrada al taller', m.entrada],
    ['Placa', m.placa], ['Cliente', m.cliente], ['Proveedor', m.proveedor], ['Tipo', m.tipo], ['Kilometraje', m.km], ['Revisión', m.revision]]
  const colW = CW / 3
  for (let f = 0; f < 3; f++) {
    let alto = 0
    for (let c = 0; c < 3; c++) {
      const [et, v] = datos[f * 3 + c]
      const x = M + c * colW
      doc.setFont('helvetica', 'normal'); doc.setFontSize(6.5); doc.setTextColor(...GRIS)
      doc.text(et.toUpperCase(), x, y)
      doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(...TXT)
      const val = doc.splitTextToSize(String(v || '—'), colW - 4)
      doc.text(val, x, y + 4.2)
      alto = Math.max(alto, 4.2 + val.length * 3.9)
    }
    y += alto + 1
    doc.setDrawColor(227, 235, 232); doc.line(M, y, M + CW, y)
    y += 4
  }

  seccion('Descripción de la novedad'); caja(m.novedad)
  seccion('Concepto preliminar y acciones a tomar'); caja(m.concepto)

  // Fotos: 4 por fila, alto fijo
  const imgs = (await Promise.all(fotos.map((f) => aJpeg(f)))).filter(Boolean)
  if (imgs.length) {
    seccion('Imágenes de soporte')
    const hImg = 34; const gap = 3; const maxW = (CW - 3 * gap) / 4
    let x = M
    salto(hImg)
    imgs.forEach((im) => {
      let w = hImg * im.w / im.h; let h = hImg
      if (w > maxW) { w = maxW; h = maxW * im.h / im.w }
      if (x + w > M + CW + 0.1) { x = M; y += hImg + gap; salto(hImg) }
      doc.addImage(im.url, 'JPEG', x, y, w, h)
      x += w + gap
    })
    y += hImg + 4
  }

  seccion('Actividades de la orden')
  autoTable(doc, {
    startY: y, margin: { left: M, right: M, top: 16, bottom: 16 },
    head: [['Sistema', 'Actividad', 'Insumo', 'Und', 'Cant.', 'Precio', '% Dcto', 'Vlr. original', '% Prorr.', 'Vlr. neto']],
    body: m.lineas.map((l) => {
      const c = presentacionCliente(l)
      return [l.sistema, l.actividad, l.insumo, l.unidad, String(l.cant), COP(c.precio), fmtPct(c.dcto) + '%', COP(c.original), fmtPct(c.prorr) + '%', COP(c.neto)]
    }),
    theme: 'grid',
    styles: { font: 'helvetica', fontSize: 7, cellPadding: 1.4, textColor: TXT, lineColor: LINEA, lineWidth: 0.2, valign: 'middle' },
    headStyles: { fillColor: [235, 250, 244], textColor: MARCA, fontStyle: 'bold', fontSize: 6.5 },
    columnStyles: { 2: { cellWidth: 46 }, 3: { halign: 'center' }, 4: { halign: 'center' }, 5: { halign: 'right' }, 6: { halign: 'center' }, 7: { halign: 'right' }, 8: { halign: 'center' }, 9: { halign: 'right', fontStyle: 'bold' } },
  })
  y = doc.lastAutoTable.finalY + 6

  // Totales
  salto(38)
  const xl = W - M - 80; const xr = W - M
  const fila = (k, v, grande, color) => {
    doc.setFont('helvetica', grande ? 'bold' : 'normal'); doc.setFontSize(grande ? 10.5 : 9)
    doc.setTextColor(...(color || (grande ? MARCA : TXT)))
    doc.text(k, xl, y); doc.text(v, xr, y, { align: 'right' }); y += grande ? 6 : 5
  }
  fila('Mantenimiento ($ COP)', COP(m.mant), true)
  fila('Administración (10%)', COP(m.admin), true)
  fila('Valor antes de IVA', COP(m.antes))
  fila('IVA orden (19%)', COP(m.iva))
  doc.setDrawColor(...ACENTO); doc.setLineWidth(0.6); doc.line(xl, y - 2.5, xr, y - 2.5); doc.setLineWidth(0.2); y += 2
  fila('Valor total', COP(m.total), true, VERDE)

  // Cierre y firma
  salto(46); y += 6
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.setTextColor(...TXT)
  doc.text('Quedo atento a cualquier inquietud técnica adicional.', M, y); y += 6
  doc.text('Cordialmente,', M, y); y += 16
  doc.setDrawColor(...TXT); doc.line(M, y - 4, M + 70, y - 4)
  doc.setFont('helvetica', 'bold'); doc.text(m.gNombre || ' ', M, y); y += 4.6
  doc.setFont('helvetica', 'normal')
  ;[m.gCargo || 'Administrador de flota', 'RENTANDES S.A.S', m.gTel, m.gCorreo].filter(Boolean).forEach((t) => { doc.text(String(t), M, y); y += 4.6 })

  // Pie de página
  const n = doc.getNumberOfPages()
  for (let p = 1; p <= n; p++) {
    doc.setPage(p)
    doc.setDrawColor(227, 235, 232); doc.line(M, H - 11, W - M, H - 11)
    doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(136, 149, 163)
    doc.text('RENTANDES S.A.S · Informe de recobro', M, H - 7)
    doc.text(`Página ${p} de ${n}`, W - M, H - 7, { align: 'right' })
  }
  return doc
}
