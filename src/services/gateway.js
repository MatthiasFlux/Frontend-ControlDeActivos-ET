// En Vitest las pruebas originales conservan la demo; npm run dev usa el Gateway.
export const gateway = import.meta.env.VITE_MODO_DEMO === 'true' || import.meta.env.MODE === 'test' ? '' : '/torre-api';
const sesionCookie = 'sesion-del-navegador';

export async function pedir(ruta, { token, method = 'GET', body, signal } = {}) {
  const headers = { Accept: 'application/json' };
  if (method !== 'GET') headers['X-Torre-Central'] = '1';
  if (token && token !== sesionCookie) headers.Authorization = 'Bearer ' + token;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  let res;
  try {
    res = await fetch(gateway + ruta, { method, headers, signal, credentials: 'same-origin', body: JSON.stringify(body) });
  } catch (cause) {
    if (signal?.aborted) throw cause;
    throw new Error('No se pudo conectar con el servidor.', { cause });
  }
  if (!res.ok) {
    const detalle = await res.json().catch(() => ({}));
    if (res.status === 401 && token) window.dispatchEvent(new Event('torre:sesion-vencida'));
    const error = new Error(res.status === 403 ? 'No tienes permiso para realizar esta acción.' : detalle.error || detalle.message || 'Error HTTP ' + res.status);
    error.status = res.status;
    throw error;
  }
  return res.status === 204 ? null : res.json();
}

export async function ingresar(email, password) {
  const usuario = await pedir('/acceso/login', { method: 'POST', body: { email, password } });
  return adaptarPerfil(usuario);
}

function adaptarPerfil(usuario) {
  const roles = { ADMIN:'Administrador', TECNICO:'Técnico', ARRENDATARIO: 'Arrendatario', JEFE_MANTENIMIENTO: 'Jefe de Mantenimiento' };
  if (!roles[usuario.rol]) throw new Error('Este rol todavía no tiene una vista asociada.');
  return { ...usuario, token: gateway ? sesionCookie : usuario.token, correo: usuario.email, rol: roles[usuario.rol] };
}

export function registrar(nombre, email, password, oficina) {
  return pedir('/acceso/registrar', { method: 'POST', body: { nombre, email, password, oficina, rol: 'ARRENDATARIO' } });
}

export function filaSolicitud(s) {
  const estados = { PENDIENTE: 'Reportada', EN_PROCESO: 'En ejecución', RESUELTA: 'Finalizada', ANULADA:'Anulada' };
  return { id: s.id, activo: s.recursoNombre, solicitante: s.solicitanteNombre,
    descripcion: s.descripcion, fecha: s.fechaCreacion?.slice(0,10), estado: estados[s.estado] || s.estado,
    tecnico: s.tecnicoAsignado || 'Sin Asignar' };
}

export async function recuperarSesion() {
  const usuario = await pedir('/acceso/me');
  return adaptarPerfil(usuario);
}

export function salir() {
  return pedir('/sesion/salir', { method: 'POST' });
}
