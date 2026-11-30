# Red de Esperanza · Campañas solidarias (HTML + CSS + JS + Supabase)

Frontend puro (sin servidor propio) conectado a **Supabase (PostgreSQL en la nube)**.
Si `js/config.js` no tiene la clave, funciona en **modo local** (datos en el navegador).

## Conectar con Supabase (base nueva, desde cero)
1. Supabase → **SQL Editor → New query**: pega todo `supabase/reiniciar_base.sql` y pulsa Run.
   ATENCIÓN: **Borra las tablas anteriores de la app** y crea las nuevas (con seguridad RLS y tiempo real). No borra cuentas de Authentication.
2. Supabase → **Project Settings → API Keys**: copia la clave **anon / publishable** y pégala en `js/config.js` → `SUPABASE_ANON_KEY`. (No es la contraseña de la base.)
3. Supabase → **Authentication → Sign In / Providers → Email**: desactiva **Confirm email**.
   En **URL Configuration → Redirect URLs** agrega `http://127.0.0.1:5500` (Live Server) y tu URL de GitHub Pages.
4. Abre `index.html` con Live Server y **regístrate**. El pie de la página debe decir "Supabase conectado".
5. Hazte administrador (SQL Editor): `update usuarios set rol='admin' where email='TU_CORREO';` y vuelve a entrar.
6. Ese mismo script ya inserta los datos de prueba (20 usuarios, 20 campañas con aportes, avances, comentarios…) y crea 3 cuentas con login: admin@demo.bo, organizador@demo.bo y donante@demo.bo (ver tabla más abajo). Para volver a empezar de cero, ejecuta `reiniciar_base.sql` otra vez: borra y vuelve a insertar todo sin duplicar.

> ATENCIÓN: NUNCA pongas la contraseña de la base ni la clave `service_role` en estos archivos: la página es pública.

## Imágenes de las campañas de demostración
- Las fotos están en `img/campanas/` (25 JPG de 800×400). La carpeta se sube junto con el proyecto.
- Si ya cargaste las campañas en Supabase, ejecuta `supabase/actualizar_fotos_campanas.sql` en el SQL Editor para guardar la ruta de cada foto en la columna `campanas.foto`.
- Si cargas los datos de demostración de nuevo (o usas el modo local), `seed.js` ya usa estas rutas.
- Las campañas nuevas que se creen desde la app siguen guardando su foto como antes (imagen subida).

## Cómo funciona
- Al abrir, carga las tablas en memoria (rápido) y solo sube las filas que cambian.
- Los cambios de otros usuarios llegan en vivo (Supabase Realtime).
- Los usuarios se autentican con Supabase Auth (las contraseñas no se guardan en tus tablas).
- Seguridad: RLS impide que un usuario se cambie el rol, que se vean los correos a visitantes, y limita comprobantes/notificaciones/bitácora. Es un nivel de "proyecto académico": las acciones de negocio (confirmar aporte, etc.) las valida el navegador. Para producción se movería esa lógica a funciones SQL (RPC).
- Los usuarios demo cargados no tienen contraseña: usa cuentas que registres tú.
- Las campañas vencidas se finalizan cuando entra un administrador (o con el botón del panel).

## Cómo verlo
1. Abre la carpeta en VS Code → clic derecho en `index.html` → **Open with Live Server**.
2. Para subirlo a Git/GitHub Pages basta con subir la carpeta tal cual (incluye `.nojekyll`).

## Cuentas de prueba
Con Supabase, `reiniciar_base.sql` crea estas 3 cuentas con login real. En modo local son las mismas más las demo.
| Rol | Correo | Contraseña |
|---|---|---|
| Administrador | admin@demo.bo | Admin12345 |
| Organizador | organizador@demo.bo | Demo12345 |
| Donante | donante@demo.bo | Demo12345 |

Con Supabase, los demás usuarios demo no tienen contraseña: usa estas 3 o cuentas que registres tú.

## Estructura
```
index.html
css/   base · layout · detalle · formularios · pie-dialogo · responsive
js/core/   util (helpers) · sesion (menú) · rutas · arranque (tiempo real + inicio)
js/data/   db · nube (Supabase) · seed (datos demo) · api (lógica del antiguo servidor) · exportar (certificados, afiche, rendición)
js/views/  portada · detalle · cuenta (acceso, aportes, perfil) · organizador · admin
img/  logo · portada · campanas/ (fotos de las 25 campañas demo)
supabase/  reiniciar_base.sql (estructura + datos de prueba) · actualizar_fotos_campanas.sql
```

## Notas
- PDF de certificados y rendición: se abre la ventana de impresión → "Guardar como PDF". La rendición también sale en CSV (Excel).
- Las contraseñas usan un hash simple de demostración; para producción real se necesita un backend.
