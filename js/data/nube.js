/* Conexión con Supabase (base de datos PostgreSQL en la nube).
   La página mantiene una copia en memoria (rápida), la sincroniza con Supabase y recibe los cambios de otros usuarios en tiempo real. */
const NUBE = !!(window.CONFIG && CONFIG.SUPABASE_URL && CONFIG.SUPABASE_ANON_KEY && !/PEGA_AQUI/.test(CONFIG.SUPABASE_ANON_KEY) && window.supabase);
let sb = null;
// "*" = fecha/hora, "~" = json, "col>campo" = la columna se llama distinto en la página. k = clave primaria. t = tabla real en tu Supabase
const ESQ = {
  categorias: { k: ['id'], c: ['id', 'nombre', 'color'] },
  usuarios: { k: ['id'], c: ['id', 'auth_id', 'nombre', 'email', 'rol', 'foto', 'bio', 'activo', 'motivo_suspension', 'creado_en*'] },
  campanas: { k: ['id'], c: ['id', 'titulo', 'descripcion', 'categoria_id', 'organizador_id', 'foto', 'qr', 'meta_monto', 'recaudado', 'total_aportes', 'estado', 'verificada', 'observaciones', 'hito', 'fecha_limite', 'creada_en*', 'banco', 'titular', 'numero_cuenta'] },
  aportes: { k: ['id'], c: ['id', 'campana_id', 'usuario_id', 'monto', 'anonimo', 'mensaje', 'estado', 'fecha*', 'revisado_en*', 'nro_operacion', 'hash', 'motivo_rechazo', 'codigo_certificado'] },
  comprobantes: { k: ['aporte_id'], c: ['aporte_id', 'imagen'],
    v: { filas: () => Object.entries(DB.comprobantes).map(([k, v]) => ({ aporteId: +k, imagen: v })), poner: (o, del) => { if (del) delete DB.comprobantes[o.aporteId]; else DB.comprobantes[o.aporteId] = o.imagen } } },
  avances: { k: ['id'], c: ['id', 'campana_id', 'texto', 'foto', 'fecha*'] },
  gastos: { k: ['id'], c: ['id', 'campana_id', 'avance_id', 'concepto', 'monto', 'factura_url', 'fecha*'] },
  comentarios: { k: ['id'], c: ['id', 'campana_id', 'usuario_id', 'texto', 'fecha*'] },
  reacciones: { k: ['avance_id', 'usuario_id', 'tipo'], c: ['avance_id', 'usuario_id', 'tipo'] },
  favoritos: { k: ['usuario_id', 'campana_id'], c: ['usuario_id', 'campana_id'] },
  notificaciones: { k: ['id'], c: ['id', 'usuario_id', 'campana_id', 'texto', 'leida', 'fecha*'] },
  reportes: { k: ['id'], c: ['id', 'campana_id', 'usuario_id', 'motivo', 'detalle', 'estado', 'respuesta', 'creado_en*', 'resuelto_en*'] },
  bitacora: { k: ['id'], c: ['id', 'fecha*', 'actor_id', 'actor', 'accion', 'entidad', 'entidad_id', 'detalle~'] },
  usuarioInsignias: { t: 'usuario_insignias', k: ['usuario_id', 'codigo'], c: ['usuario_id', 'codigo', 'otorgada_en*'] }
};
const ORDEN_T = Object.keys(ESQ), TABLA = n => ESQ[n].t || n;
const cc = s => s.replace(/_([a-z])/g, (_, m) => m.toUpperCase());
const PC = {}, cols = t => PC[t] ||= ESQ[t].c.map(c0 => { const [a, b] = c0.split('>'); return { col: a.replace(/[*~]$/, ''), campo: b || cc(a.replace(/[*~]$/, '')), ts: a.endsWith('*') } });
const dbVacio = () => { const d = { seq: {}, comprobantes: {}, tokens: [] }; ORDEN_T.forEach(t => { if (!ESQ[t].v) d[t] = [] }); return d };
// ids al azar (bigint): no chocan entre usuarios que crean datos al mismo tiempo
const idNube = () => 1000000 + Math.floor(Math.random() * 9e12);
let SNAP = {};
const filas = t => ESQ[t].v ? ESQ[t].v.filas() : DB[t];
function desdeFila(t, r) { const o = {}; for (const c of cols(t)) { if (!(c.col in r)) continue; let v = r[c.col]; if (c.ts && v) v = new Date(v).toISOString(); o[c.campo] = v } if (ESQ[t].de) ESQ[t].de(o, r); return o }
function aFila(t, o) { const r = {}; for (const c of cols(t)) { const v = o[c.campo]; r[c.col] = v === undefined ? null : v } if (ESQ[t].a) ESQ[t].a(r, o); return r }
const campoDe = (t, c) => (cols(t).find(x => x.col === c) || {}).campo || cc(c);
const claveDe = (t, o) => ESQ[t].k.map(c => o[campoDe(t, c)]).join('|');
function firma(t, o) { return JSON.stringify(cols(t).map(c => { let v = o[c.campo]; if (v === undefined || v === '') v = null; if (v && c.ts) v = Date.parse(v); return v })) }
function instantanea() { SNAP = {}; ORDEN_T.forEach(t => { const m = SNAP[t] = new Map(); filas(t).forEach(o => m.set(claveDe(t, o), firma(t, o))) }) }
async function leer(fuente, columnas) { const out = []; for (let d = 0; ; d += 1000) { const { data, error } = await sb.from(fuente).select(columnas).range(d, d + 999); if (error) throw new Error(`${fuente}: ${error.message}`); out.push(...data); if (data.length < 1000) break } return out }

async function nubeCargar() {
  const ses = (await sb.auth.getSession()).data.session;
  const res = {};
  await Promise.all(ORDEN_T.map(async n => { const pub = n === 'usuarios' && !ses; res[n] = await leer(pub ? 'usuarios_publicos' : TABLA(n), pub ? 'id,nombre,rol,foto,bio,activo,creado_en' : cols(n).map(c => c.col).join(',')) }));
  const d = dbVacio(); ORDEN_T.forEach(n => { if (!ESQ[n].v) d[n] = res[n].map(r => desdeFila(n, r)) }); DB = d;
  ORDEN_T.forEach(n => { if (ESQ[n].v) res[n].forEach(r => ESQ[n].v.poner(desdeFila(n, r), false)) });
  instantanea(); dispatchEvent(new Event('db-change'));
}

// ----- guardar cambios (solo las filas que cambiaron)
let _npt = null, _ocupado = false, _otra = false;
const nubeProgramar = () => { clearTimeout(_npt); _npt = setTimeout(nubePush, 300) };
async function nubePush() {
  if (_ocupado) { _otra = true; return } _ocupado = true; _npt = null;
  try {
    const subir = [], borrar = [];
    for (const t of ORDEN_T) {
      const ahora = new Map(), snap = SNAP[t] || (SNAP[t] = new Map()), arr = filas(t), nuevas = [];
      arr.forEach(o => { const k = claveDe(t, o), f = firma(t, o); ahora.set(k, o); if (snap.get(k) !== f) nuevas.push([k, f, o]) });
      if (t === 'bitacora') { // inmutable: solo se insertan filas nuevas; si cambia una existente (formato) solo se actualiza la copia local
        const ins = nuevas.filter(x => !snap.has(x[0])); nuevas.filter(x => snap.has(x[0])).forEach(x => snap.set(x[0], x[1]));
        if (ins.length) subir.push([t, ins]); continue;
      }
      if (nuevas.length) subir.push([t, nuevas]);
      const quitadas = [...snap.keys()].filter(k => !ahora.has(k)); if (quitadas.length) borrar.push([t, quitadas]);
    }
    for (const [t, nuevas] of subir) {
      const previas = new Set(SNAP[t].keys()); // filas que ya existían ANTES de este guardado: solo esas se actualizan; las nuevas solo se insertan (evita reenviar como upsert una fila recién insertada, que RLS rechaza en avisos de otros usuarios)
      for (const modo of ['insert', 'upsert']) {
        const lista = nuevas.filter(x => previas.has(x[0]) === (modo === 'upsert')); let lote = [], peso = 0;
        const enviar = async () => { if (!lote.length) return; const rows = lote.map(x => aFila(t, x[2])), q = sb.from(TABLA(t)); const { error } = modo === 'insert' ? await q.insert(rows) : await q.upsert(rows, { onConflict: ESQ[t].k.join(',') }); if (error) { if (t === 'bitacora') console.warn('bitácora no guardada:', error.message); else throw new Error(`${TABLA(t)}: ${error.message}`) } lote.forEach(x => SNAP[t].set(x[0], x[1])); lote = []; peso = 0 };
        for (const x of lista) { const p = JSON.stringify(aFila(t, x[2])).length; if (lote.length && (peso + p > 700000 || lote.length >= 200)) await enviar(); lote.push(x); peso += p } await enviar();
      }
    }
    for (const [t, claves] of [...borrar].reverse()) {
      if (t === 'usuarioInsignias') continue;
      for (const k of claves) { const v = k.split('|'); let q = sb.from(TABLA(t)).delete(); ESQ[t].k.forEach((c, i) => q = q.eq(c, v[i])); const { error } = await q; if (error) throw new Error(`${TABLA(t)}: ${error.message}`); SNAP[t].delete(k) }
    }
  } catch (e) { toast(/usuarios_email_key/.test(e.message || '') ? 'Ese correo ya existe en la nube. Se recargaron los datos para evitar duplicados.' : /ux_aportes_(hash|nro)/.test(e.message || '') ? 'Ese comprobante o N° de operación ya está registrado en otro aporte. Se recargaron los datos.' : /_pkey/.test(e.message || '') ? 'Algunos registros ya existían en la nube. Se recargaron los datos para evitar duplicados.' : 'No se pudo guardar en la nube: ' + (e.message || e), true); try { await nubeCargar() } catch { } }
  finally { _ocupado = false; if (_otra) { _otra = false; nubeProgramar() } }
}

// ----- cambios de otros usuarios (Realtime)
function aplicar(p) {
  const n = ORDEN_T.find(x => TABLA(x) === p.table); if (!n) return;
  const del = p.eventType === 'DELETE', row = del ? p.old : p.new; if (!row) return; const o = desdeFila(n, row), k = claveDe(n, o), snap = SNAP[n] || (SNAP[n] = new Map());
  if (ESQ[n].v) { ESQ[n].v.poner(o, del); del ? snap.delete(k) : snap.set(k, firma(n, o)) }
  else {
    const arr = DB[n], i = arr.findIndex(x => claveDe(n, x) === k);
    if (del) { if (i >= 0) arr.splice(i, 1); snap.delete(k) }
    else { const f = firma(n, o); if (i >= 0) { const l = firma(n, arr[i]); if (l !== (snap.get(k) ?? f) && l !== f) return; arr[i] = { ...arr[i], ...o } } else arr.push(o); snap.set(k, f) }
  }
  dispatchEvent(new Event('db-change'));
}

// ----- perfil ligado a la cuenta de Supabase Auth
async function crearPerfil(au, extra = {}) {
  const md = au.user_metadata || {}, rol = (extra.rol || md.rol) === 'organizador' ? 'organizador' : 'donante';
  const u = { id: idNube(), authId: au.id, nombre: extra.nombre || md.nombre || String(au.email).split('@')[0], email: au.email, rol, foto: extra.foto || '', bio: '', activo: true, motivoSuspension: '', creadoEn: new Date().toISOString() };
  const { error } = await sb.from('usuarios').insert([aFila('usuarios', u)]);
  if (error) { await sb.auth.signOut(); throw err(/duplicate|unique/i.test(error.message) ? 'Ese correo ya está registrado' : 'No se pudo crear tu perfil: ' + error.message, 409) }
  await nubeCargar(); return DB.usuarios.find(x => x.authId === au.id);
}
const perfilDe = au => DB.usuarios.find(u => u.authId === au.id);
const traducir = m => /invalid login|invalid credentials/i.test(m) ? 'Correo o contraseña incorrectos' : /already registered|already been registered/i.test(m) ? 'Ese correo ya está registrado' : /password/i.test(m) ? 'La contraseña es muy débil o inválida (mínimo 6 caracteres)' : /rate limit|too many/i.test(m) ? 'Demasiados intentos, espera unos minutos' : m;
async function resolverPerfil(au) { await nubeCargar(); return perfilDe(au) || await crearPerfil(au) }

function reemplazar(m, re, fn) { const i = RT.findIndex(x => x[0] === m && x[1].source === new RegExp('^' + re + '$').source); if (i < 0) throw new Error('ruta no encontrada: ' + re); RT[i][2] = fn }
function rutasNube() {
  reemplazar('POST', '/registro', async ({ b }) => {
    const nombre = String(b.nombre || '').trim().slice(0, 80), email = String(b.email || '').trim().toLowerCase(), pw = String(b.password || '');
    if (nombre.length < 2 || !EMAIL.test(email)) throw err('Completa tu nombre y un correo válido'); if (pw.length < 6 || pw.length > 72) throw err('La contraseña debe tener entre 6 y 72 caracteres');
    const rol = b.rol === 'organizador' ? 'organizador' : 'donante', { data, error } = await sb.auth.signUp({ email, password: pw, options: { data: { nombre, rol }, emailRedirectTo: location.origin + location.pathname } });
    if (error) throw err(traducir(error.message), /already/i.test(error.message) ? 409 : 400);
    if (!data.session) throw err('Cuenta creada. Revisa tu correo para confirmarla y luego ingresa. (Si no quieres confirmar por correo: Supabase → Authentication → Sign In / Providers → Email → desactiva "Confirm email")', 400);
    await nubeCargar(); const u = perfilDe(data.user) || await crearPerfil(data.user, { nombre, rol, foto: b.fotoUrl });
    return sesionDe(u);
  });
  reemplazar('POST', '/login', async ({ b }) => {
    const email = String(b.email || '').trim().toLowerCase(), pw = String(b.password || '');
    const { data, error } = await sb.auth.signInWithPassword({ email, password: pw });
    if (error) throw err(traducir(error.message), 401);
    const u = await resolverPerfil(data.user);
    if (!u.activo) { await sb.auth.signOut(); await nubeCargar(); throw err('Tu cuenta está suspendida' + (u.motivoSuspension ? ': ' + u.motivoSuspension : ''), 403) }
    return sesionDe(u);
  });
  reemplazar('POST', '/logout', async () => { await sb.auth.signOut(); await nubeCargar(); return { ok: true, _sinCambios: true } });
  reemplazar('POST', '/recuperar', async ({ b }) => {
    const email = String(b.email || '').trim().toLowerCase(); if (EMAIL.test(email)) await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
    return { ok: true, mensaje: 'Si el correo está registrado, te enviamos un enlace para restablecer tu contraseña', _sinCambios: true };
  });
  reemplazar('POST', '/recuperar/restablecer', async ({ b }) => {
    const pw = String(b.password || ''); if (pw.length < 6 || pw.length > 72) throw err('La contraseña debe tener entre 6 y 72 caracteres');
    const { error } = await sb.auth.updateUser({ password: pw }); if (error) throw err(traducir(error.message)); await sb.auth.signOut(); return { ok: true, _sinCambios: true };
  });
}

async function nubeIniciar() {
  sb = supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
  rutasNube();
  sb.auth.onAuthStateChange(ev => { if (ev === 'PASSWORD_RECOVERY') setTimeout(() => location.hash = '#/restablecer/x', 0) });
  await nubeCargar();
  const ses = (await sb.auth.getSession()).data.session;
  try {
  if (ses) { const u = perfilDe(ses.user) || await resolverPerfil(ses.user); if (u.activo) { tk = 'u' + u.id; me = pub(u); LS.set('tk', tk); LS.set('me', JSON.stringify(me)) } else { await sb.auth.signOut(); cerrarLocal() } } else if (tk) cerrarLocal();
  } catch (e) { // sesión vieja o sin perfil (por ejemplo después de reiniciar la base): se cierra y se sigue como visitante
    console.warn('Sesión descartada:', e.message); try { await sb.auth.signOut() } catch { } cerrarLocal(); await nubeCargar();
  }
  sb.channel('cambios').on('postgres_changes', { event: '*', schema: 'public' }, aplicar).subscribe();
}
