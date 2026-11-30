/* API local: misma interfaz que el antiguo servidor, pero trabaja sobre DB (localStorage). Sin red = instantáneo. */
const err = (m, s = 400) => { const e = new Error(m); e.status = s; return e };
const hoyISO = () => new Date().toLocaleDateString('en-CA');
const diasA = fl => fl ? Math.round((Date.parse(fl + 'T00:00:00Z') - Date.parse(hoyISO() + 'T00:00:00Z')) / 864e5) : null;
const r2 = n => Math.round(n * 100) / 100;
const iso = () => new Date().toISOString();
const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const OCULTAS = ['pendiente', 'rechazada', 'suspendida'];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const U = id => DB.usuarios.find(u => u.id === +id);
const CP = id => DB.campanas.find(c => c.id === +id);
const CAT = id => DB.categorias.find(c => c.id === id) || {};
const pub = u => ({ id: u.id, nombre: u.nombre, email: u.email, rol: u.rol, bio: u.bio || '', fotoUrl: u.foto || '' });
const cmp = c => { const d = diasA(c.fechaLimite), k = CAT(c.categoriaId), o = U(c.organizadorId) || {}; return { ...c, fotoUrl: c.foto || '', qrUrl: c.qr || '', categoria: k.nombre, color: k.color, organizador: o.nombre, porcentaje: c.metaMonto > 0 ? Math.min(100, Math.floor(c.recaudado / c.metaMonto * 1000) / 10) : 0, diasRestantes: d == null ? null : Math.max(0, d), vencida: d != null && d < 0 } };
const yo = () => { const t = String(tk || ''); const u = t[0] === 'u' ? U(t.slice(1)) : null; return u && u.activo ? u : null };
const auth = roles => { const u = yo(); if (!u) throw err('Inicia sesión para continuar', 401); if (roles && !roles.includes(u.rol)) throw err('No tienes permiso para esto', 403); return u };
const esDuenoC = (c, u) => !!u && (u.rol === 'admin' || u.id === c.organizadorId);
const puedeVer = (c, u) => !OCULTAS.includes(c.estado) || esDuenoC(c, u);
const txt = (v, min, msg, max = 500) => { const s = String(v || '').trim().slice(0, max); if (s.length < min) throw err(msg); return s };
const dinero = (v, n, max = 1e9) => { const x = r2(Number(v)); if (!isFinite(x) || x <= 0) throw err(n + ' debe ser un número mayor a 0'); if (x > max) throw err(n + ' es demasiado grande'); return x };
const notify = (ids, texto, campanaId) => { [...new Set(ids)].filter(Boolean).forEach(usuarioId => DB.notificaciones.push({ id: nid('notificaciones'), usuarioId, campanaId: campanaId ?? null, texto, leida: false, fecha: iso() })) };
const audit = (actor, accion, entidad, entidadId, detalle) => DB.bitacora.push({ id: nid('bitacora'), fecha: iso(), actorId: actor ? actor.id : null, actor: actor ? actor.nombre : 'Sistema', accion, entidad, entidadId: entidadId ?? null, detalle: detalle || {} });
const adminIds = () => DB.usuarios.filter(u => u.rol === 'admin' && u.activo).map(u => u.id);
const seguidores = id => [...DB.aportes.filter(a => a.campanaId === id && a.estado === 'confirmado').map(a => a.usuarioId), ...DB.favoritos.filter(f => f.campanaId === id).map(f => f.usuarioId)];
const gastadoDe = id => r2(DB.gastos.filter(g => g.campanaId === id).reduce((s, g) => s + g.monto, 0));
const insigniasDe = id => DB.usuarioInsignias.filter(x => x.usuarioId === id).map(x => ({ ...INSIGNIAS.find(i => i.codigo === x.codigo), otorgadaEn: x.otorgadaEn }));
const sesionDe = u => ({ token: 'u' + u.id, user: pub(u) });
const campanaVisible = id => { const c = CP(id); if (!c) throw err('La campaña no existe', 404); if (!puedeVer(c, yo())) throw err(c.estado === 'pendiente' ? 'Esta campaña está en verificación' : 'Esta campaña no está disponible', 403); return c };
const miCampana = id => { const u = auth(['organizador', 'admin']), c = CP(id); if (!c) throw err('La campaña no existe', 404); if (u.rol !== 'admin' && c.organizadorId !== u.id) throw err('No es tu campaña', 403); return { u, c } };
const fechaLim = v => { if (v == null || v === '') return null; if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || isNaN(Date.parse(v))) throw err('Fecha límite inválida'); if (v < hoyISO()) throw err('La fecha límite no puede estar en el pasado'); return v };
const cuentaDe = b => { const banco = String(b.banco || '').trim().slice(0, 60), titular = String(b.titular || '').trim().slice(0, 80), numeroCuenta = String(b.numeroCuenta || '').trim().slice(0, 40); if (!banco || !titular || !numeroCuenta) throw err('Completa banco, titular y número de cuenta'); return { banco, titular, numeroCuenta } };

// tarea automática: las campañas activas con plazo vencido pasan a "finalizada"
function vencerCampanas() {
  const hechas = DB.campanas.filter(c => c.estado === 'activa' && c.fechaLimite && c.fechaLimite < hoyISO());
  hechas.forEach(c => { c.estado = 'finalizada'; audit(null, 'campana.finalizada', 'campana', c.id, { titulo: c.titulo }); notify([c.organizadorId], `Tu campaña "${c.titulo}" finalizó por vencimiento del plazo`, c.id) });
  if (hechas.length) dbSave(); return hechas;
}

// ---------- tabla de rutas ----------
const RT = []; const R = (m, re, fn) => RT.push([m, new RegExp('^' + re + '$'), fn]);
async function api(u, m = 'GET', b) {
  const [path, qs] = u.split('?'), q = Object.fromEntries(new URLSearchParams(qs || ''));
  for (const [mm, re, fn] of RT) {
    if (mm !== m) continue; const x = re.exec(path); if (!x) continue;
    try { const r = await fn({ p: x.slice(1), q, b: b || {} }); if (m !== 'GET' && !(r && r._sinCambios)) dbSave(); return r }
    catch (e) { if (e.status === 401 && tk) cerrarLocal(); throw e }
  }
  throw err('Ruta no encontrada', 404);
}

// ----- cuentas
R('POST', '/registro', ({ b }) => {
  const nombre = String(b.nombre || '').trim().slice(0, 80), email = String(b.email || '').trim().toLowerCase(), pw = String(b.password || '');
  if (nombre.length < 2 || !EMAIL.test(email)) throw err('Completa tu nombre y un correo válido');
  if (pw.length < 6 || pw.length > 72) throw err('La contraseña debe tener entre 6 y 72 caracteres');
  if (DB.usuarios.some(u => u.email === email)) throw err('Ese correo ya está registrado', 409);
  const u = { id: nid('usuarios'), nombre, email, rol: b.rol === 'organizador' ? 'organizador' : 'donante', foto: b.fotoUrl || '', bio: '', hash: hp(pw), activo: true, motivoSuspension: '', creadoEn: iso() };
  DB.usuarios.push(u); return sesionDe(u);
});
R('POST', '/login', ({ b }) => {
  const u = DB.usuarios.find(x => x.email === String(b.email || '').trim().toLowerCase());
  if (!u || u.hash !== hp(b.password || '')) throw err('Correo o contraseña incorrectos', 401);
  if (!u.activo) throw err('Tu cuenta está suspendida' + (u.motivoSuspension ? ': ' + u.motivoSuspension : ''), 403);
  return sesionDe(u);
});
R('POST', '/logout', () => ({ ok: true }));
R('POST', '/recuperar', ({ b }) => {
  const u = DB.usuarios.find(x => x.email === String(b.email || '').trim().toLowerCase() && x.activo), r = { ok: true, mensaje: 'Si el correo está registrado, te enviamos un enlace para restablecer tu contraseña' };
  if (u) { const token = hash53(u.email + Date.now()) + hash53(String(Math.random())); DB.tokens.push({ token, usuarioId: u.id, expira: Date.now() + 36e5 }); r.token = token; r.mensaje = 'Modo demostración: te llevamos directo a crear la nueva contraseña' }
  return r;
});
R('POST', '/recuperar/restablecer', ({ b }) => {
  const t = DB.tokens.find(x => x.token === b.token && x.expira > Date.now()); if (!t) throw err('El enlace no es válido o ya venció');
  const pw = String(b.password || ''); if (pw.length < 6 || pw.length > 72) throw err('La contraseña debe tener entre 6 y 72 caracteres');
  U(t.usuarioId).hash = hp(pw); DB.tokens = DB.tokens.filter(x => x !== t); return { ok: true };
});
const miPerfil = () => { const u = auth(); return { user: pub(u), insignias: insigniasDe(u.id) } };
R('GET', '/yo', miPerfil); R('GET', '/perfil', miPerfil);
R('PUT', '/perfil', ({ b }) => {
  const u = auth(); if (b.nombre !== undefined) { const n = String(b.nombre).trim().slice(0, 80); if (n.length < 2) throw err('El nombre es muy corto'); u.nombre = n }
  if (b.bio !== undefined) u.bio = String(b.bio).trim().slice(0, 300); if (b.fotoUrl) u.foto = b.fotoUrl; return { ...sesionDe(u), insignias: insigniasDe(u.id) };
});
R('GET', '/insignias', () => INSIGNIAS);
R('GET', '/motivos-rechazo', () => MOTIVOS_RECHAZO);

// ----- público
R('GET', '/home', ({ q }) => {
  const est = ['activa', 'cumplida'].includes(q.estado) ? [q.estado] : ['activa', 'cumplida'], toks = norm(q.q || '').split(/\s+/).filter(Boolean);
  const venc = c => { const d = diasA(c.fechaLimite); return d != null && d < 0 };
  // base: estado + búsqueda (todas las palabras deben aparecer, sin importar el orden ni las tildes)
  const base = DB.campanas.filter(c => est.includes(c.estado) && !(q.estado === 'activa' && venc(c)) && (!toks.length || (h => toks.every(w => h.includes(w)))(norm([c.titulo, c.descripcion, CAT(c.categoriaId).nombre, (U(c.organizadorId) || {}).nombre].join(' ')))));
  const conteo = {}; base.forEach(c => { const n = CAT(c.categoriaId).nombre; conteo[n] = (conteo[n] || 0) + 1 });
  let l = base.filter(c => !q.categoria || CAT(c.categoriaId).nombre === q.categoria);
  const total = l.length, act = c => c.estado === 'activa' ? 0 : 1, vv = c => venc(c) ? 1 : 0, ratio = c => c.metaMonto > 0 ? c.recaudado / c.metaMonto : 0;
  const ORD = { recientes: (a, b) => b.creadaEn.localeCompare(a.creadaEn), proximas: (a, b) => act(a) - act(b) || vv(a) - vv(b) || (a.fechaLimite || '9').localeCompare(b.fechaLimite || '9') || b.creadaEn.localeCompare(a.creadaEn), casi_meta: (a, b) => act(a) - act(b) || ratio(b) - ratio(a) };
  l = l.sort(ORD[q.orden] || ORD.recientes).slice(+q.desde || 0, (+q.desde || 0) + Math.min(200, +q.limite || 100));
  const vis = DB.campanas.filter(c => !['pendiente', 'rechazada'].includes(c.estado));
  const stats = { recaudado: vis.reduce((s, c) => s + c.recaudado, 0), campanas: DB.campanas.filter(c => ['activa', 'cumplida'].includes(c.estado)).length, activas: DB.campanas.filter(c => c.estado === 'activa').length, cumplidas: DB.campanas.filter(c => c.estado === 'cumplida').length, donantes: new Set(DB.aportes.filter(a => a.estado === 'confirmado').map(a => a.usuarioId)).size };
  const actividad = DB.aportes.filter(a => a.estado === 'confirmado' && CP(a.campanaId)).sort((a, b) => (b.revisadoEn || '').localeCompare(a.revisadoEn || '')).slice(0, 8).map(a => ({ nombre: a.anonimo ? 'Alguien' : (U(a.usuarioId) || {}).nombre || 'Alguien', monto: a.monto, titulo: CP(a.campanaId).titulo, campana: a.campanaId }));
  return { list: l.map(cmp), total, conteo, stats, cats: DB.categorias, actividad };
});
R('GET', '/campanas/(\\d+)/todo', ({ p }) => {
  const c = campanaVisible(p[0]), u = yo(), id = c.id, dueno = esDuenoC(c, u), uid = u ? u.id : 0;
  const conf = DB.aportes.filter(a => a.campanaId === id && a.estado === 'confirmado'), tot = {};
  conf.filter(a => !a.anonimo).forEach(a => tot[a.usuarioId] = (tot[a.usuarioId] || 0) + a.monto);
  const avances = DB.avances.filter(v => v.campanaId === id).sort((a, b) => b.fecha.localeCompare(a.fecha)), gastos = DB.gastos.filter(g => g.campanaId === id).sort((a, b) => b.fecha.localeCompare(a.fecha)), gastado = r2(gastos.reduce((s, g) => s + g.monto, 0));
  const rx = (v, tipo) => { const l = DB.reacciones.filter(r => r.avanceId === v.id && r.tipo === tipo); return { n: l.length, mio: l.some(r => r.usuarioId === uid) } };
  const favs = DB.favoritos.filter(f => f.campanaId === id);
  return {
    c: cmp(c), esDueno: dueno, observaciones: dueno ? c.observaciones : null,
    aportes: conf.sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 15).map(a => ({ monto: a.monto, mensaje: a.mensaje, fecha: a.fecha, nombre: a.anonimo ? 'Anónimo' : U(a.usuarioId).nombre })),
    ranking: Object.entries(tot).map(([k, v]) => ({ usuarioId: +k, nombre: U(k).nombre, total: v })).sort((a, b) => b.total - a.total).slice(0, 5), anonimos: conf.filter(a => a.anonimo).length,
    comentarios: DB.comentarios.filter(m => m.campanaId === id).sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 30).map(m => ({ id: m.id, usuarioId: m.usuarioId, nombre: U(m.usuarioId).nombre, texto: m.texto, fecha: m.fecha, insignias: insigniasDe(m.usuarioId) })),
    gastos, gastado, saldo: r2(c.recaudado - gastado), avances: avances.map(v => ({ ...v, fotoUrl: v.foto || '', reacciones: { corazon: rx(v, 'corazon'), aplauso: rx(v, 'aplauso') } })), favoritos: { total: favs.length, mia: favs.some(f => f.usuarioId === uid) }
  };
});
R('POST', '/campanas/(\\d+)/reportar', ({ p, b }) => {
  const u = auth(), c = campanaVisible(p[0]), motivo = String(b.motivo || ''), detalle = String(b.detalle || '').trim().slice(0, 500);
  if (!['fraude', 'informacion_falsa', 'contenido_indebido', 'otro'].includes(motivo)) throw err('Elige un motivo válido');
  if (motivo === 'otro' && detalle.length < 5) throw err('Cuéntanos brevemente qué ocurre');
  if (DB.reportes.some(r => r.campanaId === c.id && r.usuarioId === u.id && r.estado === 'pendiente')) throw err('Ya reportaste esta campaña, la administración la está revisando', 409);
  DB.reportes.push({ id: nid('reportes'), campanaId: c.id, usuarioId: u.id, motivo, detalle, estado: 'pendiente', respuesta: '', creadoEn: iso(), resueltoEn: null });
  notify(adminIds(), `Nueva denuncia (${motivo.replace('_', ' ')}) sobre "${c.titulo}"`, c.id); return { ok: true, mensaje: 'Gracias, la administración revisará tu reporte' };
});
R('GET', '/certificados/([^/]+)', ({ p }) => {
  const a = DB.aportes.find(x => x.codigoCertificado === decodeURIComponent(p[0]).toUpperCase() && x.estado === 'confirmado'); if (!a) throw err('Código no encontrado', 404);
  const c = CP(a.campanaId); return { valido: true, monto: a.monto, fecha: a.revisadoEn || a.fecha, donante: a.anonimo ? 'Donante anónimo' : U(a.usuarioId).nombre, campana: c.titulo, campanaId: c.id };
});

// ----- donante
R('POST', '/campanas/(\\d+)/aportes', ({ p, b }) => {
  const u = auth(), c = CP(p[0]); if (!c || c.estado !== 'activa' || (c.fechaLimite && c.fechaLimite < hoyISO())) throw err('La campaña no está activa');
  const monto = dinero(b.monto, 'Monto', 1e7), nro = String(b.nroOperacion || '').trim().toUpperCase().replace(/\s+/g, '');
  if (!/^[A-Z0-9][A-Z0-9\-_./]{3,39}$/.test(nro)) throw err('Ingresa el N° de operación de tu transferencia (4 a 40 caracteres, solo letras, números y - _ . /)');
  if (!b.comprobanteUrl) throw err('Sube la foto de tu comprobante');
  const h = hash53(b.comprobanteUrl), dup = DB.aportes.find(a => a.estado !== 'rechazado' && (a.nroOperacion === nro || a.hash === h));
  if (dup) throw err(dup.nroOperacion === nro ? 'Ese N° de operación ya fue registrado en otro aporte' : 'Ese comprobante ya fue subido en otro aporte', 409);
  const a = { id: nid('aportes'), campanaId: c.id, usuarioId: u.id, monto, anonimo: !!b.anonimo, mensaje: String(b.mensaje || '').trim().slice(0, 300), estado: 'pendiente', fecha: iso(), revisadoEn: null, nroOperacion: nro, hash: h };
  DB.aportes.push(a); DB.comprobantes[a.id] = b.comprobanteUrl; notify([c.organizadorId], `Nuevo aporte de Bs ${monto} por revisar en "${c.titulo}"`, c.id); return { ok: true, id: a.id };
});
R('GET', '/mis-aportes', () => { const u = auth(); return DB.aportes.filter(a => a.usuarioId === u.id).sort((a, b) => b.fecha.localeCompare(a.fecha)).map(a => ({ ...a, hash: undefined, campana: (CP(a.campanaId) || {}).titulo || 'Campaña no disponible', tieneCertificado: a.estado === 'confirmado' && !!a.codigoCertificado })) });
R('POST', '/campanas/(\\d+)/favorito', ({ p }) => { const u = auth(), c = campanaVisible(p[0]); if (!DB.favoritos.some(f => f.usuarioId === u.id && f.campanaId === c.id)) DB.favoritos.push({ usuarioId: u.id, campanaId: c.id }); return { ok: true, favorita: true } });
R('DELETE', '/campanas/(\\d+)/favorito', ({ p }) => { const u = auth(); DB.favoritos = DB.favoritos.filter(f => !(f.usuarioId === u.id && f.campanaId === +p[0])); return { ok: true, favorita: false } });
R('GET', '/favoritos', () => { const u = auth(); return DB.favoritos.filter(f => f.usuarioId === u.id).map(f => CP(f.campanaId)).filter(c => c && !OCULTAS.includes(c.estado)).sort((a, b) => b.creadaEn.localeCompare(a.creadaEn)).map(cmp) });
R('POST', '/campanas/(\\d+)/comentarios', ({ p, b }) => {
  const u = auth(), c = campanaVisible(p[0]), t = String(b.texto || '').trim().slice(0, 400); if (!t) throw err('Escribe un comentario');
  if (DB.comentarios.filter(m => m.usuarioId === u.id && Date.now() - Date.parse(m.fecha) < 6e4).length >= 5) throw err('Estás comentando muy rápido, espera un momento', 429);
  DB.comentarios.push({ id: nid('comentarios'), campanaId: c.id, usuarioId: u.id, texto: t, fecha: iso() }); if (c.organizadorId !== u.id) notify([c.organizadorId], `${u.nombre} comentó en "${c.titulo}"`, c.id); return { ok: true };
});
R('DELETE', '/comentarios/(\\d+)', ({ p }) => { const u = auth(); DB.comentarios = DB.comentarios.filter(m => !(m.id === +p[0] && (u.rol === 'admin' || m.usuarioId === u.id))); return { ok: true } });
R('POST', '/avances/(\\d+)/reaccion', ({ p, b }) => {
  const u = auth(), v = DB.avances.find(x => x.id === +p[0]); if (!v) throw err('El avance no existe', 404); campanaVisible(v.campanaId);
  if (!['corazon', 'aplauso'].includes(b.tipo)) throw err('Reacción inválida'); const i = DB.reacciones.findIndex(r => r.avanceId === v.id && r.usuarioId === u.id && r.tipo === b.tipo);
  if (i >= 0) DB.reacciones.splice(i, 1); else DB.reacciones.push({ avanceId: v.id, usuarioId: u.id, tipo: b.tipo }); return { activa: i < 0 };
});
R('GET', '/notificaciones', () => { const u = auth(); return DB.notificaciones.filter(n => n.usuarioId === u.id).sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 40) });
R('POST', '/notificaciones/leer', () => { const u = auth(), l = DB.notificaciones.filter(n => n.usuarioId === u.id && !n.leida); l.forEach(n => n.leida = true); return { ok: true, _sinCambios: !l.length } });

// ----- organizador
R('POST', '/campanas', ({ b }) => {
  const u = auth(['organizador', 'admin']), meta = dinero(b.metaMonto, 'La meta'), k = DB.categorias.find(x => x.nombre === b.categoria), titulo = String(b.titulo || '').trim().slice(0, 120);
  if (titulo.length < 4 || !k) throw err('Revisa el título y la categoría'); const cu = cuentaDe(b), fl = fechaLim(b.fechaLimite);
  const c = { id: nid('campanas'), titulo, descripcion: String(b.descripcion || '').slice(0, 5000), categoriaId: k.id, organizadorId: u.id, foto: b.fotoUrl || '', qr: b.qrUrl || '', metaMonto: meta, estado: 'pendiente', verificada: false, observaciones: null, hito: 0, fechaLimite: fl, creadaEn: iso(), recaudado: 0, totalAportes: 0, ...cu };
  DB.campanas.push(c); notify(adminIds(), `Nueva campaña por verificar: "${titulo}"`, c.id); return { id: c.id, estado: 'pendiente' };
});
R('PUT', '/campanas/(\\d+)', ({ p, b }) => {
  const { u, c } = miCampana(p[0]), admin = u.rol === 'admin';
  if (!admin && ['cerrada', 'finalizada', 'suspendida'].includes(c.estado)) throw err('Esta campaña ya no se puede editar', 409);
  const meta = b.metaMonto === undefined || b.metaMonto === '' ? null : dinero(b.metaMonto, 'La meta'); if (meta != null && meta < c.recaudado) throw err('La meta no puede ser menor a lo ya recaudado');
  if (b.titulo !== undefined && String(b.titulo).trim().length < 4) throw err('El título es muy corto'); const fl = fechaLim(b.fechaLimite), k = DB.categorias.find(x => x.nombre === b.categoria);
  const antes = { banco: c.banco, titular: c.titular, numeroCuenta: c.numeroCuenta }, cu = cuentaDe({ banco: b.banco ?? c.banco, titular: b.titular ?? c.titular, numeroCuenta: b.numeroCuenta ?? c.numeroCuenta });
  if (b.titulo !== undefined) c.titulo = String(b.titulo).trim().slice(0, 120); if (b.descripcion !== undefined) c.descripcion = String(b.descripcion).slice(0, 5000);
  if (k) c.categoriaId = k.id; if (meta != null) c.metaMonto = meta; if (fl) c.fechaLimite = fl; if (b.fotoUrl) c.foto = b.fotoUrl;
  const cambio = cu.banco !== antes.banco || cu.titular !== antes.titular || cu.numeroCuenta !== antes.numeroCuenta || !!b.qrUrl; Object.assign(c, cu); if (b.qrUrl) c.qr = b.qrUrl;
  if (c.estado === 'rechazada' && !admin) c.estado = 'pendiente';
  if (cambio && c.estado !== 'pendiente') { audit(u, 'campana.cambio_datos_bancarios', 'campana', c.id, { titulo: c.titulo, bancoAnterior: antes.banco, nuevoBanco: cu.banco, cambioQr: !!b.qrUrl }); notify(adminIds(), `El organizador cambió los datos bancarios de "${c.titulo}"`, c.id) }
  return { ok: true };
});
R('DELETE', '/campanas/(\\d+)', ({ p }) => {
  const { u, c } = miCampana(p[0]), ap = DB.aportes.filter(a => a.campanaId === c.id);
  if (ap.some(a => a.estado === 'confirmado')) throw err('Ya tiene aportes confirmados. Pide al administrador que la cierre', 409); if (ap.some(a => a.estado === 'pendiente')) throw err('Tiene aportes pendientes de revisión. Revísalos antes de eliminarla', 409);
  const av = DB.avances.filter(v => v.campanaId === c.id).map(v => v.id);
  DB.campanas = DB.campanas.filter(x => x !== c); DB.aportes = DB.aportes.filter(a => a.campanaId !== c.id); DB.avances = DB.avances.filter(v => v.campanaId !== c.id); DB.gastos = DB.gastos.filter(g => g.campanaId !== c.id);
  DB.comentarios = DB.comentarios.filter(m => m.campanaId !== c.id); DB.favoritos = DB.favoritos.filter(f => f.campanaId !== c.id); DB.reportes = DB.reportes.filter(r => r.campanaId !== c.id); DB.reacciones = DB.reacciones.filter(r => !av.includes(r.avanceId));
  audit(u, 'campana.eliminar', 'campana', c.id, { titulo: c.titulo }); return { ok: true };
});
R('GET', '/organizador/campanas', () => { const u = auth(['organizador', 'admin']); return DB.campanas.filter(c => c.organizadorId === u.id).sort((a, b) => b.creadaEn.localeCompare(a.creadaEn)).map(cmp) });
R('GET', '/organizador/pendientes', () => { const u = auth(['organizador', 'admin']); return DB.aportes.filter(a => a.estado === 'pendiente' && CP(a.campanaId) && (u.rol === 'admin' || CP(a.campanaId).organizadorId === u.id)).sort((a, b) => a.fecha.localeCompare(b.fecha)).map(a => ({ id: a.id, monto: a.monto, mensaje: a.mensaje, anonimo: a.anonimo, fecha: a.fecha, nroOperacion: a.nroOperacion, campanaId: a.campanaId, campana: CP(a.campanaId).titulo, donante: (U(a.usuarioId) || {}).nombre || 'Donante', comprobanteUrl: DB.comprobantes[a.id] || '' })) });
function aporteGestionable(id) { const u = auth(['organizador', 'admin']), a = DB.aportes.find(x => x.id === +id), c = a && CP(a.campanaId); if (!a || a.estado !== 'pendiente' || (u.rol !== 'admin' && c.organizadorId !== u.id)) throw err('Ya procesado o no es de tu campaña', 409); return { u, a, c } }
R('PATCH', '/aportes/(\\d+)/confirmar', ({ p }) => {
  const { u, a, c } = aporteGestionable(p[0]), nuevo = r2(c.recaudado + a.monto), cumple = c.estado === 'activa' && nuevo >= c.metaMonto, pct = nuevo / c.metaMonto * 100, h = pct >= 100 ? 100 : pct >= 80 ? 80 : pct >= 50 ? 50 : 0, hito = c.estado === 'activa' && h > c.hito ? h : 0;
  a.estado = 'confirmado'; a.revisadoEn = iso(); a.motivoRechazo = null; a.codigoCertificado = 'CS-' + hash53('cert' + a.id + Date.now()).slice(0, 10).toUpperCase(); delete DB.comprobantes[a.id];
  c.recaudado = nuevo; c.totalAportes++; if (cumple) c.estado = 'cumplida'; c.hito = Math.max(c.hito, hito);
  audit(u, 'aporte.confirmar', 'aporte', a.id, { campana: c.titulo, monto: a.monto, cumplioMeta: cumple }); if (cumple) audit(u, 'campana.cumplida', 'campana', c.id, { titulo: c.titulo, recaudado: nuevo });
  notify([a.usuarioId], `Tu aporte de Bs ${a.monto} a "${c.titulo}" fue confirmado`, c.id);
  if (cumple) { notify([...seguidores(c.id), c.organizadorId], `"${c.titulo}" alcanzó su meta`, c.id); setTimeout(() => dispatchEvent(new CustomEvent('meta', { detail: { campanaId: c.id } })), 50) } else if (hito) notify(seguidores(c.id), `"${c.titulo}" alcanzó el ${hito}% de su meta`, c.id);
  // insignias
  const mias = DB.aportes.filter(x => x.usuarioId === a.usuarioId && x.estado === 'confirmado'), gana = cod => { if (!INSIGNIAS.some(z => z.codigo === cod)) return; if (!DB.usuarioInsignias.some(x => x.usuarioId === a.usuarioId && x.codigo === cod)) { DB.usuarioInsignias.push({ usuarioId: a.usuarioId, codigo: cod, otorgadaEn: iso() }); const i = INSIGNIAS.find(z => z.codigo === cod); notify([a.usuarioId], `¡Ganaste la insignia "${i.nombre}"!`, c.id) } };
  if (mias.length === 1) gana('primer_aporte'); if (c.totalAportes === 1) gana('impulsor_inicial'); if (new Set(mias.map(x => x.campanaId)).size >= 3) gana('donante_recurrente');
  return { ok: true, cumplida: cumple };
});
R('PATCH', '/aportes/(\\d+)/rechazar', ({ p, b }) => {
  const motivo = String(b.motivo || '').trim().slice(0, 200); if (motivo.length < 3) throw err('Indica el motivo del rechazo'); const { u, a, c } = aporteGestionable(p[0]);
  a.estado = 'rechazado'; a.revisadoEn = iso(); a.motivoRechazo = motivo; delete DB.comprobantes[a.id]; audit(u, 'aporte.rechazar', 'aporte', a.id, { campana: c.titulo, monto: a.monto, motivo });
  notify([a.usuarioId], `Tu aporte de Bs ${a.monto} a "${c.titulo}" fue rechazado. Motivo: ${motivo}`, c.id); return { ok: true };
});
R('GET', '/campanas/(\\d+)/saldo', ({ p }) => { const { c } = miCampana(p[0]), g = gastadoDe(c.id); return { recaudado: c.recaudado, gastado: g, saldo: r2(c.recaudado - g) } });
R('POST', '/campanas/(\\d+)/avances', ({ p, b }) => {
  const { u, c } = miCampana(p[0]); if (['pendiente', 'rechazada', 'suspendida'].includes(c.estado)) throw err('Esta campaña aún no admite avances', 409);
  const texto = String(b.texto || '').trim().slice(0, 2000); if (texto.length < 5) throw err('Escribe la descripción del avance');
  if (!Array.isArray(b.gastos) || !b.gastos.length) throw err('Todo avance debe registrar al menos un gasto con su factura o recibo'); if (b.gastos.length > 20) throw err('Máximo 20 gastos por avance');
  const gs = b.gastos.map((g, i) => { const concepto = String(g.concepto || '').trim().slice(0, 120); if (concepto.length < 2) throw err(`Gasto ${i + 1}: indica el concepto`); if (!g.facturaUrl) throw err(`Gasto ${i + 1}: sube la foto de la factura o recibo`); return { concepto, monto: dinero(g.monto, `Gasto ${i + 1}: monto`), facturaUrl: g.facturaUrl } });
  const total = r2(gs.reduce((s, g) => s + g.monto, 0)), saldo = r2(c.recaudado - gastadoDe(c.id)); if (total > saldo) throw err(`Los gastos (Bs ${total}) superan el saldo disponible (Bs ${saldo})`, 409);
  const v = { id: nid('avances'), campanaId: c.id, texto, foto: b.fotoUrl || '', fecha: iso() }; DB.avances.push(v); gs.forEach(g => DB.gastos.push({ id: nid('gastos'), campanaId: c.id, avanceId: v.id, ...g, fecha: iso() }));
  audit(u, 'avance.publicar', 'avance', v.id, { campana: c.titulo, gastos: gs.length, total }); notify(seguidores(c.id).filter(i => i !== u.id), `Nuevo avance en "${c.titulo}"`, c.id); return { ok: true, id: v.id, saldo: r2(saldo - total) };
});

// ----- administración
const ADMIN = () => auth(['admin']);
R('GET', '/admin/campanas', ({ q }) => { ADMIN(); const t = norm(q.q || ''); return DB.campanas.filter(c => (!q.estado || c.estado === q.estado) && (!t || norm(c.titulo + ' ' + (U(c.organizadorId) || {}).nombre).includes(t))).sort((a, b) => b.creadaEn.localeCompare(a.creadaEn)).slice(0, 300).map(cmp) });
function mover(id, desde, hasta, accion, aviso, extra = {}, fn) { const u = ADMIN(), c = CP(id); if (!c || !desde.includes(c.estado)) throw err(`La campaña no está en un estado válido para esta acción (${desde.join(' / ')})`, 409); c.estado = hasta; if (fn) fn(c); audit(u, accion, 'campana', c.id, { titulo: c.titulo, ...extra }); notify([c.organizadorId], aviso(c), c.id); return { ok: true } }
R('PATCH', '/admin/campanas/(\\d+)/verificar', ({ p }) => mover(p[0], ['pendiente'], 'activa', 'campana.verificar', c => `Tu campaña "${c.titulo}" fue verificada y ya está activa`, {}, c => { c.verificada = true; c.observaciones = null }));
R('PATCH', '/admin/campanas/(\\d+)/rechazar', ({ p, b }) => { const obs = txt(b.observaciones, 5, 'Escribe las observaciones para el organizador'); return mover(p[0], ['pendiente'], 'rechazada', 'campana.rechazar', c => `Tu campaña "${c.titulo}" fue rechazada. Observaciones: ${obs}`, { observaciones: obs }, c => { c.verificada = false; c.observaciones = obs }) });
R('PATCH', '/admin/campanas/(\\d+)/cerrar', ({ p, b }) => { const m = String(b.motivo || '').trim().slice(0, 300); return mover(p[0], ['pendiente', 'activa', 'cumplida', 'finalizada', 'suspendida', 'rechazada'], 'cerrada', 'campana.cerrar', c => `Tu campaña "${c.titulo}" fue cerrada por la administración` + (m ? `. Motivo: ${m}` : ''), { motivo: m }) });
R('PATCH', '/admin/campanas/(\\d+)/suspender', ({ p, b }) => { const m = txt(b.motivo, 5, 'Indica el motivo de la suspensión', 300); return mover(p[0], ['activa', 'cumplida'], 'suspendida', 'campana.suspender', c => `Tu campaña "${c.titulo}" fue suspendida. Motivo: ${m}`, { motivo: m }) });
R('PATCH', '/admin/campanas/(\\d+)/reactivar', ({ p }) => mover(p[0], ['suspendida'], 'activa', 'campana.reactivar', c => `Tu campaña "${c.titulo}" fue reactivada`));
R('GET', '/admin/reportes', ({ q }) => { ADMIN(); const e = ['pendiente', 'atendido', 'desestimado'].includes(q.estado) ? q.estado : 'pendiente'; return DB.reportes.filter(r => r.estado === e).sort((a, b) => b.creadoEn.localeCompare(a.creadoEn)).map(r => { const c = CP(r.campanaId) || {}; return { ...r, campana: c.titulo, estadoCampana: c.estado, denunciante: (U(r.usuarioId) || {}).nombre, pendientesEnCampana: DB.reportes.filter(x => x.campanaId === r.campanaId && x.estado === 'pendiente').length } }) });
R('PATCH', '/admin/reportes/(\\d+)', ({ p, b }) => {
  const u = ADMIN(), r = DB.reportes.find(x => x.id === +p[0]), res = b.resolucion, accion = b.accion || 'ninguna';
  if (!['atendido', 'desestimado'].includes(res)) throw err('La resolución debe ser atendido o desestimado'); if (!['ninguna', 'suspender', 'cerrar'].includes(accion)) throw err('Acción inválida'); if (accion !== 'ninguna' && res === 'desestimado') throw err('Una denuncia desestimada no puede suspender ni cerrar la campaña');
  if (!r || r.estado !== 'pendiente') throw err('La denuncia ya fue atendida', 409); const c = CP(r.campanaId); r.estado = res; r.respuesta = String(b.respuesta || '').trim().slice(0, 300); r.resueltoEn = iso(); let nuevo = null;
  if (accion !== 'ninguna' && ['pendiente', 'activa', 'cumplida', 'finalizada', 'suspendida'].includes(c.estado)) { nuevo = accion === 'suspender' ? 'suspendida' : 'cerrada'; c.estado = nuevo; DB.reportes.forEach(x => { if (x.campanaId === c.id && x.estado === 'pendiente') { x.estado = 'atendido'; x.respuesta = x.respuesta || 'Se tomó acción sobre la campaña'; x.resueltoEn = iso() } }); notify([c.organizadorId], `Tu campaña "${c.titulo}" fue ${nuevo === 'suspendida' ? 'suspendida' : 'cerrada'} tras una denuncia`, c.id) }
  audit(u, 'reporte.' + res, 'reporte', r.id, { campana: c.titulo, accion: nuevo || 'ninguna', respuesta: r.respuesta }); if (nuevo) audit(u, 'campana.' + (nuevo === 'suspendida' ? 'suspender' : 'cerrar'), 'campana', c.id, { titulo: c.titulo, origen: 'denuncia #' + r.id });
  if (r.usuarioId) notify([r.usuarioId], `Revisamos tu denuncia sobre "${c.titulo}". Gracias por ayudarnos a cuidar la plataforma`, c.id); return { ok: true, estadoCampana: nuevo };
});
R('GET', '/admin/usuarios', ({ q }) => { ADMIN(); const t = norm(q.q || ''); return DB.usuarios.filter(u => (!t || norm(u.nombre + ' ' + u.email).includes(t)) && (!q.rol || u.rol === q.rol)).sort((a, b) => b.creadoEn.localeCompare(a.creadoEn)).slice(0, 200).map(u => ({ id: u.id, nombre: u.nombre, email: u.email, rol: u.rol, activo: u.activo, motivoSuspension: u.motivoSuspension, creadoEn: u.creadoEn })) });
const quedanAdmins = ex => DB.usuarios.some(u => u.rol === 'admin' && u.activo && u.id !== ex);
R('PATCH', '/admin/usuarios/(\\d+)/rol', ({ p, b }) => { const a = ADMIN(), u = U(p[0]); if (!['donante', 'organizador', 'admin'].includes(b.rol)) throw err('Rol inválido'); if (!u) throw err('El usuario no existe', 404); if (u.rol === 'admin' && b.rol !== 'admin' && !quedanAdmins(u.id)) throw err('Debe quedar al menos un administrador activo', 409); audit(a, 'usuario.cambiar_rol', 'usuario', u.id, { usuario: u.nombre, de: u.rol, a: b.rol }); u.rol = b.rol; return { ok: true } });
R('PATCH', '/admin/usuarios/(\\d+)/suspender', ({ p, b }) => { const a = ADMIN(), u = U(p[0]), m = txt(b.motivo, 5, 'Indica el motivo de la suspensión', 300); if (!u) throw err('El usuario no existe', 404); if (u.id === a.id) throw err('No puedes suspender tu propia cuenta', 409); if (u.rol === 'admin' && !quedanAdmins(u.id)) throw err('Debe quedar al menos un administrador activo', 409); u.activo = false; u.motivoSuspension = m; audit(a, 'usuario.suspender', 'usuario', u.id, { usuario: u.nombre, motivo: m }); return { ok: true } });
R('PATCH', '/admin/usuarios/(\\d+)/reactivar', ({ p }) => { const a = ADMIN(), u = U(p[0]); if (!u) throw err('El usuario no existe', 404); u.activo = true; u.motivoSuspension = ''; audit(a, 'usuario.reactivar', 'usuario', u.id, { usuario: u.nombre }); return { ok: true } });
R('GET', '/admin/dashboard', ({ q }) => {
  ADMIN(); const dias = Math.min(30, Math.max(1, +q.dias || 7)), mapa = {}, d = new Date();
  DB.aportes.filter(a => a.estado === 'confirmado').forEach(a => { const k = (a.revisadoEn || a.fecha).slice(0, 7); (mapa[k] ??= { total: 0, aportes: 0 }).total += a.monto; mapa[k].aportes++ });
  const meses = []; for (let i = 11; i >= 0; i--) { const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - i, 1)), k = x.toISOString().slice(0, 7); meses.push({ mes: k, total: mapa[k]?.total || 0, aportes: mapa[k]?.aportes || 0 }) }
  const cats = DB.categorias.map(k => { const l = DB.campanas.filter(c => c.categoriaId === k.id && !['pendiente', 'rechazada'].includes(c.estado)); return { nombre: k.nombre, color: k.color, campanas: l.length, recaudado: l.reduce((s, c) => s + c.recaudado, 0), aportes: l.reduce((s, c) => s + c.totalAportes, 0) } }).sort((a, b) => b.recaudado - a.recaudado || a.nombre.localeCompare(b.nombre)).slice(0, 10);
  const n = e => DB.aportes.filter(a => a.estado === e).length, rev = n('rechazado') + n('confirmado');
  return { recaudacionMensual: meses, categorias: cats, comprobantes: { rechazados: n('rechazado'), confirmados: n('confirmado'), pendientes: n('pendiente'), total: DB.aportes.length, porcentajeRechazados: rev ? Math.round(n('rechazado') / rev * 1000) / 10 : 0 }, diasVentana: dias,
    proximasAVencer: DB.campanas.filter(c => c.estado === 'activa' && c.fechaLimite && diasA(c.fechaLimite) >= 0 && diasA(c.fechaLimite) <= dias).sort((a, b) => a.fechaLimite.localeCompare(b.fechaLimite)).slice(0, 20).map(cmp),
    totales: { usuarios: DB.usuarios.length, suspendidos: DB.usuarios.filter(u => !u.activo).length, campanasPendientes: DB.campanas.filter(c => c.estado === 'pendiente').length, reportesPendientes: DB.reportes.filter(r => r.estado === 'pendiente').length, activas: DB.campanas.filter(c => c.estado === 'activa').length } };
});
R('GET', '/admin/bitacora', ({ q }) => { ADMIN(); const l = DB.bitacora.filter(x => !q.accion || x.accion.startsWith(q.accion)).sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id - a.id), o = Math.max(0, +q.salto || 0); return { total: l.length, items: l.slice(o, o + Math.min(200, +q.limite || 50)) } });
R('POST', '/admin/cron/vencimientos', () => { const u = ADMIN(), h = vencerCampanas(); audit(u, 'cron.vencimientos_manual', 'sistema', null, { finalizadas: h.length }); return { ok: true, finalizadas: h.map(c => ({ id: c.id, titulo: c.titulo })) } });
