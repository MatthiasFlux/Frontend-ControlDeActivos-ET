export function comprobarAgenda(datos, reservas) {
  if (datos.inicio >= datos.fin) throw new Error('El fin debe ser posterior al inicio');
  if (reservas.some(r => (r.tecnicoId === datos.tecnicoId || r.activoId === datos.activoId) && r.inicio < datos.fin && datos.inicio < r.fin))
    throw new Error('El técnico o el activo ya está reservado en ese horario');
}

export function comprobarMovimiento(datos, movimientos) {
  const anteriores = movimientos.filter(m => m.repuestoId === datos.repuestoId);
  const saldo = anteriores.reduce((n,m) => n + (m.tipo === 'CONSUMO' ? -m.cantidad : m.cantidad), 0);
  if (datos.tipo === 'CONSUMO' && (!datos.ordenId || datos.cantidad > saldo))
    throw new Error('El consumo requiere una orden y saldo suficiente');
  if (datos.tipo === 'DEVOLUCION') {
    const origen = anteriores.find(m => m.id === datos.movimientoOrigenId && m.tipo === 'CONSUMO' && m.ordenId === datos.ordenId);
    const devuelto = anteriores.filter(m => m.tipo === 'DEVOLUCION' && m.movimientoOrigenId === origen?.id).reduce((n,m) => n+m.cantidad,0);
    if (!origen || datos.cantidad + devuelto > origen.cantidad) throw new Error('La devolución excede el consumo de esa orden');
  }
  return saldo + (datos.tipo === 'CONSUMO' ? -datos.cantidad : datos.cantidad);
}
