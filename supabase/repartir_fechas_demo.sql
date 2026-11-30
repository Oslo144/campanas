-- Reparte en el tiempo los datos de DEMOSTRACIÓN que ya están en tu Supabase
-- para que el gráfico "Recaudación de los últimos 12 meses" muestre varios meses.
-- Solo toca filas de demo (id < 1000000). Los datos reales usan ids mayores y NO se modifican.
-- No borra nada ni cambia montos, estados, usuarios ni campañas: solo cambia fechas.

begin;

-- 1) Campañas demo: creadas entre hace ~1,5 y ~11 meses (las pendientes se dejan igual)
update campanas
set creada_en = now() - make_interval(days => 45 + (id * 37 % 285)::int)
where id < 1000000 and estado <> 'pendiente';

-- 2) Aportes demo: repartidos entre la creación de su campaña y ayer (los pendientes, en las últimas 48 h)
with nuevo as (
  select a.id,
         case when a.estado = 'pendiente'
              then now() - random() * interval '2 days'
              else c.creada_en + random() * (now() - interval '1 day' - c.creada_en) end as f
  from aportes a
  join campanas c on c.id = a.campana_id
  where a.id < 1000000
)
update aportes a
set fecha = n.f,
    revisado_en = case when a.estado = 'pendiente' then null else n.f end
from nuevo n
where a.id = n.id;

-- 3) Avances, gastos y comentarios demo: que no queden fechados antes de crearse la campaña
update avances v
set fecha = c.creada_en + random() * (now() - c.creada_en)
from campanas c
where c.id = v.campana_id and v.id < 1000000;

update gastos g
set fecha = v.fecha
from avances v
where v.id = g.avance_id and g.id < 1000000;

update comentarios m
set fecha = c.creada_en + random() * (now() - c.creada_en)
from campanas c
where c.id = m.campana_id and m.id < 1000000;

commit;

-- Verificación (ejecútala aparte): aportes confirmados por mes
-- select to_char(date_trunc('month', coalesce(revisado_en, fecha)), 'YYYY-MM') as mes, count(*) as aportes, sum(monto) as total
-- from aportes where estado = 'confirmado' group by 1 order by 1;
