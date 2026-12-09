import {it,expect} from 'vitest';
import {comprobarAgenda,comprobarMovimiento} from '../../src/services/validacionesOperacion.mjs';
import {validar,catalogo} from '../../src/services/catalogo.mjs';
const reserva={tecnicoId:1,activoId:2,inicio:'2026-12-07T10:00',fin:'2026-12-07T11:00'};
it('CP-21: rechaza horarios solapados para un técnico',()=>expect(()=>comprobarAgenda({...reserva,activoId:8},[reserva])).toThrow(/reservado/));
it('CP-22: permite reservas consecutivas sin solapamiento',()=>expect(()=>comprobarAgenda({...reserva,inicio:reserva.fin,fin:'2026-12-07T12:00'},[reserva])).not.toThrow());
const stock=[{id:1,tipo:'ENTRADA',cantidad:10,repuestoId:1},{id:2,tipo:'CONSUMO',ordenId:4,cantidad:6,repuestoId:1}];
it('CP-23: impide consumir más unidades que el saldo de bodega',()=>expect(()=>comprobarMovimiento({tipo:'CONSUMO',ordenId:4,repuestoId:1,cantidad:5},stock)).toThrow(/saldo/));
it('CP-24: devuelve existencias al consumo y a la orden originales',()=>expect(comprobarMovimiento({tipo:'DEVOLUCION',cantidad:2,repuestoId:1,ordenId:4,movimientoOrigenId:2},stock)).toBe(6));
it('CP-25: rechaza una devolución acumulada superior al consumo',()=>{
 const devolucion={tipo:'DEVOLUCION',cantidad:4,repuestoId:1,ordenId:4,movimientoOrigenId:2};
 expect(()=>comprobarMovimiento(devolucion,[...stock,devolucion])).toThrow(/excede/);
});
it('CP-26: valida y normaliza el formulario de repuestos',()=>expect(validar(catalogo.insumos.campos,{nombre:' Motor ',unidad:'u',minimo:'0'})).toEqual({nombre:'Motor',unidad:'u',minimo:0}));
it('CP-27: impide guardar una ubicación vacía',()=>expect(()=>validar(catalogo.espacios.campos,{nombre:'  ',piso:'1'})).toThrow(/nombre/));
