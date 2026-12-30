// Módulo Recobros: cobros a los clientes por conceptos que no incluye el canon del contrato. Cada tipo de recobro
// es un submódulo con su página (src/pages/recobros/). `icono` = nombre en components/Icono.jsx; `corto` = nombre
// en el menú lateral y en los accesos de la tarjeta del menú principal; `foto` = clave de la foto en
// pages/recobros/fotos.js (aquí no se importan imágenes para que las pruebas de Node puedan leer este archivo);
// `listo` = el submódulo ya funciona (los demás muestran "En construcción"); `borrador` = clave del borrador del
// formulario en el navegador. Cada tipo tiene portada (to), formulario (to/nuevo) e historial (to/historial).

// Borrador del formulario de correctivos en el navegador (el historial lo usa para abrir un informe guardado).
export const CLAVE_BORRADOR_CORRECTIVOS = 'recobro-correctivo-borrador-v1'

export const INTRO_RECOBROS = 'Cobros a los clientes por conceptos que no incluye el canon del contrato. Escoge el tipo de recobro:'

export const TIPOS_RECOBRO = [
  {
    id: 'kilometraje', to: '/recobros/kilometraje-en-exceso', icono: 'kilometraje', foto: 'kilometraje',
    titulo: 'Recobro por kilometraje en exceso', corto: 'Km en exceso',
    texto: 'Kilómetros recorridos por encima de lo pactado en el contrato y su valor a cobrar al cliente.',
    incluye: ['Kilometraje pactado frente al recorrido de cada vehículo', 'Valor por kilómetro adicional según el contrato', 'Total a cobrar y su soporte para la factura'],
  },
  {
    id: 'fin-contrato', to: '/recobros/finalizacion-de-contrato', icono: 'fin-contrato', foto: 'finContrato',
    titulo: 'Recobro por finalización de contrato', corto: 'Fin de contrato',
    texto: 'Cobros al devolver el vehículo cuando termina el contrato: daños, faltantes y desgaste por encima de lo normal.',
    incluye: ['Estado del vehículo en la devolución frente a la entrega', 'Daños y faltantes con su foto y su valor', 'Liquidación final para el cliente'],
  },
  {
    id: 'correctivos', to: '/recobros/mantenimientos-correctivos', icono: 'correctivos', foto: 'correctivos', listo: true,
    borrador: CLAVE_BORRADOR_CORRECTIVOS,
    titulo: 'Recobro por mantenimientos correctivos no incluidos', corto: 'Correctivos no incluidos',
    texto: 'Reparaciones que no cubre el contrato, como las causadas por mal uso, y que se le cobran al cliente.',
    incluye: ['Lectura de la cotización del taller con IA', 'Escoges qué recobrar: descuento, adicional, prorrateo y servicios adicionales', 'Informe en PDF membreteado y datos en CSV'],
  },
  {
    id: 'servicios', to: '/recobros/servicios-adicionales', icono: 'servicios-adicionales', foto: 'servicios',
    titulo: 'Recobro por servicios adicionales', corto: 'Servicios adicionales',
    texto: 'Servicios que el cliente pide por fuera del contrato, como traslados o lavados, y su cobro.',
    incluye: ['Servicio prestado, fecha y vehículo', 'Tarifa de cada servicio', 'Total a cobrar por cliente'],
  },
]

export const tipoRecobro = (ruta) => TIPOS_RECOBRO.find((t) => t.to === ruta)
