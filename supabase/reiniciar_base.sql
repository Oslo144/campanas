-- =====================================================================
-- Red de Esperanza · REINICIO COMPLETO + DATOS DE PRUEBA (todo en un solo script)
-- BORRA todas las tablas de la app y las crea de nuevo, y luego inserta 20 registros de prueba
-- (20 usuarios, 20 campañas con sus aportes, avances, gastos, comentarios, etc.).
-- NO borra las cuentas de Supabase Auth: las que ya existen recuperan su perfil (como donante).
-- Cuentas de prueba con login (se crean aquí):
--     admin@demo.bo        / Admin12345   (administrador)
--     organizador@demo.bo  / Demo12345    (organizador)
--     donante@demo.bo      / Demo12345    (donante)
-- Supabase → SQL Editor → New query → pegar todo → Run. Se puede repetir cuantas veces quieras (no duplica nada).
-- =====================================================================
-- =====================================================================

-- 1) borrar lo anterior
drop view if exists usuarios_publicos;
drop table if exists usuario_insignias, insignias, reacciones, favoritos, notificaciones, reportes, comprobantes, gastos, avances, comentarios, aportes, cuentas_pago, campanas, categorias, tokens_recuperacion, bitacora, usuarios cascade;
drop function if exists verificar_clave_antigua(text,text); drop function if exists reclamar_cuenta(text);
drop function if exists limpiar_datos_app() cascade; drop function if exists crear_usuarios_prueba() cascade; drop function if exists bitacora_inmutable() cascade; drop function if exists proteger_usuario() cascade;
drop function if exists mi_id() cascade; drop function if exists es_admin() cascade;

-- 2) tablas nuevas
create table categorias(id bigint primary key, nombre text unique not null, color text);
create table usuarios(
  id bigint primary key, auth_id uuid unique references auth.users(id) on delete set null,
  nombre text not null, email text unique, rol text not null default 'donante' check (rol in ('donante','organizador','admin')),
  foto text default '', bio text default '', activo boolean not null default true, motivo_suspension text default '', creado_en timestamptz not null default now());
create table campanas(
  id bigint primary key, titulo text not null, descripcion text default '', categoria_id bigint references categorias(id),
  organizador_id bigint not null references usuarios(id) on delete cascade, foto text default '', qr text default '',
  meta_monto numeric(14,2) not null check (meta_monto > 0), recaudado numeric(14,2) not null default 0, total_aportes int not null default 0,
  estado text not null default 'pendiente' check (estado in ('pendiente','activa','cumplida','cerrada','finalizada','rechazada','suspendida')),
  verificada boolean default false, observaciones text, hito int default 0, fecha_limite date, creada_en timestamptz not null default now(),
  banco text, titular text, numero_cuenta text);
create table aportes(
  id bigint primary key, campana_id bigint not null references campanas(id) on delete cascade, usuario_id bigint not null references usuarios(id) on delete cascade,
  monto numeric(14,2) not null check (monto > 0), anonimo boolean default false, mensaje text default '',
  estado text not null default 'pendiente' check (estado in ('pendiente','confirmado','rechazado')), fecha timestamptz not null default now(), revisado_en timestamptz,
  nro_operacion text, hash text, motivo_rechazo text, codigo_certificado text unique);
create unique index ux_aportes_nro on aportes(nro_operacion) where nro_operacion is not null and estado <> 'rechazado';
create unique index ux_aportes_hash on aportes(hash) where hash is not null and estado <> 'rechazado';
create table comprobantes(aporte_id bigint primary key references aportes(id) on delete cascade, imagen text not null);
create table avances(id bigint primary key, campana_id bigint not null references campanas(id) on delete cascade, texto text not null, foto text default '', fecha timestamptz not null default now());
create table gastos(id bigint primary key, campana_id bigint not null references campanas(id) on delete cascade, avance_id bigint references avances(id) on delete cascade,
  concepto text not null, monto numeric(14,2) not null check (monto > 0), factura_url text, fecha timestamptz not null default now());
create table comentarios(id bigint primary key, campana_id bigint not null references campanas(id) on delete cascade, usuario_id bigint not null references usuarios(id) on delete cascade, texto text not null, fecha timestamptz not null default now());
create table reacciones(avance_id bigint references avances(id) on delete cascade, usuario_id bigint references usuarios(id) on delete cascade, tipo text check (tipo in ('corazon','aplauso')), primary key(avance_id,usuario_id,tipo));
create table favoritos(usuario_id bigint references usuarios(id) on delete cascade, campana_id bigint references campanas(id) on delete cascade, primary key(usuario_id,campana_id));
create table notificaciones(id bigint primary key, usuario_id bigint not null references usuarios(id) on delete cascade, campana_id bigint references campanas(id) on delete set null, texto text not null, leida boolean default false, fecha timestamptz not null default now());
create table reportes(id bigint primary key, campana_id bigint not null references campanas(id) on delete cascade, usuario_id bigint references usuarios(id) on delete set null,
  motivo text check (motivo in ('fraude','informacion_falsa','contenido_indebido','otro')), detalle text default '', estado text default 'pendiente' check (estado in ('pendiente','atendido','desestimado')),
  respuesta text default '', creado_en timestamptz not null default now(), resuelto_en timestamptz);
create table bitacora(id bigint primary key, fecha timestamptz not null default now(), actor_id bigint, actor text, accion text, entidad text, entidad_id bigint, detalle jsonb default '{}');
create table usuario_insignias(usuario_id bigint references usuarios(id) on delete cascade, codigo text, otorgada_en timestamptz default now(), primary key(usuario_id,codigo));
create index ix_camp_estado on campanas(estado, creada_en desc); create index ix_aportes_c on aportes(campana_id, estado); create index ix_coment_c on comentarios(campana_id, fecha desc);

insert into categorias(id,nombre,color) values (1,'salud','#f43f5e'),(2,'educacion','#60a5fa'),(3,'emergencia','#f59e0b'),(4,'animales','#34d399'),(5,'deporte','#fb923c'),(6,'cultura','#a78bfa'),(7,'medio ambiente','#4ade80'),(8,'vivienda','#38bdf8'),(9,'alimentacion','#facc15'),(10,'discapacidad','#f472b6'),(11,'adultos mayores','#94a3b8'),(12,'ninez','#fb7185'),(13,'comunidad','#2dd4bf'),(14,'reconstruccion','#fbbf24'),(15,'salud mental','#c084fc'),(16,'rescate animal','#86efac'),(17,'bomberos','#ef4444'),(18,'arte','#e879f9'),(19,'tecnologia','#22d3ee'),(20,'mujeres','#f9a8d4');

-- 3) funciones auxiliares y protección de roles
create function mi_id() returns bigint language sql stable security definer set search_path=public as $$ select id from usuarios where auth_id=auth.uid() limit 1 $$;
create function es_admin() returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from usuarios where auth_id=auth.uid() and rol='admin' and activo) $$;
create function proteger_usuario() returns trigger language plpgsql as $$
begin
  if auth.uid() is not null and not es_admin() and (new.rol is distinct from old.rol or new.activo is distinct from old.activo or new.auth_id is distinct from old.auth_id) then
    raise exception 'Solo un administrador puede cambiar rol o estado de una cuenta'; end if;
  return new;
end $$;
create trigger t_proteger_usuario before update on usuarios for each row execute function proteger_usuario();
create function bitacora_inmutable() returns trigger language plpgsql as $$ begin raise exception 'La bitácora de auditoría es inmutable'; end $$;
create trigger tg_bitacora_inmutable before update or delete on bitacora for each row execute function bitacora_inmutable();
create view usuarios_publicos as select id,nombre,rol,foto,bio,activo,creado_en from usuarios;

-- 4) seguridad por filas (RLS)
do $$ declare t text; begin
  foreach t in array array['categorias','usuarios','campanas','aportes','comprobantes','avances','gastos','comentarios','reacciones','favoritos','notificaciones','reportes','bitacora','usuario_insignias'] loop
    execute format('alter table %I enable row level security', t); end loop;
  foreach t in array array['categorias','avances','gastos','comentarios','reacciones','usuario_insignias'] loop
    execute format('create policy lectura_pub on %I for select to anon, authenticated using (true)', t); end loop;
  foreach t in array array['campanas','aportes','comprobantes','avances','gastos','comentarios','reacciones','favoritos','reportes','usuario_insignias'] loop
    execute format('create policy esc_ins on %I for insert to authenticated with check (true)', t);
    execute format('create policy esc_upd on %I for update to authenticated using (true) with check (true)', t);
    execute format('create policy esc_del on %I for delete to authenticated using (true)', t); end loop;
end $$;
create policy lectura_anon on campanas for select to anon using (estado in ('activa','cumplida','finalizada','cerrada'));
create policy lectura_auth on campanas for select to authenticated using (true);
create policy lectura_anon on aportes for select to anon using (estado='confirmado');
create policy lectura_auth on aportes for select to authenticated using (true);
create policy lectura_auth on usuarios for select to authenticated using (true);
create policy lectura_auth on favoritos for select to authenticated using (true);
create policy lectura_prop on notificaciones for select to authenticated using (usuario_id = mi_id());
create policy esc_ins on notificaciones for insert to authenticated with check (true);
create policy esc_upd on notificaciones for update to authenticated using (usuario_id = mi_id()) with check (usuario_id = mi_id());
create policy lectura_rep on reportes for select to authenticated using (es_admin() or usuario_id = mi_id());
create policy lectura_bit on bitacora for select to authenticated using (es_admin());
create policy esc_ins on bitacora for insert to authenticated with check (true);
create policy lectura_comp on comprobantes for select to authenticated using (
  es_admin() or exists (select 1 from aportes a join campanas c on c.id=a.campana_id where a.id=aporte_id and (a.usuario_id=mi_id() or c.organizador_id=mi_id())));
create policy esc_ins on usuarios for insert to authenticated with check ((auth_id = auth.uid() and rol in ('donante','organizador')) or es_admin());
create policy esc_upd on usuarios for update to authenticated using (auth_id = auth.uid() or es_admin()) with check (auth_id = auth.uid() or es_admin());

grant usage on schema public to anon, authenticated;
grant select on all tables in schema public to anon, authenticated;
grant insert, update, delete on all tables in schema public to authenticated;
revoke update, delete on bitacora from authenticated;
grant select on usuarios_publicos to anon, authenticated;

-- 5) tiempo real
do $$ declare t text; begin foreach t in array array['campanas','aportes','comprobantes','avances','gastos','comentarios','reacciones','favoritos','notificaciones','reportes','usuarios','usuario_insignias','bitacora'] loop
  begin execute format('alter publication supabase_realtime add table public.%I', t); exception when others then null; end; end loop; end $$;


-- =====================================================================
-- 6) CUENTAS DE PRUEBA CON LOGIN REAL (auth.users + perfil)
-- =====================================================================
do $$
declare r record; v_auth uuid;
begin
  for r in select * from (values
      (900001::bigint, 'admin@demo.bo',       'Admin12345', 'Administración Demo', 'admin'),
      (900002::bigint, 'organizador@demo.bo', 'Demo12345',  'Organizador Demo',    'organizador'),
      (900003::bigint, 'donante@demo.bo',     'Demo12345',  'Donante Demo',        'donante')
    ) as t(id, email, pw, nombre, rol)
  loop
    select id into v_auth from auth.users where email = r.email;
    if v_auth is null then
      v_auth := gen_random_uuid();
      insert into auth.users(instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
          raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
          confirmation_token, recovery_token, email_change, email_change_token_new)
        values ('00000000-0000-0000-0000-000000000000', v_auth, 'authenticated', 'authenticated', r.email,
          extensions.crypt(r.pw, extensions.gen_salt('bf')), now(),
          '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('nombre', r.nombre, 'rol', r.rol), now(), now(),
          '', '', '', '');
      insert into auth.identities(id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
        values (gen_random_uuid(), v_auth, v_auth::text,
          jsonb_build_object('sub', v_auth::text, 'email', r.email, 'email_verified', true), 'email', now(), now(), now());
    end if;
    insert into usuarios(id, auth_id, nombre, email, rol, activo, creado_en)
      values (r.id, v_auth, r.nombre, r.email, r.rol, true, now() - interval '90 days')
      on conflict (email) do update set auth_id = excluded.auth_id, rol = excluded.rol, activo = true;
  end loop;
end $$;

-- 17 usuarios demo (sin login): 1-5 organizadores, 6-17 donantes
insert into usuarios(id, nombre, email, rol, creado_en)
select v.id, v.nombre, v.email, v.rol, now() - make_interval(days => 30 + (v.id * 7 % 50)::int)
from (values
(1,'Valeria Mamani','valeria.mamani0@demo.bo','organizador'),
(2,'Mateo Quispe','mateo.quispe1@demo.bo','organizador'),
(3,'Camila Flores','camila.flores2@demo.bo','organizador'),
(4,'Diego Choque','diego.choque3@demo.bo','organizador'),
(5,'Lucía Condori','lucia.condori4@demo.bo','organizador'),
(6,'Sebastián Vargas','sebastian.vargas5@demo.bo','donante'),
(7,'Daniela Rojas','daniela.rojas6@demo.bo','donante'),
(8,'Andrés Gutiérrez','andres.gutierrez7@demo.bo','donante'),
(9,'Fernanda Sánchez','fernanda.sanchez8@demo.bo','donante'),
(10,'Marco Torrez','marco.torrez9@demo.bo','donante'),
(11,'Paola Fernández','paola.fernandez10@demo.bo','donante'),
(12,'Rodrigo Poma','rodrigo.poma11@demo.bo','donante'),
(13,'Carla Villca','carla.villca12@demo.bo','donante'),
(14,'Gabriel Apaza','gabriel.apaza13@demo.bo','donante'),
(15,'Ximena Salazar','ximena.salazar14@demo.bo','donante'),
(16,'Javier Limachi','javier.limachi15@demo.bo','donante'),
(17,'Mariana Cruz','mariana.cruz16@demo.bo','donante')
) as v(id, nombre, email, rol);

-- Si alguna cuenta de Authentication ya usa el correo de un usuario demo, se vincula a ese usuario (así no choca el correo)
update usuarios x set auth_id = u.id from auth.users u where u.email = x.email and x.auth_id is null;

-- Cuentas que ya existían en Authentication (por ejemplo la tuya): recuperan su perfil como donante
insert into usuarios(id, auth_id, nombre, email, rol, activo)
select 1000000 + row_number() over (order by u.created_at), u.id,
       coalesce(nullif(u.raw_user_meta_data->>'nombre',''), split_part(u.email,'@',1)), u.email,
       case when u.raw_user_meta_data->>'rol' = 'organizador' then 'organizador' else 'donante' end, true
from auth.users u
where u.email is not null and not exists (select 1 from usuarios x where x.auth_id = u.id or x.email = u.email);

-- =====================================================================
-- 7) DATOS DE PRUEBA
-- =====================================================================
-- 20 campañas (organizadores: 900002 y 1-5)
insert into campanas(id, titulo, descripcion, categoria_id, organizador_id, foto, qr, meta_monto, estado, verificada, hito, fecha_limite, creada_en, banco, titular, numero_cuenta)
select v.id, v.titulo,
       'Ayúdanos a lograr "' || v.titulo || '". Cada aporte llega íntegro y publicaremos fotos y gastos para que veas cómo se usa.',
       k.id, v.org, v.foto, '', v.meta, v.estado, v.estado <> 'pendiente', 0,
       case v.estado when 'activa' then current_date + (7 + (v.id * 11) % 53)
                     when 'pendiente' then current_date + 45
                     else current_date - (2 + v.id % 18) end,
       now() - make_interval(days => (45 + v.id * 14)::int),
       (array['Banco Unión','Banco Mercantil','BNB','Banco Ganadero','BISA'])[1 + v.id % 5],
       u.nombre,
       '10' || (10000000 + (v.id * 7919) % 89999999)
from (values
(1,'Operación para Mateo','salud',15000,'activa','img/campanas/01-operacion-para-mateo.jpg',900002),
(2,'Útiles para una escuela rural','educacion',4000,'activa','img/campanas/02-utiles-escuela-rural.jpg',1),
(3,'Techo para las familias afectadas por la riada','emergencia',25000,'activa','img/campanas/03-techo-familias-riada.jpg',2),
(4,'Refugio Patitas Felices','animales',8000,'activa','img/campanas/04-refugio-patitas-felices.jpg',3),
(5,'Silla de ruedas para doña Carmen','discapacidad',3500,'cumplida','img/campanas/05-silla-de-ruedas-dona-carmen.jpg',4),
(6,'Biblioteca comunitaria en El Alto','educacion',6000,'activa','img/campanas/06-biblioteca-el-alto.jpg',5),
(7,'Incendio en la Chiquitania: ayuda inmediata','emergencia',30000,'activa','img/campanas/07-incendio-chiquitania.jpg',900002),
(8,'Esterilización gratuita de perros callejeros','animales',5000,'cumplida','img/campanas/08-esterilizacion-perros-callejeros.jpg',1),
(9,'Quimioterapia para Lucía','salud',20000,'activa','img/campanas/09-quimioterapia-para-lucia.jpg',2),
(10,'Computadoras para el colegio San Andrés','tecnologia',9000,'activa','img/campanas/10-computadoras-colegio-san-andres.jpg',3),
(11,'Comedor para adultos mayores','adultos mayores',7000,'activa','img/campanas/11-comedor-adultos-mayores.jpg',4),
(12,'Reforestación del cerro Mallasa','medio ambiente',4500,'cumplida','img/campanas/12-reforestacion-mallasa.jpg',5),
(13,'Prótesis para Diego','discapacidad',12000,'activa','img/campanas/13-protesis-para-diego.jpg',900002),
(14,'Kits escolares para niños de los Yungas','ninez',3000,'cumplida','img/campanas/14-kits-escolares-yungas.jpg',1),
(15,'Reconstrucción de casas tras el granizo','reconstruccion',18000,'activa','img/campanas/15-reconstruccion-granizo.jpg',2),
(16,'Cirugía para el perro Bruno','animales',2500,'cumplida','img/campanas/16-cirugia-perro-bruno.jpg',3),
(17,'Uniformes para la liga barrial de fútbol','deporte',2000,'activa','img/campanas/17-uniformes-liga-futbol.jpg',4),
(18,'Taller de música para jóvenes','cultura',3500,'activa','img/campanas/18-taller-de-musica.jpg',5),
(19,'Panel solar para la posta de salud rural','comunidad',14000,'pendiente','img/campanas/21-panel-solar-posta.jpg',900002),
(20,'Rescate de fauna en el Madidi','rescate animal',10000,'pendiente','img/campanas/22-rescate-fauna-madidi.jpg',1)
) as v(id, titulo, cat, meta, estado, foto, org)
join categorias k on k.nombre = v.cat
join usuarios u on u.id = v.org;

-- Aportes confirmados (6 a 10 por campaña; las "cumplidas" llegan al 100 %)
insert into aportes(id, campana_id, usuario_id, monto, anonimo, mensaje, estado, fecha, revisado_en, nro_operacion, hash, codigo_certificado)
select c.id*100+n, c.id, (array[6,7,8,9,10,11,12,13,14,15,16,17,900003])[1 + ((c.id*5 + n*11) % 13)],
       x.m, (n % 5 = 0),
       (array['¡Mucho ánimo!','Con todo mi cariño','Dios los bendiga','Fuerza, ustedes pueden','Gracias por esta iniciativa','Un granito de arena','Siempre juntos',''])[1 + ((c.id + n) % 8)],
       'confirmado', x.f, x.f, 'OP' || (100000 + (c.id*100+n) * 7), 'h' || (c.id*100+n), 'CS-' || upper(substr(md5((c.id*100+n)::text), 1, 10))
from campanas c
cross join lateral generate_series(1, 6 + (c.id % 5)::int) as n
cross join lateral (select
    greatest(20, round(c.meta_monto * (case when c.estado = 'cumplida' then 0.85 else 0.2 + ((c.id*37) % 60) / 100.0 end) / (6 + c.id % 5) * (0.6 + ((n*7 + c.id) % 9) / 10.0) / 10) * 10) as m,
    now() - make_interval(days => (1 + ((c.id*13 + n*29) % (43 + c.id*14)))::int, hours => ((n*5) % 23)::int) as f) x
where c.estado <> 'pendiente';

-- Aporte final para que las campañas "cumplidas" lleguen exactamente a su meta
insert into aportes(id, campana_id, usuario_id, monto, anonimo, mensaje, estado, fecha, revisado_en, nro_operacion, hash, codigo_certificado)
select c.id*100+90, c.id, 900003, c.meta_monto - s.t, false, 'Con esto llegamos a la meta', 'confirmado', now() - interval '2 days', now() - interval '2 days',
       'OP' || (100000 + (c.id*100+90) * 7), 'h' || (c.id*100+90), 'CS-' || upper(substr(md5((c.id*100+90)::text), 1, 10))
from campanas c join (select campana_id, sum(monto) t from aportes group by campana_id) s on s.campana_id = c.id
where c.estado = 'cumplida' and c.meta_monto > s.t;

-- Aportes pendientes (con comprobante) y uno rechazado, para probar la revisión del organizador
insert into aportes(id, campana_id, usuario_id, monto, anonimo, mensaje, estado, fecha, nro_operacion, hash)
select c.id*100+n, c.id, (array[6,7,8,9,10,11,12,13,14,15,16,17,900003])[1 + ((c.id*3 + n) % 13)], (array[30,50,100,200])[1 + (c.id + n) % 4], false, 'Aporte en revisión', 'pendiente',
       now() - make_interval(hours => (c.id * 5 + n)::int), 'OP' || (100000 + (c.id*100+n) * 7), 'h' || (c.id*100+n)
from campanas c cross join (values (50),(51)) as p(n)
where c.estado = 'activa' and (p.n = 50 and c.id % 2 = 1 or p.n = 51 and c.id % 4 = 1);
insert into comprobantes(aporte_id, imagen) select id, 'img/logo.svg' from aportes where estado = 'pendiente';
insert into aportes(id, campana_id, usuario_id, monto, anonimo, mensaje, estado, fecha, revisado_en, nro_operacion, hash, motivo_rechazo)
select c.id*100+60, c.id, 6 + c.id % 12, 40, false, '', 'rechazado', now() - interval '4 days', now() - interval '3 days',
       'OP' || (100000 + (c.id*100+60) * 7), 'h' || (c.id*100+60), 'Comprobante ilegible'
from campanas c where c.estado = 'activa' and c.id % 5 = 0;

-- Totales y hitos de cada campaña según sus aportes confirmados
update campanas c set recaudado = s.t, total_aportes = s.n,
  hito = case when s.t >= c.meta_monto then 100 when s.t >= c.meta_monto*0.8 then 80 when s.t >= c.meta_monto*0.5 then 50 else 0 end
from (select campana_id, sum(monto) t, count(*) n from aportes where estado = 'confirmado' group by campana_id) s
where s.campana_id = c.id;

-- Avances (1 por campaña, 2 en las pares) y sus gastos
insert into avances(id, campana_id, texto, foto, fecha)
select c.id*10 + n, c.id,
       (array['Ya compramos los primeros materiales y comenzamos las entregas.','Gracias a ustedes llegamos a la mitad de la meta. Seguimos adelante.','Hoy hicimos la primera entrega y el equipo recibió a las familias.','Publicamos los comprobantes de los gastos de esta semana.','Visita de seguimiento: todo avanza según lo planificado.'])[1 + (c.id + n) % 5],
       case when n = 2 then c.foto else '' end, now() - make_interval(days => (n * 3 + c.id % 9)::int)
from campanas c cross join generate_series(1, 2) n
where c.estado <> 'pendiente' and (n = 1 or c.id % 2 = 0);
insert into gastos(id, campana_id, avance_id, concepto, monto, factura_url, fecha)
select a.id, a.campana_id, a.id,
       (array['Compra de materiales','Transporte y logística','Medicamentos','Alimentos','Honorarios del especialista','Impresión y difusión','Equipamiento'])[1 + a.id % 7],
       greatest(10, round(c.recaudado * 0.1 / 10) * 10), 'img/logo.svg', a.fecha
from avances a join campanas c on c.id = a.campana_id;

-- Comentarios (2 por campaña), reacciones, favoritos y avisos
insert into comentarios(id, campana_id, usuario_id, texto, fecha)
select c.id*10 + n, c.id, (array[6,7,8,9,10,11,12,13,14,15,16,17,900003,1,2])[1 + (c.id*7 + n*5) % 15],
       (array['¡Qué bonita iniciativa, ya aporté!','Compartido en mi grupo de WhatsApp.','Mucha fuerza para toda la familia.','Gracias por la transparencia con los gastos.','¿Cuándo es la próxima entrega?','Ya falta poco, ¡vamos!','Que Dios los bendiga.','Excelente trabajo del equipo organizador.'])[1 + (c.id + n*3) % 8],
       now() - make_interval(days => ((c.id + n*4) % 25)::int)
from campanas c cross join generate_series(1, 2) n where c.estado <> 'pendiente';
insert into reacciones(avance_id, usuario_id, tipo)
select a.id, (array[6,7,8,9,10,11,12,13,14,15,16,17,900003])[1 + (a.id*3) % 13], 'corazon' from avances a
union select a.id, (array[6,7,8,9,10,11,12,13,14,15,16,17,900003])[1 + (a.id*5 + 2) % 13], 'aplauso' from avances a;
insert into favoritos(usuario_id, campana_id)
select (array[6,7,8,9,10,11,12,13,14,15,16,17])[1 + c.id % 12], c.id from campanas c where c.estado <> 'pendiente'
union select 900003, id from campanas where id in (1, 2, 3, 4);
insert into notificaciones(id, usuario_id, campana_id, texto, leida, fecha)
select c.id, case when c.id % 3 = 0 then 900003 else (array[6,7,8,9,10,11,12,13,14,15,16,17])[1 + c.id % 12] end, c.id,
       (array['Tu aporte de Bs 100 a "' || c.titulo || '" fue confirmado','Nuevo avance en "' || c.titulo || '"','"' || c.titulo || '" alcanzó el 50% de su meta'])[1 + c.id % 3],
       (c.id % 2 = 0), now() - make_interval(days => (c.id % 15)::int)
from campanas c where c.estado <> 'pendiente';
insert into notificaciones(id, usuario_id, campana_id, texto, leida) values (101, 900002, 1, 'Tienes aportes pendientes por revisar en "Operación para Mateo"', false);

-- Insignias según los aportes
insert into usuario_insignias(usuario_id, codigo, otorgada_en) select distinct usuario_id, 'primer_aporte', now() - interval '10 days' from aportes where estado = 'confirmado';
insert into usuario_insignias(usuario_id, codigo, otorgada_en) select usuario_id, 'donante_recurrente', now() - interval '5 days' from aportes where estado = 'confirmado' group by usuario_id having count(distinct campana_id) >= 3 on conflict do nothing;
insert into usuario_insignias(usuario_id, codigo, otorgada_en) select distinct on (campana_id) usuario_id, 'impulsor_inicial', now() - interval '8 days' from aportes where estado = 'confirmado' order by campana_id, fecha on conflict do nothing;

-- Denuncias y bitácora
insert into reportes(id, campana_id, usuario_id, motivo, detalle, estado, creado_en) values
  (1, 1, 6, 'fraude', 'Me parece sospechoso, por favor revisen.', 'pendiente', now() - interval '1 day'),
  (2, 4, 7, 'informacion_falsa', 'La información no coincide con lo publicado.', 'pendiente', now() - interval '1 day');
insert into bitacora(id, fecha, actor_id, actor, accion, entidad, entidad_id, detalle)
values (1, now() - interval '2 days', null, 'Sistema', 'sistema.datos_demo', 'sistema', null, '{"mensaje":"Datos de prueba creados"}'::jsonb);

-- Para hacer administrador a TU cuenta real (opcional):
-- update usuarios set rol = 'admin' where email = 'TU_CORREO@ejemplo.com';

-- Verificación rápida:
select (select count(*) from usuarios) usuarios, (select count(*) from campanas) campanas, (select count(*) from aportes) aportes,
       (select count(*) from avances) avances, (select count(*) from comentarios) comentarios;
