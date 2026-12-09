// @vitest-environment node
import { createServer } from 'node:http';
import { Buffer } from 'node:buffer';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { sessionProxy } from '../../server/sessionProxy.mjs';

const servidores = [];
async function escuchar(handler) {
  const server = createServer(handler);
  servidores.push(server);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  return 'http://127.0.0.1:' + server.address().port;
}
let origen;
const roles = ['ARRENDATARIO','JEFE_MANTENIMIENTO'];
const tokens = new Map();
const fallas = [];
beforeAll(async () => {
  const api = await escuchar(async (req,res) => {
    let texto = '';
    for await (const parte of req) texto += parte;
    const datos = texto ? JSON.parse(texto) : {};
    const responder = (estado,obj) => { res.writeHead(estado, {'Content-Type':'application/json'}); res.end(JSON.stringify(obj)); };
    if (req.url === '/acceso/login') {
      const rol = roles[datos.email === 'jefe@example.org' ? 1 : 0];
      const token = 'prueba.' + Buffer.from(JSON.stringify({ exp:Math.floor(Date.now()/1000)+300,rol })).toString('base64url') + '.simulado';
      tokens.set(token,rol);
      return responder(200,{ token,rol,email:datos.email });
    }
    const rol = tokens.get(req.headers.authorization?.slice(7));
    if (!rol) return responder(401,{});
    if (req.url === '/bodega/7' && req.method === 'GET') return responder(200,{id:7,tipo:'ENTRADA'});
    if (req.url === '/acceso/me') return responder(200,{rol});
    if (req.url === '/incidencias' && req.method === 'POST') {
      fallas.push({id:1,...datos});
      return responder(201,fallas[0]);
    }
    if (req.url === '/incidencias') return responder(200,fallas);
    if (req.url.endsWith('/asignar') || req.url.endsWith('/resolver')) {
      if (rol !== roles[1]) return responder(403,{});
      return responder(200,{...fallas[0],estado:req.url.endsWith('/asignar')?'EN_PROCESO':'RESUELTA'});
    }
    responder(404,{});
  });
  const middleware = sessionProxy(api);
  origen = await escuchar((req,res) => middleware(req,res,() => res.end()));
});
afterAll(async () => {
  await Promise.all(servidores.map(s => new Promise(resolve => s.close(resolve))));
});

function solicitar(ruta, cookie, method = 'GET', body) {
  return fetch(origen + '/torre-api' + ruta, { method,
    headers: { 'X-Torre-Central':'1', ...(cookie ? { Cookie:cookie } : {}) }, body: JSON.stringify(body) });
}
async function login(email) {
  const respuesta = await solicitar('/acceso/login',null,'POST',{email,password:'prueba'});
  expect(respuesta.status).toBe(200);
  const cabecera = respuesta.headers.get('set-cookie');
  expect(cabecera).toContain('HttpOnly');
  expect(await respuesta.json()).not.toHaveProperty('token');
  return cabecera.split(';')[0];
}
it('CP-14: recupera el perfil tras una nueva petición y revoca la sesión al salir', async () => {
  const cookie = await login('a@example.org');
  expect(await (await solicitar('/acceso/me',cookie)).json()).toEqual({rol:roles[0]});
  expect((await solicitar('/sesion/salir',cookie,'POST')).status).toBe(204);
  expect((await solicitar('/acceso/me',cookie)).status).toBe(401);
});
it('CP-15: reenvía las operaciones por rol y conserva la sesión tras un 403', async () => {
  const arr = await login('a@example.org');
  expect((await solicitar('/incidencias',arr,'POST',{recursoId:4})).status).toBe(201);
  expect((await solicitar('/incidencias/1/asignar',arr,'PATCH',{})).status).toBe(403);
  expect((await solicitar('/acceso/me',arr)).status).toBe(200);
  const jefe = await login('jefe@example.org');
  expect(await (await solicitar('/incidencias',jefe)).json()).toHaveLength(1);
  for (const accion of ['asignar','resolver']) {
    expect((await solicitar('/incidencias/1/'+accion,jefe,'PATCH',{})).status).toBe(200);
  }
});

it('CP-33: consulta un movimiento por ID mediante la sesión del jefe', async () => {
  const cookie = await login('jefe@example.org');
  const respuesta = await solicitar('/bodega/7', cookie);
  expect(respuesta.status).toBe(200);
  expect(await respuesta.json()).toEqual({id:7,tipo:'ENTRADA'});
});
