-- COMPLETAR LOS PROCESOS PENDIENTES DE LA FLOTA (datos de prueba, 23/12/2026)
--
-- Termina automáticamente todo lo que quedó a medias, como si el cliente hubiera firmado, para que ningún
-- vehículo quede "En proceso" y todos los flujos se puedan seguir de punta a punta:
--   * "En proceso de entrega"   -> queda Asignado. Si le faltaba el acta de entrega, se crea una (sin fotos).
--   * "En proceso de recepción" -> queda Disponible (recepción aceptada, como al revisarla en Flota).
--   * Las actas que esperaban la firma del cliente quedan firmadas (firma automática, sin imagen de firma).
--     Si era un acta de recibido, su vehículo termina la devolución y queda Disponible.
--   * Los vehículos Asignados que no tenían acta de entrega en la app (por ejemplo, los que se cargaron antes de
--     usarla) quedan con una, firmada: sin ella no se les podría hacer el acta de recibido.
--   * Los vehículos Disponibles o en Taller que tenían un acta de entrega sin cerrar quedan con su acta de
--     recibido automática: si no, la base de datos no dejaría hacerles una nueva acta de entrega.
-- No se borra ni se elimina nada. Las actas automáticas dicen en sus observaciones que son automáticas.
-- Los cambios de estado los hacen los mismos triggers de la app (el del acta firmada y el del historial).
--
-- Cómo correrlo: Supabase -> SQL Editor -> pegar todo este archivo -> Run. Va en una transacción: si algo
-- falla, no cambia nada. Al final muestra cómo quedó la flota. Si se vuelve a correr, no hace nada nuevo.

begin;

-- Autor de las actas que se crean: el primer Administrador general.
create temp table completar_admin on commit drop as
  select id from profiles where role = 'admin' order by created_at, email limit 1;

do $$ begin
  if not exists (select 1 from completar_admin) then
    raise exception 'No hay ningún Administrador general en profiles: no se cambió nada.';
  end if;
end $$;

-- Entrega abierta = acta de entrega (no eliminada) que todavía no tiene su acta de recibido.
create temp table completar_abiertas on commit drop as
  select e.id, e.placa from actas e
  where e.tipo = 'Entrega' and e.eliminada_en is null
    and not exists (select 1 from actas x where x.acta_entrega_id = e.id and x.eliminada_en is null);

-- 1. Vehículos "En proceso de entrega" o Asignados sin entrega abierta: se les crea el acta de entrega (sin firmar
--    todavía; se firma en el paso 3 junto con las demás). Toma el checklist del estado actual del vehículo, o todo
--    en Bueno.
insert into actas (tipo, placa, fecha, cliente, conductor, kilometraje, nivel_combustible, checklist, observaciones,
                   fotos_urls, creada_por)
select 'Entrega', v.placa, coalesce(v.fecha_inicio, current_date), v.cliente, 'Conductor (automático)', v.km_actual,
  case when v.nivel_combustible in ('Lleno', '3/4', '1/2', '1/4', 'Reserva') then v.nivel_combustible else '1/2' end,
  coalesce(
    (select ve.checklist from vehiculo_estados ve where ve.placa = v.placa order by ve.created_at desc limit 1),
    '{"Carrocería":{"estado":"Bueno","obs":"","partes":{"Puerta delantera izquierda":{"estado":"Bueno","obs":""},"Puerta delantera derecha":{"estado":"Bueno","obs":""},"Puerta trasera izquierda":{"estado":"Bueno","obs":""},"Puerta trasera derecha":{"estado":"Bueno","obs":""},"Capó":{"estado":"Bueno","obs":""},"Baúl":{"estado":"Bueno","obs":""},"Techo":{"estado":"Bueno","obs":""},"Guardabarro delantero izquierdo":{"estado":"Bueno","obs":""},"Guardabarro delantero derecho":{"estado":"Bueno","obs":""},"Costado izquierdo":{"estado":"Bueno","obs":""},"Costado derecho":{"estado":"Bueno","obs":""},"Bumper delantero":{"estado":"Bueno","obs":""},"Bumper trasero":{"estado":"Bueno","obs":""}}},"Llantas":{"estado":"Bueno","obs":"","partes":{"Posición 1 — Delantera izquierda":{"estado":"Bueno","obs":""},"Posición 2 — Delantera derecha":{"estado":"Bueno","obs":""},"Posición 3 — Trasera derecha":{"estado":"Bueno","obs":""},"Posición 4 — Trasera izquierda":{"estado":"Bueno","obs":""},"Posición 5 — Repuesto":{"estado":"Bueno","obs":""}}},"Interior":{"estado":"Bueno","obs":"","partes":{"Tapizados":{"estado":"Bueno","obs":""},"Carteras de puertas":{"estado":"Bueno","obs":""},"Techo":{"estado":"Bueno","obs":""},"Volante":{"estado":"Bueno","obs":""},"Palanca de cambios":{"estado":"Bueno","obs":""},"Tablero de instrumentos":{"estado":"Bueno","obs":""}}},"Luces":{"estado":"Bueno","obs":"","partes":{"Delanteras":{"estado":"Bueno","obs":""},"Traseras":{"estado":"Bueno","obs":""},"Interiores":{"estado":"Bueno","obs":""}}},"Documentos en el vehículo":{"estado":"Bueno","obs":"","partes":{"SOAT":{"estado":"Vigente","obs":""},"Tecnomecánica":{"estado":"Vigente","obs":""},"Póliza todo riesgo":{"estado":"Vigente","obs":""},"Tarjeta de propiedad":{"estado":"Vigente","obs":""}}},"Kit de carretera":{"estado":"Bueno","obs":"","partes":{"Botiquín":{"estado":"Bueno","obs":""},"Extintor":{"estado":"Bueno","obs":""},"Chaleco":{"estado":"Bueno","obs":""},"Linterna":{"estado":"Bueno","obs":""},"Conos":{"estado":"Bueno","obs":""},"Herramienta":{"estado":"Bueno","obs":""},"Gato":{"estado":"Bueno","obs":""},"Cruceta":{"estado":"Bueno","obs":""},"Tacos de seguridad":{"estado":"Bueno","obs":""}}}}'::jsonb),
  'Acta de entrega creada automáticamente para completar el proceso (datos de prueba, sin fotos).',
  '{}', (select id from completar_admin)
from vehicles v
where v.estado in ('En proceso de entrega', 'Asignado')
  and not exists (select 1 from completar_abiertas a where a.placa = v.placa)
  -- Si ya tiene un acta de recibido sin firmar, va de vuelta: se firma en el paso 3 y no necesita otra entrega.
  and not exists (select 1 from actas r where r.tipo = 'Recibido' and r.placa = v.placa and not r.bloqueada and r.eliminada_en is null)
order by v.placa;

-- 2. Vehículos Disponibles, en Taller o ya devueltos con una entrega abierta: se cierra con un acta de recibido
--    automática (se firma en el paso 3; como el vehículo no está Asignado, no le cambia el estado).
insert into actas (tipo, placa, fecha, cliente, conductor, kilometraje, nivel_combustible, checklist, observaciones,
                   fotos_urls, creada_por, acta_entrega_id)
select 'Recibido', v.placa, current_date, e.cliente, e.conductor, v.km_actual,
  case when v.nivel_combustible in ('Lleno', '3/4', '1/2', '1/4', 'Reserva') then v.nivel_combustible else '1/2' end,
  e.checklist,
  'Acta de recibido creada automáticamente para cerrar la entrega pendiente (datos de prueba, sin fotos).',
  '{}', (select id from completar_admin), e.id
from vehicles v
join completar_abiertas a on a.placa = v.placa
join actas e on e.id = a.id
where v.estado in ('Disponible', 'Taller', 'En proceso de recepción')
order by v.placa;

-- 3. Firma automática de las actas sin firma: primero las entregas (el vehículo pasa a Asignado) y luego los
--    recibidos (el vehículo pasa a En proceso de recepción). El trigger actas_firma_mueve_vehiculo hace el cambio.
update actas set bloqueada = true, nombre_cliente = coalesce(nombre_cliente, 'Firma automática (datos de prueba)')
where tipo = 'Entrega' and not bloqueada and eliminada_en is null;

update actas set bloqueada = true, nombre_cliente = coalesce(nombre_cliente, 'Firma automática (datos de prueba)')
where tipo = 'Recibido' and not bloqueada and eliminada_en is null;

-- 4. Si algún vehículo sigue "En proceso de entrega" con su entrega ya firmada (firmada antes de que existiera ese
--    paso), queda Asignado.
update vehicles set estado = 'Asignado' where estado = 'En proceso de entrega';

-- 5. "En proceso de recepción": se acepta la recepción y queda Disponible, igual que revisar_recepcion (paso 29).
update historial h set novedades_retorno = 'Recepción aceptada automáticamente (datos de prueba).'
where h.id in (
  select distinct on (h2.placa) h2.id
  from historial h2 join vehicles v on v.placa = h2.placa
  where v.estado = 'En proceso de recepción' and h2.tipo = 'Asignado' and h2.fecha_devolucion_real is not null
  order by h2.placa, h2.fecha_devolucion_real desc, h2.created_at desc);

update vehicles set
  estado = 'Disponible', cliente = null, admin_flota = null, fecha_inicio = null, fecha_fin = null,
  placa_sustituida = null, novedades_asignacion = null
where estado = 'En proceso de recepción';

-- 6. Revisión final.
do $$ begin
  if exists (select 1 from vehicles where estado like 'En proceso%') then
    raise exception 'Quedó un vehículo en proceso: no se cambió nada.';
  end if;
  if exists (select 1 from actas where not bloqueada and eliminada_en is null) then
    raise exception 'Quedó un acta sin firma: no se cambió nada.';
  end if;
  -- Asignado <=> tiene su entrega abierta (para poder hacerle el recibido); los demás, sin entrega abierta.
  if exists (
    select 1 from vehicles v
    where (v.estado = 'Asignado') <> exists (
      select 1 from actas e
      where e.tipo = 'Entrega' and e.placa = v.placa and e.eliminada_en is null
        and not exists (select 1 from actas x where x.acta_entrega_id = e.id and x.eliminada_en is null))
  ) then
    raise exception 'Quedó un vehículo con sus actas sin cuadrar: no se cambió nada.';
  end if;
end $$;

commit;

-- Cómo quedó la flota.
select estado, count(*) as vehiculos, string_agg(placa, ', ' order by placa) as placas
from vehicles group by estado
order by array_position(array['Disponible', 'Asignado', 'Taller'], estado);
