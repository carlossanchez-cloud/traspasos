-- PASO 8 de 8 — Carga los 24 vehiculos reales.

-- Seed: los 24 vehiculos reales que Alejo ya tenia cargados en el prototipo HTML.
-- Correr DESPUES de schema.sql.
insert into vehiculos (placa, modelo, ciudad, estado, fecha_estado, cliente, admin_flota, fecha_inicio, fecha_fin, novedades_asignacion, placa_sustituida, soat, rtm, seguro_activo, aseguradora, nivel_combustible, km_actual, km_ultimo_mto, frecuencia_mto, observaciones, nombre_ubicacion, ubicacion) values
  ('LHV966', 'FORD ESCAPE HIBRIDA 2022 AT 2.5CC', 'Bogotá', 'Disponible', '2026-05-01', null, 'RENTANDES', null, null, null, null, '2026-08-30', '2026-11-22', true, 'Sura', '1/2', 11999, 3252, 10000, 'AUTORIZACION POR CORREO', 'BERGE VIGIA', 'MOSQUERA'),
  ('NFZ931', 'SUZUKI GRAND VITARA AT HIBRIDA 2024 1.4', 'Bogotá', 'Asignado', '2026-05-13', 'NN', 'LUIS', '2026-05-08', '2026-05-15', 'RECIBE EN MOSQUERA. REVISAR KIT DE CARRETERA', 'NPY116', '2026-05-29', '2027-02-28', true, 'BOLIVAR', '1/4', 12193, 7108, 10000, null, 'BERGE VIGIA', 'MOSQUERA'),
  ('LUX232', 'CHEVROLET CAPTIVA TURBO 2023 AT 4X2 GASOLINA', 'Bogotá', 'Disponible', '2026-05-01', null, 'RENTANDES', null, null, null, null, '2027-02-02', '2026-08-25', true, 'BOLIVAR', '3/4', 12799, 7711, 10000, 'CORREO DE AUTORIZACION - VERIFICAR GPS', 'BERGE VIGIA', 'MOSQUERA'),
  ('LHT164', 'SUZUKI GRAND VITARA LIFE 1.6 CC AT 4X2', 'Medellín', 'Asignado', '2026-05-01', 'NN', 'LUIS', '2026-05-11', '2026-05-15', null, 'POW138', '2027-02-07', '2026-05-22', true, 'BOLIVAR', '1/4', 38995, 38900, 10000, null, null, null),
  ('LHV915', 'VOLKSWAGEN AMAROK 2022 MT 4X4 DIESEL', 'Barranquilla', 'Asignado', '2026-05-02', 'NN', 'CRISTIAN', '2026-05-11', '2026-05-19', null, 'LZN004', '2026-11-12', '2026-06-22', true, 'Mapfre', '1/4', 68433, 68172, 10000, null, 'KREA', null),
  ('LHV917', 'VOLKSWAGEN AMAROK 2022 MT 4X4 DIESEL', 'Valledupar', 'Asignado', '2026-05-13', 'NN', 'CRISTIAN', '2026-05-11', '2026-05-19', null, 'LZO092', '2027-02-10', '2027-01-07', true, 'BOLIVAR', '1/4', 69685, 61690, 10000, null, 'Parqueadero Sede Norte', 'https://maps.app.goo.gl/ejemplo'),
  ('LQL065', 'RENAULT KANGOO 2023 MT GASOLINA 1,6CC', 'Bogotá', 'Disponible', '2026-05-01', null, 'RENTANDES', null, null, null, null, '2026-09-20', '2026-12-23', true, 'Allianz', '1/4', 72399, 69339, 10000, 'CORREO AUTORIZACION PREVIO', 'BERGE VIGIA', 'MOSQUERA'),
  ('LQS678', 'VOLKSWAGEN AMAROK 2022 MT 4X4 DIESEL', 'Cali', 'Asignado', '2026-05-13', 'ACEITES MANUELITA', 'LUIS', '2026-05-09', '2026-05-26', null, 'NFZ930', '2026-10-29', '2026-05-30', true, 'BOLIVAR', '1/4', 69999, 3967, 10000, 'AUTORIZACION PREVIA A CORREO', 'BERGE VIGIA', 'MOSQUERA'),
  ('LQS688', 'VOLKSWAGEN AMAROK 2022 MT 4X4 DIESEL', 'Bogotá', 'Disponible', '2026-05-01', null, 'RENTANDES', null, null, null, null, '2027-03-02', '2027-01-20', true, 'BOLIVAR', 'Lleno', 81672, 77390, 10000, null, 'Sótano Central', 'https://maps.app.goo.gl/ejemplo'),
  ('LQS690', 'VOLKSWAGEN AMAROK 2022 MT 4X4 DIESEL', 'Monteria', 'Taller', '2026-05-13', null, 'RENTANDES', null, null, null, null, '2026-08-28', '2027-03-11', true, 'BOLIVAR', '1/4', 77295, 75372, 10000, null, 'TALLER EL CONDE', null),
  ('LQS871', 'Chevrolet COLORADO 2023 4X4 2.8 DIESEL', 'Sincelejo', 'Taller', '2026-05-13', null, 'RENTANDES', null, null, null, null, '2026-08-11', '2026-07-29', true, 'BOLIVAR', '3/4', 80602, 72783, 10000, 'FALLAS VIGENTES', 'COUNTRY MOTORS', 'SINCELEJO'),
  ('LQT234', 'JAC T8 2023 MT 4X4 2.0 DIESEL', 'Santa marta', 'Asignado', '2026-05-13', 'NN', 'CRISTIAN', '2026-05-05', '2026-05-26', null, 'PWL119', '2026-08-02', '2027-03-26', true, 'BOLIVAR', '1/4', 21449, 15319, 10000, 'Revisión preventiva y frenos', 'Taller Principal Automotriz', 'Carrera 45 # 100-20'),
  ('LQT236', 'JAC T8 2023 MT 4X4 DIESEL', 'Bogotá', 'Disponible', '2026-05-01', null, 'RENTANDES', null, null, null, null, '2026-05-20', '2027-02-09', true, 'Sura', '1/4', 85267, 77750, 10000, 'CORREO PREVIO', 'BERGE VIGIA', 'MOSQUERA'),
  ('LQT877', 'RENAULT OROCH 2023 MT 1.3 4X4', 'Bogotá', 'Disponible', '2026-05-01', null, 'RENTANDES', null, null, null, null, '2027-03-23', '2026-10-12', false, 'Seguros Bolívar', '1/4', 49699, 40928, 10000, 'CORREO DE AUTORIZACION PREVIO', 'BERGE VIGIA', 'MOSQUERA'),
  ('LQW524', 'RENAULT DUSTER 1,3 TURBO MT 4X4', 'Medellín', 'Disponible', '2026-05-13', null, 'RENTANDES', null, null, null, null, '2027-02-13', '2027-03-25', true, 'BOLIVAR', '1/4', 71014, 71000, 10000, 'TALLER', 'MEGATECNICENTRO', 'CALLE 30 # 44 - 148 LA CANDELARIA'),
  ('LUY174', 'JAC T8 2024 MT 4X4 DIESEL', 'Cartagena', 'Taller', '2026-05-13', null, 'RENTANDES', null, null, null, null, '2027-04-09', '2026-06-14', true, 'Seguros Bolívar', '1/4', 16623, 11965, 10000, null, 'TALLER PEDRO FAJARDO', null),
  ('LUY210', 'JAC T8 2024 MT 4X4 2.0 CC DIESEL', 'Medellín', 'Asignado', '2026-05-13', 'ROYAL RENT', 'JESUS', '2026-05-05', '2026-05-15', null, 'POS014', '2027-02-25', '2027-02-05', true, 'BOLIVAR', '3/4', 56074, 54711, 10000, null, null, null),
  ('LZL869', 'RENAULT KANGOO 2023 MT 1.6 GASOLINA', 'Barranquilla', 'Taller', '2026-05-13', null, 'RENTANDES', null, null, null, null, '2026-08-12', '2027-01-10', true, 'BOLIVAR', '1/4', 47771, 46248, 10000, null, 'JUANAUTOS', null),
  ('LZL872', 'RENAUL KANGOO 2023 GASOLINA 4X2 1,6 CC', 'Barranquilla', 'Disponible', '2026-05-01', null, 'RENTANDES', null, null, null, null, '2027-02-11', '2026-10-20', true, 'Liberty', '1/4', 66977, 62217, 10000, null, 'Parqueadero SIA Juan Mina', null),
  ('LZL873', 'RENAULT KANGO 2023 MT 4X2 1,6 CC', 'Barranquilla', 'Disponible', '2026-05-01', null, 'RENTANDES', null, null, null, null, '2026-07-20', '2026-12-17', true, 'Allianz', '1/4', 39781, 39311, 10000, null, 'INGECOSMOS', null),
  ('LZL879', 'RENAULT KANGO 2023 MT 4X2 1,6 CC', 'Bogotá', 'Disponible', '2026-05-01', null, 'RENTANDES', null, null, null, null, '2026-10-27', '2026-12-18', true, 'Mapfre', '1/4', 55746, 49751, 10000, 'CORREO AUTORIZACION  - VERIFICAR GPS', 'BERGE VIGIA', 'MOSQUERA'),
  ('LZL880', 'RENAULT KANGO 2023 MT 4X2 1,6 CC', 'Bogotá', 'Disponible', '2026-05-01', null, 'RENTANDES', null, null, null, null, '2026-10-11', '2027-01-19', true, 'BOLIVAR', '1/4', 13159, 12099, 10000, 'CORREO AUTORIZACION', 'BERGE VIGIA', 'MOSQUERA'),
  ('LZL881', 'RENAULT KANGO 2023 MT 4X2 1,6 CC', 'Bogotá', 'Disponible', '2026-05-01', null, 'RENTANDES', null, null, null, null, '2026-09-27', '2027-02-16', true, 'Sura', 'Lleno', 24716, 22538, 10000, null, 'SANAUTOS', null),
  ('NFV258', 'SUZUKI GRAND VITARA AT HIBRIDA 2024 1.4 CC', 'Bogotá', 'Disponible', '2026-05-01', null, 'RENTANDES', null, null, null, null, '2026-11-04', '2026-12-16', true, 'Seguros Bolívar', '1/4', 18399, 16320, 10000, 'Revisión preventiva y frenos', 'BERGE VIGIA', 'MOSQUERA');
-- PASO 13 — corrige tipo_vehiculo de los 24 vehiculos del seed original.
-- El INSERT de 08_seed.sql nunca listo la columna tipo_vehiculo, asi que las 24 filas
-- quedaron con el default del schema ('Automovil') sin importar que casi todas son
-- SUV/pickup/furgoneta reales. Corregido a mano a partir del texto real de `modelo`
-- (Automovil / Camioneta / Pickup son los 3 unicos valores que usa la UI, ver
-- VehicleTypeIcon.jsx y el <select> de Solicitudes.jsx).

update vehiculos set tipo_vehiculo = 'Camioneta' where placa in (
  'LHV966', -- Ford Escape Hibrida (SUV)
  'NFZ931', 'NFV258', 'LHT164', -- Suzuki Grand Vitara (SUV)
  'LUX232', -- Chevrolet Captiva (SUV)
  'LQW524', -- Renault Duster (SUV)
  'LQL065', 'LZL869', 'LZL872', 'LZL873', 'LZL879', 'LZL880', 'LZL881' -- Renault Kangoo (furgoneta, techo alto)
);

update vehiculos set tipo_vehiculo = 'Pickup' where placa in (
  'LHV915', 'LHV917', 'LQS678', 'LQS688', 'LQS690', -- Volkswagen Amarok
  'LQS871', -- Chevrolet Colorado
  'LQT234', 'LQT236', 'LUY174', 'LUY210', -- JAC T8
  'LQT877' -- Renault Duster Oroch
);

-- El resto (ninguno en este seed) se queda en el default 'Automovil'.
