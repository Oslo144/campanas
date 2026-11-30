/* Datos de demostración (se crean la primera vez que se abre la página) */
const CATS0 = [['salud', '#f43f5e'], ['educacion', '#60a5fa'], ['emergencia', '#f59e0b'], ['animales', '#34d399'], ['deporte', '#fb923c'], ['cultura', '#a78bfa'], ['medio ambiente', '#4ade80'], ['vivienda', '#38bdf8'], ['alimentacion', '#facc15'], ['discapacidad', '#f472b6'], ['adultos mayores', '#94a3b8'], ['ninez', '#fb7185'], ['comunidad', '#2dd4bf'], ['reconstruccion', '#fbbf24'], ['salud mental', '#c084fc'], ['rescate animal', '#86efac'], ['bomberos', '#ef4444'], ['arte', '#e879f9'], ['tecnologia', '#22d3ee'], ['mujeres', '#f9a8d4']];
const FOTO_CAMP = {
  "Operación para Mateo": "img/campanas/01-operacion-para-mateo.jpg",
  "Útiles para una escuela rural": "img/campanas/02-utiles-escuela-rural.jpg",
  "Techo para las familias afectadas por la riada": "img/campanas/03-techo-familias-riada.jpg",
  "Refugio Patitas Felices": "img/campanas/04-refugio-patitas-felices.jpg",
  "Silla de ruedas para doña Carmen": "img/campanas/05-silla-de-ruedas-dona-carmen.jpg",
  "Biblioteca comunitaria en El Alto": "img/campanas/06-biblioteca-el-alto.jpg",
  "Incendio en la Chiquitania: ayuda inmediata": "img/campanas/07-incendio-chiquitania.jpg",
  "Esterilización gratuita de perros callejeros": "img/campanas/08-esterilizacion-perros-callejeros.jpg",
  "Quimioterapia para Lucía": "img/campanas/09-quimioterapia-para-lucia.jpg",
  "Computadoras para el colegio San Andrés": "img/campanas/10-computadoras-colegio-san-andres.jpg",
  "Comedor para adultos mayores": "img/campanas/11-comedor-adultos-mayores.jpg",
  "Reforestación del cerro Mallasa": "img/campanas/12-reforestacion-mallasa.jpg",
  "Prótesis para Diego": "img/campanas/13-protesis-para-diego.jpg",
  "Kits escolares para niños de los Yungas": "img/campanas/14-kits-escolares-yungas.jpg",
  "Reconstrucción de casas tras el granizo": "img/campanas/15-reconstruccion-granizo.jpg",
  "Cirugía para el perro Bruno": "img/campanas/16-cirugia-perro-bruno.jpg",
  "Uniformes para la liga barrial de fútbol": "img/campanas/17-uniformes-liga-futbol.jpg",
  "Taller de música para jóvenes": "img/campanas/18-taller-de-musica.jpg",
  "Alimentos para ollas comunes": "img/campanas/19-ollas-comunes.jpg",
  "Salud mental en los colegios": "img/campanas/20-salud-mental-colegios.jpg",
  "Panel solar para la posta de salud rural": "img/campanas/21-panel-solar-posta.jpg",
  "Rescate de fauna en el Madidi": "img/campanas/22-rescate-fauna-madidi.jpg",
  "Equipos para bomberos voluntarios": "img/campanas/23-equipos-bomberos.jpg",
  "Biblioteca móvil para el altiplano": "img/campanas/24-biblioteca-movil-altiplano.jpg",
  "Cirugía de Valeria": "img/campanas/25-cirugia-de-valeria.jpg",
};
const INSIGNIAS = [
  { codigo: 'primer_aporte', nombre: 'Primer Aporte', descripcion: 'Confirmaron tu primera donación', icono: 'bi-flower2' },
  { codigo: 'impulsor_inicial', nombre: 'Impulsor Inicial', descripcion: 'Fuiste el primer donante de una campaña', icono: 'bi-rocket-takeoff-fill' },
  { codigo: 'donante_recurrente', nombre: 'Donante Recurrente', descripcion: 'Apoyaste 3 o más campañas distintas', icono: 'bi-gem' }];
const MOTIVOS_RECHAZO = ['Comprobante ilegible', 'El monto no coincide', 'No se recibió el depósito', 'Comprobante duplicado o alterado', 'Otro'];

function svgImg(w, h, c1, c2, t, sub = '') {
  const x = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const pal = String(t).split(' '); const L = []; let l = ''; pal.forEach(p => { if ((l + ' ' + p).trim().length > 26 && l) { L.push(l); l = p } else l = (l + ' ' + p).trim() }); if (l) L.push(l);
  const fs = Math.round(w / 24), y0 = h / 2 - (L.length - 1) * fs * .6;
  const s = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/>${L.map((q, i) => `<text x="${w / 2}" y="${y0 + i * fs * 1.2}" fill="#fff" font-family="Arial" font-size="${fs}" font-weight="700" text-anchor="middle">${x(q)}</text>`).join('')}<text x="${w / 2}" y="${h - fs}" fill="#ffffffcc" font-family="Arial" font-size="${fs * .6}" text-anchor="middle">${x(sub)}</text></svg>`;
  return 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(s)));
}

function sembrar(nube = false) {
  let s = 20261127;
  const rnd = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
  const pick = a => a[rnd() * a.length | 0], int = (a, b) => a + (rnd() * (b - a + 1) | 0);
  const now = Date.now(), ago = d => new Date(now - d * 864e5 - int(0, 80000) * 1000).toISOString();
  const day = d => new Date(now + d * 864e5).toLocaleDateString('en-CA');
  const slug = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const NOM = ['Valeria', 'Mateo', 'Camila', 'Diego', 'Lucía', 'Sebastián', 'Daniela', 'Andrés', 'Fernanda', 'Marco', 'Paola', 'Rodrigo', 'Carla', 'Gabriel', 'Ximena', 'Javier', 'Mariana', 'Álvaro', 'Sofía', 'Luis', 'Karen', 'Pablo', 'Rosario', 'Jhonny', 'Elizabeth', 'Ariel'];
  const APE = ['Mamani', 'Quispe', 'Flores', 'Choque', 'Condori', 'Vargas', 'Rojas', 'Gutiérrez', 'Sánchez', 'Torrez', 'Fernández', 'Poma', 'Villca', 'Apaza', 'Salazar', 'Limachi', 'Cruz', 'Ramos', 'Alanoca', 'Montes'];
  const CAMP = [['Operación para Mateo', 'salud', 15000, 'activa'], ['Útiles para una escuela rural', 'educacion', 4000, 'activa'], ['Techo para las familias afectadas por la riada', 'emergencia', 25000, 'activa'], ['Refugio Patitas Felices', 'animales', 8000, 'activa'], ['Silla de ruedas para doña Carmen', 'discapacidad', 3500, 'cumplida'], ['Biblioteca comunitaria en El Alto', 'educacion', 6000, 'activa'], ['Incendio en la Chiquitania: ayuda inmediata', 'emergencia', 30000, 'activa'], ['Esterilización gratuita de perros callejeros', 'animales', 5000, 'cumplida'], ['Quimioterapia para Lucía', 'salud', 20000, 'activa'], ['Computadoras para el colegio San Andrés', 'tecnologia', 9000, 'activa'], ['Comedor para adultos mayores', 'adultos mayores', 7000, 'activa'], ['Reforestación del cerro Mallasa', 'medio ambiente', 4500, 'cumplida'], ['Prótesis para Diego', 'discapacidad', 12000, 'activa'], ['Kits escolares para niños de los Yungas', 'ninez', 3000, 'cumplida'], ['Reconstrucción de casas tras el granizo', 'reconstruccion', 18000, 'activa'], ['Cirugía para el perro Bruno', 'animales', 2500, 'cumplida'], ['Uniformes para la liga barrial de fútbol', 'deporte', 2000, 'activa'], ['Taller de música para jóvenes', 'cultura', 3500, 'activa'], ['Alimentos para ollas comunes', 'alimentacion', 6000, 'activa'], ['Salud mental en los colegios', 'salud mental', 5000, 'activa'], ['Panel solar para la posta de salud rural', 'comunidad', 14000, 'pendiente'], ['Rescate de fauna en el Madidi', 'rescate animal', 10000, 'pendiente'], ['Equipos para bomberos voluntarios', 'bomberos', 8000, 'pendiente'], ['Biblioteca móvil para el altiplano', 'educacion', 4000, 'cerrada'], ['Cirugía de Valeria', 'salud', 9000, 'cerrada']];
  const MSG = ['¡Mucho ánimo!', 'Con todo mi cariño', 'Dios los bendiga', 'Es lo que puedo, pero de corazón', 'Fuerza, ustedes pueden', 'Compartí la campaña con mi familia', 'Gracias por esta iniciativa', 'Un granito de arena', 'Siempre juntos', 'Adelante, ya falta poco', ''];
  const AVT = ['Ya compramos los primeros materiales y comenzamos las entregas.', 'Gracias a ustedes llegamos a la mitad de la meta. Seguimos adelante.', 'Hoy hicimos la primera entrega y el equipo recibió a las familias.', 'Publicamos los comprobantes de los gastos de esta semana.', 'Visita de seguimiento: todo avanza según lo planificado.'];
  const GAS = ['Compra de materiales', 'Transporte y logística', 'Medicamentos', 'Alimentos', 'Honorarios del especialista', 'Impresión y difusión', 'Equipamiento'];
  const COM = ['¡Qué bonita iniciativa, ya aporté!', 'Compartido en mi grupo de WhatsApp.', 'Mucha fuerza para toda la familia.', 'Gracias por la transparencia con los gastos.', '¿Cuándo es la próxima entrega?', 'Ya falta poco, ¡vamos!', 'Que Dios los bendiga.', 'Excelente trabajo del equipo organizador.'];
  const db = { seq: {}, categorias: [], usuarios: [], campanas: [], aportes: [], comprobantes: {}, avances: [], gastos: [], comentarios: [], reacciones: [], favoritos: [], notificaciones: [], reportes: [], bitacora: [], usuarioInsignias: [], tokens: [] };
  const add = (t, o) => { o.id = db.seq[t] = (db.seq[t] || 0) + 1; db[t].push(o); return o };
  CATS0.forEach(([nombre, color]) => add('categorias', { nombre, color }));
  const cat = Object.fromEntries(db.categorias.map(c => [c.nombre, c]));
  if (!nube) add('usuarios', { nombre: 'Administración', email: 'admin@demo.bo', rol: 'admin', foto: '', bio: '', hash: hp('Admin12345'), activo: true, motivoSuspension: '', creadoEn: ago(90) });
  if (!nube) { add('usuarios', { nombre: 'Organizador Demo', email: 'organizador@demo.bo', rol: 'organizador', foto: '', bio: '', hash: hp('Demo12345'), activo: true, motivoSuspension: '', creadoEn: ago(60) }); add('usuarios', { nombre: 'Donante Demo', email: 'donante@demo.bo', rol: 'donante', foto: '', bio: '', hash: hp('Demo12345'), activo: true, motivoSuspension: '', creadoEn: ago(60) }) }
  const us = NOM.map((n, i) => add('usuarios', { nombre: `${n} ${APE[i % APE.length]}`, email: `${slug(n)}.${slug(APE[i % APE.length])}${i}@demo.bo`, rol: i < 6 ? 'organizador' : 'donante', foto: '', bio: '', ...(nube ? {} : { hash: hp('Demo12345') }), activo: true, motivoSuspension: '', creadoEn: ago(int(30, 80)) }));
  const orgs = us.slice(0, 6), dons = us.slice(6);
  const banco = ['Banco Unión', 'Banco Mercantil', 'BNB', 'Banco Ganadero', 'BISA'];
  const camps = CAMP.map(([t, k, meta, e], i) => add('campanas', {
    titulo: t, descripcion: `Ayúdanos a lograr "${t}". Cada aporte llega íntegro y publicaremos fotos y gastos para que veas cómo se usa.`, categoriaId: cat[k].id, organizadorId: orgs[i % 6].id,
    foto: FOTO_CAMP[t] || svgImg(800, 400, cat[k].color, '#0b1f4d', t, k), qr: '', metaMonto: meta, estado: e, verificada: e !== 'pendiente', observaciones: null, hito: 0,
    fechaLimite: e === 'activa' ? day(int(7, 60)) : e === 'pendiente' ? day(45) : day(-int(2, 20)), creadaEn: ago(int(45, 330)), recaudado: 0, totalAportes: 0,
    banco: pick(banco), titular: `${NOM[i % 6]} ${APE[i % APE.length]}`, numeroCuenta: `10${int(10000000, 99999999)}`
  }));
  // aportes
  camps.forEach((c, i) => {
    const e = c.estado; if (e === 'pendiente') return; const f = Math.max(1, Math.round(c.metaMonto / 5000)), cd = Math.max(3, Math.floor((now - Date.parse(c.creadaEn)) / 864e5));
    const target = e === 'cumplida' ? c.metaMonto : e === 'activa' ? c.metaMonto * (.15 + rnd() * .7) : c.metaMonto * .4; let sum = 0, n = 0;
    while (sum < target) { const m = pick([20, 30, 50, 50, 80, 100, 100, 150, 200, 300, 500]) * f, d = int(1, cd - 1), fe = ago(d); sum += m; n++; const a = add('aportes', { campanaId: c.id, usuarioId: pick(dons).id, monto: m, anonimo: rnd() < .2, mensaje: pick(MSG), estado: 'confirmado', fecha: fe, revisadoEn: fe }); a.nroOperacion = 'OP' + (100000 + a.id * 7); a.codigoCertificado = 'CS-' + hash53('c' + a.id).slice(0, 10).toUpperCase(); a.hash = 'h' + a.id }
    c.recaudado = sum; c.totalAportes = n; c.hito = Math.min(100, sum / c.metaMonto * 100) >= 100 ? 100 : sum / c.metaMonto * 100 >= 80 ? 80 : sum / c.metaMonto * 100 >= 50 ? 50 : 0;
    if (e === 'activa') {
      for (let j = int(1, 2); j > 0; j--) { const a = add('aportes', { campanaId: c.id, usuarioId: pick(dons).id, monto: pick([30, 50, 100, 200]), anonimo: rnd() < .2, mensaje: pick(MSG), estado: 'pendiente', fecha: ago(int(0, 2)), revisadoEn: null }); a.nroOperacion = 'OP' + (100000 + a.id * 7); a.hash = 'h' + a.id; db.comprobantes[a.id] = svgImg(400, 260, '#0f4c5c', '#16707f', 'Comprobante #' + a.id, 'Bs ' + a.monto) }
      if (rnd() < .5) { const a = add('aportes', { campanaId: c.id, usuarioId: pick(dons).id, monto: 40, anonimo: false, mensaje: '', estado: 'rechazado', fecha: ago(int(2, 6)), revisadoEn: ago(1), motivoRechazo: 'Comprobante ilegible' }); a.nroOperacion = 'OP' + (100000 + a.id * 7); a.hash = 'h' + a.id }
    }
  });
  // avances y gastos
  const fac = svgImg(400, 520, '#f5f7f7', '#dfe9e9', 'Factura', 'Comprobante de gasto').replace('fill="#fff"', 'fill="#333"');
  camps.forEach((c, i) => { if (c.estado === 'pendiente') return; for (let j = int(1, 2); j > 0; j--) { const v = add('avances', { campanaId: c.id, texto: pick(AVT), foto: rnd() < .5 ? svgImg(800, 400, '#1d4ed8', '#0e7490', 'Avance', c.titulo) : '', fecha: ago(int(1, 20)) }); add('gastos', { campanaId: c.id, avanceId: v.id, concepto: pick(GAS), monto: Math.max(10, Math.round(c.recaudado * (.05 + rnd() * .15) / 10) * 10), facturaUrl: fac, fecha: ago(int(1, 15)) }) } });
  // comentarios, notificaciones, reacciones, favoritos
  const vivas = camps.filter(c => c.estado !== 'pendiente'), gente = [...dons, ...orgs];
  for (let i = 0; i < 45; i++) add('comentarios', { campanaId: pick(vivas).id, usuarioId: pick(gente).id, texto: pick(COM), fecha: ago(int(0, 25)) });
  for (let i = 0; i < 40; i++) { const k = pick(vivas); add('notificaciones', { usuarioId: pick(dons).id, campanaId: k.id, texto: pick([`Tu aporte de Bs ${pick([50, 100, 200])} a "${k.titulo}" fue confirmado`, `Nuevo avance en "${k.titulo}"`, `"${k.titulo}" alcanzó su meta`]), leida: rnd() < .5, fecha: ago(int(0, 20)) }) }
  db.avances.forEach(v => { for (let j = int(0, 4); j > 0; j--) { const u = pick(dons).id, t = pick(['corazon', 'aplauso']); if (!db.reacciones.some(r => r.avanceId === v.id && r.usuarioId === u && r.tipo === t)) db.reacciones.push({ avanceId: v.id, usuarioId: u, tipo: t }) } });
  for (let i = 0; i < 18; i++) { const u = pick(dons).id, c = pick(vivas).id; if (!db.favoritos.some(f => f.usuarioId === u && f.campanaId === c)) db.favoritos.push({ usuarioId: u, campanaId: c }) }
  // insignias
  const vistos = new Set(), porUsr = {}, primeras = new Set();
  [...db.aportes].filter(a => a.estado === 'confirmado').sort((a, b) => a.fecha.localeCompare(b.fecha)).forEach(a => { (porUsr[a.usuarioId] ??= new Set()).add(a.campanaId); if (!vistos.has(a.campanaId)) { vistos.add(a.campanaId); primeras.add(a.usuarioId) } });
  const gana = (u, c) => { if (!db.usuarioInsignias.some(x => x.usuarioId === u && x.codigo === c)) db.usuarioInsignias.push({ usuarioId: u, codigo: c, otorgadaEn: ago(int(1, 20)) }) };
  Object.entries(porUsr).forEach(([u, set]) => { gana(+u, 'primer_aporte'); if (set.size >= 3) gana(+u, 'donante_recurrente'); if (primeras.has(+u)) gana(+u, 'impulsor_inicial') });
  // denuncias y bitácora
  [0, 3].forEach(i => add('reportes', { campanaId: camps[i].id, usuarioId: pick(dons).id, motivo: i ? 'informacion_falsa' : 'fraude', detalle: 'Me parece sospechoso, por favor revisen.', estado: 'pendiente', respuesta: '', creadoEn: ago(1), resueltoEn: null }));
  add('bitacora', { fecha: ago(2), actorId: null, actor: 'Sistema', accion: 'sistema.datos_demo', entidad: 'sistema', entidadId: null, detalle: { mensaje: 'Datos de demostración creados' } });
  return db;
}
