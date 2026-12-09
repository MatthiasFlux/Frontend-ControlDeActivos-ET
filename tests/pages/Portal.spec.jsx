import {afterEach,expect,it,vi} from 'vitest';
import {render,screen,cleanup,fireEvent,waitFor} from '@testing-library/react';
import Portal from '../../src/pages/Portal';
import Modulo from '../../src/pages/Modulo';
import {pedir} from '../../src/services/gateway';
vi.mock('../../src/services/gateway',async(importar)=>({...await importar(),pedir:vi.fn()}));
afterEach(()=>{cleanup();vi.resetAllMocks();window.history.replaceState({},'','/');});
it('CP-28: impide abrir directorio por URL con rol de arrendatario',async()=>{
  window.history.replaceState({},'','/directorio');pedir.mockResolvedValue([]);
  render(<Portal usuario={{rol:'Arrendatario',token:'sesion'}} sidebarAbierta/>);
  await waitFor(()=>expect(window.location.pathname).toBe('/solicitar'));
  expect(screen.queryByRole('link',{name:'Usuarios'})).toBeNull();
  expect(pedir.mock.calls.some(([ruta])=>ruta==='/directorio')).toBe(false);
});
it('CP-29: muestra al administrador el directorio recuperado',async()=>{
  window.history.replaceState({},'','/directorio');pedir.mockResolvedValue([{id:9,nombre:'Laura Pérez',rol:'ARRENDATARIO'}]);
  render(<Portal usuario={{rol:'Administrador',token:'sesion'}} sidebarAbierta/>);
  expect(await screen.findByText('Laura Pérez')).toBeTruthy();
  expect(screen.getByRole('link',{name:'Usuarios'})).toBeTruthy();
});
it('CP-30: guarda un espacio y vuelve a consultar la tabla',async()=>{
  pedir.mockResolvedValueOnce([]).mockResolvedValueOnce({id:5}).mockResolvedValueOnce([{id:5,nombre:'Hall',piso:'1'}]);
  render(<Modulo alias="espacios" token="sesion"/>);await screen.findByText('Sin registros.');
  fireEvent.change(screen.getByLabelText('Nombre'),{target:{value:'Hall'}});
  fireEvent.change(screen.getByLabelText('Piso'),{target:{value:'1'}});
  fireEvent.click(screen.getByRole('button',{name:'Registrar'}));
  expect(await screen.findByText('Hall')).toBeTruthy();
  expect(pedir).toHaveBeenCalledWith('/espacios',{token:'sesion',method:'POST',body:{nombre:'Hall',piso:'1'}});
});
it('CP-31: muestra el conflicto de programación sin adelantar el plan',async()=>{
  pedir.mockResolvedValueOnce([{id:2,proximaFecha:'2027-03-01'}]).mockRejectedValueOnce(new Error('Horario reservado'));
  render(<Modulo alias="rutinas" token="sesion"/>);
  fireEvent.click(await screen.findByRole('button',{name:'Programar próxima OT'}));
  expect((await screen.findByRole('alert')).textContent).toBe('Horario reservado');
  expect(screen.getByText('2027-03-01')).toBeTruthy();
});
it('CP-32: el técnico solo ve acciones sobre sus órdenes',async()=>{
  window.history.replaceState({},'','/trabajos');pedir.mockResolvedValue([{id:3,descripcion:'Cambiar motor',estado:'ASIGNADA'}]);
  render(<Portal usuario={{rol:'Técnico',token:'sesion'}} sidebarAbierta/>);
  await screen.findByText('Cambiar motor');
  expect(screen.queryByRole('button',{name:'Eliminar'})).toBeNull();
  expect(screen.queryByRole('button',{name:'Registrar'})).toBeNull();
  expect(screen.getByRole('button',{name:'Editar'})).toBeTruthy();
});
