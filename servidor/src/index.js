// Aluma Fit: cuentas y datos. Cada usuario ve solo lo suyo.
import { DurableObject } from 'cloudflare:workers';

const enc = new TextEncoder();
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const sha = async t => hex(await crypto.subtle.digest('SHA-256', enc.encode(t)));
const azar = n => hex(crypto.getRandomValues(new Uint8Array(n)));
const igual = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
const J = (o, status = 200) => Response.json(o, { status });
const mal = (error, status = 400) => J({ error }, status);
const DIA = 864e5, SESION = 180 * DIA;
const RE = { user: /^[a-z0-9._-]{3,30}$/, clave: /^[0-9a-f]{64}$/, doc: /^(base|dia:\d{4}-\d{2}-\d{2})$/, foto: /^[a-z0-9]{8,40}$/ };

export default {
  async fetch(req, env) {
    const cors = { 'Access-Control-Allow-Origin': env.ORIGEN, 'Access-Control-Allow-Headers': 'authorization,content-type', 'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE', 'Access-Control-Max-Age': '86400', Vary: 'Origin' };
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    let r;
    try { r = await env.DATOS.get(env.DATOS.idFromName('fit')).fetch(req); }
    catch (e) { console.error(e); r = mal('El servidor no respondió. Probá de nuevo.', 500); }
    r = new Response(r.body, r);
    for (const k in cors) r.headers.set(k, cors[k]);
    r.headers.set('Cache-Control', 'no-store');
    r.headers.set('X-Content-Type-Options', 'nosniff');
    return r;
  }
};

export class Datos extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS usuarios(id TEXT PRIMARY KEY, user TEXT UNIQUE NOT NULL, nombre TEXT NOT NULL, sal TEXT NOT NULL, hash TEXT NOT NULL, admin INTEGER NOT NULL, creado INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS sesiones(t TEXT PRIMARY KEY, uid TEXT NOT NULL, vence INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS docs(uid TEXT, k TEXT, v TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY(uid,k));
      CREATE TABLE IF NOT EXISTS fotos(uid TEXT, id TEXT, b BLOB NOT NULL, PRIMARY KEY(uid,id));
      CREATE TABLE IF NOT EXISTS intentos(k TEXT PRIMARY KEY, c INTEGER NOT NULL, hasta INTEGER NOT NULL);`);
  }
  uno(q, ...a) { return this.sql.exec(q, ...a).toArray()[0]; }

  async fetch(req) {
    const u = new URL(req.url), ruta = req.method + ' ' + u.pathname, ip = req.headers.get('CF-Connecting-IP') || 'x';
    if (+req.headers.get('content-length') > 2e6) return mal('Es demasiado grande.', 413);
    const cuerpo = async () => { try { const o = await req.json(); return o && typeof o === 'object' ? o : {}; } catch { return {}; } };

    if (ruta === 'GET /estado') return J({ vacio: !this.uno('SELECT 1 FROM usuarios LIMIT 1') });
    if (ruta === 'POST /alta') {
      if (this.frenado('ip:' + ip)) return mal('Demasiados intentos. Esperá 15 minutos.', 429);
      const b = await cuerpo(), h = await sha(String(b.codigo || ''));
      if (!igual(h, this.env.ALTA_SHA256)) { this.fallo('ip:' + ip, 20); return mal('El enlace para crear el primer usuario no es válido.', 403); }
      if (this.uno('SELECT 1 FROM usuarios LIMIT 1')) return mal('El primer usuario ya fue creado. Entrá con tu usuario y contraseña.', 409);
      const r = await this.crear(b, 1); if (r.error) return mal(r.error);
      return this.abrir(r.id);
    }
    if (ruta === 'POST /entrar') {
      const b = await cuerpo(), user = String(b.user || '').toLowerCase(), kU = 'u:' + user.slice(0, 40) + '|' + ip, kI = 'ip:' + ip;
      if (this.frenado(kU) || this.frenado(kI)) return mal('Demasiados intentos. Esperá 15 minutos.', 429);
      const x = this.uno('SELECT * FROM usuarios WHERE user=?', user), h = await sha((x?.sal || 'sal') + '|' + String(b.clave || ''));
      if (!x || !igual(h, x.hash)) { this.fallo(kU, 8); this.fallo(kI, 40); return mal('Usuario o contraseña incorrectos.', 401); }
      this.sql.exec('DELETE FROM intentos WHERE k=?', kU);
      return this.abrir(x.id);
    }

    // de acá en adelante hace falta sesión
    const tk = (req.headers.get('authorization') || '').replace(/^Bearer /, ''), th = await sha(tk), ahora = Date.now();
    const yo = this.uno('SELECT u.id,u.user,u.nombre,u.admin,u.sal,u.hash,s.vence FROM sesiones s JOIN usuarios u ON u.id=s.uid WHERE s.t=? AND s.vence>?', th, ahora);
    if (!yo) return mal('Tu sesión terminó. Entrá de nuevo.', 401);
    if (yo.vence - ahora < SESION - 7 * DIA) this.sql.exec('UPDATE sesiones SET vence=? WHERE t=?', ahora + SESION, th);

    if (ruta === 'POST /salir') { this.sql.exec('DELETE FROM sesiones WHERE t=?', th); return J({ ok: 1 }); }
    if (ruta === 'POST /mi-clave') {
      const b = await cuerpo(), k = 'c:' + yo.id;
      if (this.frenado(k)) return mal('Demasiados intentos. Esperá 15 minutos.', 429);
      if (!igual(await sha(yo.sal + '|' + String(b.vieja || '')), yo.hash)) { this.fallo(k, 8); return mal('La contraseña actual no es esa.', 403); }
      if (!RE.clave.test(b.nueva)) return mal('La contraseña nueva no es válida.');
      await this.poner(yo.id, b.nueva); this.sql.exec('DELETE FROM sesiones WHERE uid=? AND t<>?', yo.id, th); return J({ ok: 1 });
    }

    if (ruta === 'GET /docs') {
      const d = Math.max(0, parseInt(u.searchParams.get('desde')) || 0);
      const docs = this.sql.exec('SELECT k,v,n FROM docs WHERE uid=? AND n>? ORDER BY n', yo.id, d).toArray();
      return J({ docs, n: docs.length ? docs.at(-1).n : d });
    }
    if (ruta === 'PUT /docs') {
      const b = await cuerpo(), l = b.docs;
      if (!Array.isArray(l) || !l.length || l.length > 200 || !l.every(x => x && RE.doc.test(x.k) && typeof x.v === 'string' && x.v.length < 3e5)) return mal('Datos no válidos.');
      const max = this.uno('SELECT COALESCE(MAX(n),0) m FROM docs WHERE uid=?', yo.id).m;
      if (max > (+b.desde || 0)) return mal('Hay cambios más nuevos.', 409);   // primero hay que bajarlos
      let n = max;
      this.ctx.storage.transactionSync(() => { for (const x of l) this.sql.exec('INSERT INTO docs(uid,k,v,n) VALUES(?,?,?,?) ON CONFLICT(uid,k) DO UPDATE SET v=excluded.v,n=excluded.n', yo.id, x.k, x.v, ++n); });
      return J({ n });
    }
    const f = u.pathname.match(/^\/fotos\/([^/]+)$/);
    if (f) {
      const id = f[1]; if (!RE.foto.test(id)) return mal('Foto no válida.');
      if (req.method === 'GET') { const x = this.uno('SELECT b FROM fotos WHERE uid=? AND id=?', yo.id, id); return x ? new Response(x.b, { headers: { 'content-type': 'image/jpeg' } }) : mal('No está.', 404); }
      if (req.method === 'DELETE') { this.sql.exec('DELETE FROM fotos WHERE uid=? AND id=?', yo.id, id); return J({ ok: 1 }); }
      if (req.method === 'PUT') {
        const b = await req.arrayBuffer(), v = new Uint8Array(b);
        if (b.byteLength > 1.5e6 || v[0] !== 0xff || v[1] !== 0xd8) return mal('Foto no válida.');
        this.sql.exec('INSERT OR REPLACE INTO fotos(uid,id,b) VALUES(?,?,?)', yo.id, id, b); return J({ ok: 1 });
      }
    }

    // administrar usuarios: el administrador no ve los datos de los demás
    if (u.pathname === '/usuarios' || u.pathname.startsWith('/usuarios/')) {
      if (!yo.admin) return mal('Solo el administrador puede hacer esto.', 403);
      if (ruta === 'GET /usuarios') return J({ usuarios: this.sql.exec('SELECT id,user,nombre,admin FROM usuarios ORDER BY creado').toArray() });
      if (ruta === 'POST /usuarios') { const r = await this.crear(await cuerpo(), 0); return r.error ? mal(r.error) : J(r); }
      const m = u.pathname.match(/^\/usuarios\/([0-9a-f]{24})$/), x = m && this.uno('SELECT id FROM usuarios WHERE id=?', m[1]);
      if (!x) return mal('Ese usuario no existe.', 404);
      if (x.id === yo.id) return mal('Tu propio usuario se maneja desde Mi cuenta.');
      if (req.method === 'PUT') { const b = await cuerpo(); if (!RE.clave.test(b.clave)) return mal('La contraseña no es válida.'); await this.poner(x.id, b.clave); this.sql.exec('DELETE FROM sesiones WHERE uid=?', x.id); return J({ ok: 1 }); }
      if (req.method === 'DELETE') { this.ctx.storage.transactionSync(() => { for (const t of ['sesiones', 'docs', 'fotos']) this.sql.exec(`DELETE FROM ${t} WHERE uid=?`, x.id); this.sql.exec('DELETE FROM usuarios WHERE id=?', x.id); }); return J({ ok: 1 }); }
    }
    return mal('No existe.', 404);
  }

  async crear(b, admin) {
    const user = String(b.user || '').toLowerCase(), nombre = String(b.nombre || '').trim().slice(0, 30);
    if (!RE.user.test(user)) return { error: 'El usuario va de 3 a 30 letras o números, sin espacios ni acentos.' };
    if (!nombre) return { error: 'Falta el nombre.' };
    if (!RE.clave.test(b.clave)) return { error: 'La contraseña no es válida.' };
    const id = azar(12), sal = azar(16), hash = await sha(sal + '|' + b.clave);
    if (this.uno('SELECT 1 FROM usuarios WHERE user=?', user)) return { error: 'Ese usuario ya existe. Elegí otro.' };
    if (admin && this.uno('SELECT 1 FROM usuarios LIMIT 1')) return { error: 'El primer usuario ya fue creado.' };
    this.sql.exec('INSERT INTO usuarios VALUES(?,?,?,?,?,?,?)', id, user, nombre, sal, hash, admin, Date.now());
    return { id, user, nombre, admin };
  }
  async poner(id, clave) { const sal = azar(16), h = await sha(sal + '|' + clave); this.sql.exec('UPDATE usuarios SET sal=?,hash=? WHERE id=?', sal, h, id); }
  async abrir(id) {
    const token = azar(32), t = await sha(token), x = this.uno('SELECT id,user,nombre,admin FROM usuarios WHERE id=?', id);
    this.sql.exec('DELETE FROM sesiones WHERE vence<?', Date.now());
    this.sql.exec('INSERT INTO sesiones VALUES(?,?,?)', t, id, Date.now() + SESION);
    return J({ token, ...x });
  }
  frenado(k) { const x = this.uno('SELECT c,hasta FROM intentos WHERE k=?', k); return !!x && x.c <= 0 && x.hasta > Date.now(); }
  fallo(k, tope) {
    const a = Date.now(); this.sql.exec('DELETE FROM intentos WHERE hasta<?', a);
    this.sql.exec('INSERT INTO intentos VALUES(?,?,?) ON CONFLICT(k) DO UPDATE SET c=c-1,hasta=excluded.hasta', k, tope - 1, a + 9e5);
  }
}
