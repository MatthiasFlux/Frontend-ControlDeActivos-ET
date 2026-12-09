import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,render,screen,fireEvent,waitFor} from '@testing-library/react';
import ActivosGateway from '../../src/pages/ActivosGateway';
import {pedir} from '../../src/services/gateway';
vi.mock('../../src/services/gateway',()=>({pedir:vi.fn()}));
afterEach(()=>{cleanup();vi.resetAllMocks();vi.restoreAllMocks();});
const activo={id:7,nombre:'Ventilador',tipo:'Clima',ubicacion:'Piso 2',operativo:true};
async function abrir(){
  pedir.mockResolvedValueOnce([activo]);
  render(<ActivosGateway token="sesion"/>);
  await screen.findByText(/Ventilador · Piso 2/);
}
it('CP-16: carga el catálogo mediante la máscara inventario',async()=>{
  await abrir();
  expect(pedir).toHaveBeenCalledWith('/inventario',expect.objectContaining({token:'sesion'}));
});
it('CP-17: crea un activo desde el formulario y muestra el alta',async()=>{
  await abrir();
  for(const [label,valor] of [['Nombre','Bomba'],['Tipo','Agua'],['Ubicación','Piso 1']])fireEvent.change(screen.getByLabelText(label),{target:{value:valor}});
  pedir.mockResolvedValueOnce({...activo,id:8,nombre:'Bomba'});
  fireEvent.click(screen.getByText('Agregar activo'));
  await screen.findByText(/Bomba ·/);
  expect(pedir).toHaveBeenLastCalledWith('/inventario',expect.objectContaining({method:'POST',body:{nombre:'Bomba',tipo:'Agua',ubicacion:'Piso 1',operativo:true}}));
});
it('CP-18: precarga el activo y guarda la edición con PUT',async()=>{
  await abrir();fireEvent.click(screen.getByText('Editar'));
  expect(screen.getByLabelText('Nombre').value).toBe('Ventilador');
  fireEvent.change(screen.getByLabelText('Ubicación'),{target:{value:'Piso 3'}});
  pedir.mockResolvedValueOnce({...activo,ubicacion:'Piso 3'});
  fireEvent.click(screen.getByText('Guardar cambios'));
  await screen.findByText(/Ventilador · Piso 3/);
  expect(pedir).toHaveBeenLastCalledWith('/inventario/7',expect.objectContaining({method:'PUT'}));
});
it('CP-19: cancela o confirma la baja y procesa DELETE sin cuerpo',async()=>{
  await abrir();const confirmar=vi.spyOn(window,'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
  fireEvent.click(screen.getByText('Eliminar'));expect(pedir).toHaveBeenCalledTimes(1);
  pedir.mockResolvedValueOnce(null);fireEvent.click(screen.getByText('Eliminar'));
  await waitFor(()=>expect(screen.queryByText(/Ventilador ·/)).toBeNull());
  expect(confirmar).toHaveBeenCalledTimes(2);
  expect(pedir).toHaveBeenLastCalledWith('/inventario/7',expect.objectContaining({method:'DELETE'}));
});
it('CP-20: informa el error de carga y deshabilita el alta',async()=>{
  pedir.mockRejectedValueOnce(new Error('Sin conexión'));render(<ActivosGateway token="sesion"/>);
  expect((await screen.findByRole('alert')).textContent).toContain('Sin conexión');
  expect(screen.getByText('Agregar activo').disabled).toBe(true);
});
