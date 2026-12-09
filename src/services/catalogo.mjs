// Contrato de formularios del frontend (títulos, campos y validación en el navegador).
export const catalogo = {
  directorio: { titulo: 'Usuarios', campos: { nombre:'text', email:'email', oficina:'text', rol:['ARRENDATARIO','JEFE_MANTENIMIENTO','TECNICO','ADMIN'], password:'password' } },
  espacios: { titulo:'Ubicaciones', campos:{ nombre:'text', piso:'text' } },
  cuadrilla: { titulo:'Técnicos', campos:{ nombre:'text', email:'email', especialidad:'text', capacidad:'number' } },
  trabajos: { titulo:'Órdenes de trabajo', campos:{ incidenciaId:'number', tecnicoId:'number', descripcion:'text', estado:['ASIGNADA','EN_PROCESO','CERRADA'], observacion:'optional' } },
  rutinas: { titulo:'Planes preventivos', campos:{ activoId:'number', tecnicoId:'number', actividad:'text', frecuenciaDias:'number', proximaFecha:'date' } },
  calendario: { titulo:'Agenda técnica', campos:{ activoId:'number', tecnicoId:'number', inicio:'datetime-local', fin:'datetime-local' } },
  insumos: { titulo:'Repuestos', campos:{ nombre:'text', unidad:'text', minimo:'nonnegative' } },
  bodega: { titulo:'Movimientos de bodega', modo:'append', campos:{ repuestoId:'number', tipo:['ENTRADA','CONSUMO','DEVOLUCION'], cantidad:'number', ordenId:'optionalId', movimientoOrigenId:'optionalId' } },
  revisiones: { titulo:'Inspecciones', campos:{ activoId:'number', fecha:'date', hallazgo:'text', resultado:['CONFORME','REQUIERE_ATENCION'] } },
  avisos: { titulo:'Notificaciones', modo:'bandeja', campos:{ mensaje:'text' } },
  bitacora: { titulo:'Auditoría', modo:'lectura', campos:{} },
  indicadores: { titulo:'Indicadores de mantenimiento', modo:'lectura', campos:{} },
};
export function validar(campos, entrada, edicion = false) {
  const datos = {};
  for (const [campo, tipo] of Object.entries(campos)) {
    const valor = String(entrada[campo] ?? '').trim();
    if (!valor && (['optional','optionalId'].includes(tipo) || (edicion && tipo === 'password'))) continue;
    if (!valor || valor.length > 500) throw new Error('Revisa el campo ' + campo);
    if (Array.isArray(tipo) && !tipo.includes(valor)) throw new Error('Opción inválida en ' + campo);
    if (['number','nonnegative','optionalId'].includes(tipo)) {
      const numero = Number(valor);
      if (!Number.isSafeInteger(numero) || numero < (tipo === 'nonnegative' ? 0 : 1)) throw new Error('Cantidad o identificador inválido en ' + campo);
      datos[campo] = numero;
    } else {
      if (tipo === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor)) throw new Error('Correo inválido');
      if (tipo === 'password' && valor.length < 6) throw new Error('La contraseña requiere seis caracteres');
      if (['date','datetime-local'].includes(tipo) && !Number.isFinite(Date.parse(valor))) throw new Error('Fecha inválida en ' + campo);
      datos[campo] = valor;
    }
  }
  return datos;
}
