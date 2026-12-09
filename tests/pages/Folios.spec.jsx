import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import Folios from '../../src/pages/Folios';
import { pedir } from '../../src/services/gateway';

vi.mock('../../src/services/gateway', () => ({ pedir: vi.fn() }));

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

async function abrir() {
  pedir.mockResolvedValueOnce([
    { id: 12, recursoNombre: 'Ascensor', descripcion: 'Ruido', estado: 'PENDIENTE', prioridad: 'ALTA' },
    { id: 24, recursoNombre: 'Caldera', descripcion: 'Reparada', estado: 'RESUELTA', prioridad: 'MEDIA' }
  ]);
  render(<Folios token="sesion" />);
  await screen.findByText('Ruido');
}

it('CP-34: filtra folios por activo y avisa si no encuentra coincidencias', async () => {
  await abrir();
  const buscar = screen.getByRole('searchbox');
  fireEvent.change(buscar, { target: { value: ' CALDERA ' } });
  expect(screen.queryByText('Ruido')).toBeNull();
  expect(screen.getByText('Reparada')).toBeTruthy();
  fireEvent.change(buscar, { target: { value: 'sin resultado' } });
  expect(screen.getByRole('status').textContent).toBe('Sin coincidencias.');
});

it('CP-35: impide enviar una descripción de falla que solo contiene espacios', async () => {
  await abrir();
  fireEvent.click(screen.getByRole('button', { name: 'Editar' }));
  fireEvent.change(screen.getByLabelText('Descripción'), { target: { value: '   ' } });
  fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));
  expect(screen.getByRole('alert').textContent).toContain('descripción');
  expect(pedir).toHaveBeenCalledTimes(1);
});
