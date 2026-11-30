/* Base de datos local: vive en memoria y se guarda en localStorage (rápido, sin servidor) */
const DB_KEY = 're_db_v1';
let DB = null, _pt = null;
const hash53 = (s, seed = 0) => { let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed; for (let i = 0, c; i < s.length; i++) { c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677) } h1 = Math.imul(h1 ^ h1 >>> 16, 2246822507) ^ Math.imul(h2 ^ h2 >>> 13, 3266489909); h2 = Math.imul(h2 ^ h2 >>> 16, 2246822507) ^ Math.imul(h1 ^ h1 >>> 13, 3266489909); return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36) };
const hp = p => hash53(String(p) + '|red-esperanza'); // demo: en un servidor real se usaría bcrypt
function dbPersist() { _pt = null; try { localStorage.setItem(DB_KEY, JSON.stringify(DB)) } catch { toast('No hay espacio en el navegador. Usa imágenes más pequeñas o restablece los datos demo.', true) } }
function dbLoad() { try { const s = localStorage.getItem(DB_KEY); if (s) { DB = JSON.parse(s); return } } catch { } DB = sembrar(); dbPersist() }
function dbSave() { dispatchEvent(new Event('db-change')); if (NUBE) return nubeProgramar(); clearTimeout(_pt); _pt = setTimeout(dbPersist, 150) }
const nid = t => NUBE ? idNube() : DB.seq[t] = (DB.seq[t] || 0) + 1;
addEventListener('pagehide', () => { if (!NUBE && _pt) { clearTimeout(_pt); dbPersist() } });
addEventListener('storage', e => { if (!NUBE && e.key === DB_KEY && e.newValue) { try { DB = JSON.parse(e.newValue); dispatchEvent(new Event('db-change')) } catch { } } });
