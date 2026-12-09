import { afterEach, expect, it, vi } from 'vitest';
import { filaSolicitud, ingresar, pedir } from '../../src/services/gateway';

afterEach(() => vi.unstubAllGlobals());

it('CP-11: convierte ambos roles de Spring a los nombres que ya usan los paneles', async () => {
  const enviar = vi.fn();
  vi.stubGlobal('fetch', enviar);
  for (const [rol, esperado] of [['JEFE_MANTENIMIENTO', 'Jefe de Mantenimiento'], ['ARRENDATARIO', 'Arrendatario']]) {
    enviar.mockResolvedValueOnce(Response.json({ rol, token: 'prueba', email: 'a@example.org' }));
    expect((await ingresar('a@example.org', 'demo')).rol).toBe(esperado);
  }
});

it('CP-12: conserva el formato original de las filas recibidas del servidor', () => {
  expect(filaSolicitud({ id: 10, recursoNombre: 'Ascensor', estado: 'EN_PROCESO', fechaCreacion: '2026-11-27T10:11:00' }))
    .toMatchObject({ id: 10, activo: 'Ascensor', estado: 'En ejecución', fecha: '2026-11-27' });
});

it('CP-13: envía el JWT y procesa la respuesta vacía de un borrado', async () => {
  const enviar = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
  vi.stubGlobal('fetch', enviar);
  await expect(pedir('/inventario/3', { token: 'ejemplo', method: 'DELETE' })).resolves.toBeNull();
  expect(enviar.mock.calls[0][1].headers.Authorization).toBe('Bearer ejemplo');
});
