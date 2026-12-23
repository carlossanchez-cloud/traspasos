-- REINICIO DE LA FLOTA DE PRUEBAS (pedido de Alejo, 23/12/2026)
--
-- Deja la flota lista para probar los flujos completos de nuevo:
--   * 5 vehículos en Taller
--   * 6 vehículos Asignados
--   * el resto Disponible
--   * NINGUNO queda "En proceso de entrega" ni "En proceso de recepción".
-- Los vehículos se escogen al azar, con dos preferencias para que todo quede coherente: para Taller, primero los
-- que ya están en taller; para Asignado, primero los que ya están asignados con su acta de entrega firmada.
--
-- Qué pasa con las actas (no se borra nada: se marcan como eliminadas, con motivo, y quedan en el filtro
-- "Eliminadas" de Actas):
--   * Las actas sin firma del cliente se eliminan (y con ellas el número rojo de "Actas incompletas").
--   * Las actas de entrega abiertas (sin recibido) de los vehículos que quedan Disponibles o en Taller se
--     eliminan: si no, la base de datos no dejaría hacerles una nueva acta de entrega.
--   * Cada vehículo Asignado queda con un acta de entrega firmada y abierta, para poder seguir el flujo: crear el
--     acta de recibido, que el cliente la firme y revisar la recepción. Si no la tenía, se crea un acta de
--     entrega DE PRUEBA (sin fotos ni firmas, marcada como firmada) con el estado actual del vehículo.
-- Las solicitudes no se tocan. El historial de préstamos lo lleva el trigger de siempre (vehicles_track_history).
--
-- Necesita los pasos SQL 21, 25, 29 y 31 ya corridos.
-- Cómo correrlo: Supabase → SQL Editor → pegar todo este archivo → Run. Va en una transacción: si algo falla, no
-- cambia nada. Al final muestra cómo quedó la flota. Se puede volver a correr (vuelve a repartir al azar).

begin;

-- Quien queda como autor de lo que hace este script: el primer Administrador general.
create temp table reinicio_admin on commit drop as
  select id, email from profiles where role = 'admin' order by created_at, email limit 1;

do $$ begin
  if not exists (select 1 from reinicio_admin) then
    raise exception 'No hay ningún Administrador general en profiles: no se cambió nada.';
  end if;
end $$;

-- 1. Reparto al azar -----------------------------------------------------------------------------------------
create temp table reinicio_reparto on commit drop as
with base as (
  select v.placa, v.estado,
    exists (
      select 1 from actas e
      where e.tipo = 'Entrega' and e.placa = v.placa and e.eliminada_en is null and e.bloqueada
        and not exists (select 1 from actas x where x.acta_entrega_id = e.id and x.eliminada_en is null)
    ) as entrega_firmada_abierta,
    random() as azar
  from vehicles v
),
taller as (
  select placa from base order by (estado = 'Taller') desc, azar limit 5
),
asignados as (
  select placa from base where placa not in (select placa from taller)
  order by (estado = 'Asignado' and entrega_firmada_abierta) desc, azar limit 6
)
select b.placa, b.estado as antes,
  case when b.placa in (select placa from taller) then 'Taller'
       when b.placa in (select placa from asignados) then 'Asignado'
       else 'Disponible' end as destino,
  -- Asignados que ya lo estaban con su entrega firmada: se dejan tal cual (cliente, fechas y acta).
  (b.estado = 'Asignado' and b.entrega_firmada_abierta) as se_conserva,
  row_number() over (order by b.placa) as n
from base b;

-- 2. Actas -----------------------------------------------------------------------------------------------------
-- 2a. Actas sin firma del cliente.
update actas a set
  eliminada_en = now(), eliminada_por = (select id from reinicio_admin), eliminada_por_email = (select email from reinicio_admin),
  motivo_eliminacion = 'Reinicio de la flota de pruebas: acta sin firma del cliente.'
where a.eliminada_en is null and not a.bloqueada;

-- 2b. Entregas que quedan abiertas (sin recibido) de vehículos que no quedan Asignados, y de Asignados que no se
-- conservan (se les hace una entrega de prueba nueva).
update actas e set
  eliminada_en = now(), eliminada_por = (select id from reinicio_admin), eliminada_por_email = (select email from reinicio_admin),
  motivo_eliminacion = 'Reinicio de la flota de pruebas: entrega sin acta de recibido de un vehículo que se reasignó.'
from reinicio_reparto r
where e.placa = r.placa and not r.se_conserva
  and e.tipo = 'Entrega' and e.eliminada_en is null
  and not exists (select 1 from actas x where x.acta_entrega_id = e.id and x.eliminada_en is null);

-- 2c. Recibidos que apuntan a una entrega eliminada (quedarían sueltos).
update actas r set
  eliminada_en = now(), eliminada_por = (select id from reinicio_admin), eliminada_por_email = (select email from reinicio_admin),
  motivo_eliminacion = 'Reinicio de la flota de pruebas: su acta de entrega se eliminó.'
where r.tipo = 'Recibido' and r.eliminada_en is null
  and exists (select 1 from actas e where e.id = r.acta_entrega_id and e.eliminada_en is not null);

-- 3. Vehículos -------------------------------------------------------------------------------------------------
-- Los que quedan Disponibles o en Taller quedan sin cliente ni fechas (como al revisar una recepción). Los Asignados
-- que ya lo estaban conservan su cliente y fechas; a los demás se les pone un cliente de prueba.
update vehicles v set
  estado = r.destino,
  cliente = case when r.destino <> 'Asignado' then null
    when r.antes = 'Asignado' and v.cliente is not null then v.cliente
    else (array['Bavaria', 'Colgate', 'Securitas', 'Eurofarma', 'Vestas', 'Trane'])[1 + (r.n % 6)::int] || ' (prueba)' end,
  admin_flota = case when r.destino <> 'Asignado' then null
    when r.antes = 'Asignado' and v.cliente is not null then v.admin_flota else 'Prueba' end,
  fecha_inicio = case when r.destino <> 'Asignado' then null
    when r.antes = 'Asignado' and v.cliente is not null and v.fecha_inicio is not null then v.fecha_inicio
    else current_date - (1 + (r.n % 9))::int end,
  fecha_fin = case when r.destino <> 'Asignado' then null
    when r.antes = 'Asignado' and v.cliente is not null and v.fecha_inicio is not null then v.fecha_fin
    else current_date + (4 + (r.n % 15))::int end,
  placa_sustituida = case when r.destino <> 'Asignado' then null
    when r.antes = 'Asignado' and v.cliente is not null then v.placa_sustituida else 'PRB' || lpad(r.n::text, 3, '0') end,
  novedades_asignacion = case when r.destino <> 'Asignado' then null
    when r.antes = 'Asignado' and v.cliente is not null then v.novedades_asignacion
    else 'Asignación de prueba (reinicio de la flota).' end
from reinicio_reparto r
where v.placa = r.placa and not r.se_conserva
  -- Los que ya están en Taller o Disponible y se quedan igual no se tocan.
  and not (r.antes = r.destino and r.destino in ('Taller', 'Disponible'));

-- 4. Acta de entrega de prueba (firmada) para cada Asignado nuevo ------------------------------------------------
insert into actas (tipo, placa, fecha, cliente, conductor, kilometraje, nivel_combustible, checklist, observaciones,
                   fotos_urls, creada_por, bloqueada, nombre_cliente)
select 'Entrega', v.placa, v.fecha_inicio, v.cliente, 'Conductor de prueba', v.km_actual,
  case when v.nivel_combustible in ('Lleno', '3/4', '1/2', '1/4', 'Reserva') then v.nivel_combustible else '1/2' end,
  coalesce(
    (select ve.checklist from vehiculo_estados ve where ve.placa = v.placa order by ve.created_at desc limit 1),
    '{"Carrocería":{"estado":"Bueno","obs":"","partes":{"Puerta delantera izquierda":{"estado":"Bueno","obs":""},"Puerta delantera derecha":{"estado":"Bueno","obs":""},"Puerta trasera izquierda":{"estado":"Bueno","obs":""},"Puerta trasera derecha":{"estado":"Bueno","obs":""},"Capó":{"estado":"Bueno","obs":""},"Baúl":{"estado":"Bueno","obs":""},"Techo":{"estado":"Bueno","obs":""},"Guardabarro delantero izquierdo":{"estado":"Bueno","obs":""},"Guardabarro delantero derecho":{"estado":"Bueno","obs":""},"Costado izquierdo":{"estado":"Bueno","obs":""},"Costado derecho":{"estado":"Bueno","obs":""},"Bumper delantero":{"estado":"Bueno","obs":""},"Bumper trasero":{"estado":"Bueno","obs":""}}},"Llantas":{"estado":"Bueno","obs":"","partes":{"Posición 1 — Delantera izquierda":{"estado":"Bueno","obs":""},"Posición 2 — Delantera derecha":{"estado":"Bueno","obs":""},"Posición 3 — Trasera derecha":{"estado":"Bueno","obs":""},"Posición 4 — Trasera izquierda":{"estado":"Bueno","obs":""},"Posición 5 — Repuesto":{"estado":"Bueno","obs":""}}},"Interior":{"estado":"Bueno","obs":"","partes":{"Tapizados":{"estado":"Bueno","obs":""},"Carteras de puertas":{"estado":"Bueno","obs":""},"Techo":{"estado":"Bueno","obs":""},"Volante":{"estado":"Bueno","obs":""},"Palanca de cambios":{"estado":"Bueno","obs":""},"Tablero de instrumentos":{"estado":"Bueno","obs":""}}},"Luces":{"estado":"Bueno","obs":"","partes":{"Delanteras":{"estado":"Bueno","obs":""},"Traseras":{"estado":"Bueno","obs":""},"Interiores":{"estado":"Bueno","obs":""}}},"Documentos en el vehículo":{"estado":"Bueno","obs":"","partes":{"SOAT":{"estado":"Vigente","obs":""},"Tecnomecánica":{"estado":"Vigente","obs":""},"Póliza todo riesgo":{"estado":"Vigente","obs":""},"Tarjeta de propiedad":{"estado":"Vigente","obs":""}}},"Kit de carretera":{"estado":"Bueno","obs":"","partes":{"Botiquín":{"estado":"Bueno","obs":""},"Extintor":{"estado":"Bueno","obs":""},"Chaleco":{"estado":"Bueno","obs":""},"Linterna":{"estado":"Bueno","obs":""},"Conos":{"estado":"Bueno","obs":""},"Herramienta":{"estado":"Bueno","obs":""},"Gato":{"estado":"Bueno","obs":""},"Cruceta":{"estado":"Bueno","obs":""},"Tacos de seguridad":{"estado":"Bueno","obs":""}}}}'::jsonb),
  'Acta de entrega DE PRUEBA creada al reiniciar la flota: sin fotos ni firmas.',
  '{}', (select id from reinicio_admin), true, 'Cliente de prueba'
from vehicles v
join reinicio_reparto r on r.placa = v.placa
where r.destino = 'Asignado' and not r.se_conserva
order by v.placa;

-- 5. Revisión: ningún vehículo en proceso y cada Asignado con su entrega firmada y abierta ------------------------
do $$ begin
  if exists (select 1 from vehicles where estado like 'En proceso%') then
    raise exception 'Quedó un vehículo en proceso: no se cambió nada.';
  end if;
  if exists (
    select 1 from vehicles v where v.estado = 'Asignado' and not exists (
      select 1 from actas e where e.tipo = 'Entrega' and e.placa = v.placa and e.eliminada_en is null and e.bloqueada
        and not exists (select 1 from actas x where x.acta_entrega_id = e.id and x.eliminada_en is null))
  ) then
    raise exception 'Quedó un vehículo Asignado sin acta de entrega firmada: no se cambió nada.';
  end if;
end $$;

commit;

-- Cómo quedó la flota.
select estado, count(*) as vehiculos, string_agg(placa, ', ' order by placa) as placas
from vehicles group by estado
order by array_position(array['Disponible', 'Asignado', 'Taller'], estado);
