-- =====================================================================
-- Red de Esperanza · Asigna la foto (ruta del proyecto) a cada campaña
-- Supabase → SQL Editor → New query → pegar todo → Run
-- Las rutas son relativas a index.html: las imágenes están en la carpeta img/campanas/
-- Funciona con Live Server y con GitHub Pages (sube también la carpeta img/campanas).
-- Solo cambia la columna "foto"; no borra ni toca nada más.
-- =====================================================================

update campanas c
set foto = v.ruta
from (values
  ('Operación para Mateo', 'img/campanas/01-operacion-para-mateo.jpg'),
  ('Útiles para una escuela rural', 'img/campanas/02-utiles-escuela-rural.jpg'),
  ('Techo para las familias afectadas por la riada', 'img/campanas/03-techo-familias-riada.jpg'),
  ('Refugio Patitas Felices', 'img/campanas/04-refugio-patitas-felices.jpg'),
  ('Silla de ruedas para doña Carmen', 'img/campanas/05-silla-de-ruedas-dona-carmen.jpg'),
  ('Biblioteca comunitaria en El Alto', 'img/campanas/06-biblioteca-el-alto.jpg'),
  ('Incendio en la Chiquitania: ayuda inmediata', 'img/campanas/07-incendio-chiquitania.jpg'),
  ('Esterilización gratuita de perros callejeros', 'img/campanas/08-esterilizacion-perros-callejeros.jpg'),
  ('Quimioterapia para Lucía', 'img/campanas/09-quimioterapia-para-lucia.jpg'),
  ('Computadoras para el colegio San Andrés', 'img/campanas/10-computadoras-colegio-san-andres.jpg'),
  ('Comedor para adultos mayores', 'img/campanas/11-comedor-adultos-mayores.jpg'),
  ('Reforestación del cerro Mallasa', 'img/campanas/12-reforestacion-mallasa.jpg'),
  ('Prótesis para Diego', 'img/campanas/13-protesis-para-diego.jpg'),
  ('Kits escolares para niños de los Yungas', 'img/campanas/14-kits-escolares-yungas.jpg'),
  ('Reconstrucción de casas tras el granizo', 'img/campanas/15-reconstruccion-granizo.jpg'),
  ('Cirugía para el perro Bruno', 'img/campanas/16-cirugia-perro-bruno.jpg'),
  ('Uniformes para la liga barrial de fútbol', 'img/campanas/17-uniformes-liga-futbol.jpg'),
  ('Taller de música para jóvenes', 'img/campanas/18-taller-de-musica.jpg'),
  ('Alimentos para ollas comunes', 'img/campanas/19-ollas-comunes.jpg'),
  ('Salud mental en los colegios', 'img/campanas/20-salud-mental-colegios.jpg'),
  ('Panel solar para la posta de salud rural', 'img/campanas/21-panel-solar-posta.jpg'),
  ('Rescate de fauna en el Madidi', 'img/campanas/22-rescate-fauna-madidi.jpg'),
  ('Equipos para bomberos voluntarios', 'img/campanas/23-equipos-bomberos.jpg'),
  ('Biblioteca móvil para el altiplano', 'img/campanas/24-biblioteca-movil-altiplano.jpg'),
  ('Cirugía de Valeria', 'img/campanas/25-cirugia-de-valeria.jpg')
) as v(titulo, ruta)
where c.titulo = v.titulo;

-- Verificación: debe listar 25 campañas con su ruta (si hay menos, algún título no coincide)
select id, titulo, foto from campanas where foto like 'img/campanas/%' order by titulo;

-- Campañas que quedaron SIN la nueva foto (por si creaste otras o cambiaste un título)
select id, titulo, left(foto, 40) as foto_actual from campanas where foto is null or foto not like 'img/campanas/%' order by titulo;
