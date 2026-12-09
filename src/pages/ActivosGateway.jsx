import { useEffect, useState } from 'react';
import { pedir } from '../services/gateway';

export default function ActivosGateway({ token }) {
  const [activos, setActivos] = useState([]);
  const [edicion, editar] = useState(null);
  const [error, setError] = useState('');
  const [ocupado, bloquear] = useState(false);
  const [listo, setListo] = useState(false);
  useEffect(() => {
    const ctrl = new AbortController();
    pedir('/inventario', { token, signal: ctrl.signal }).then(datos => {
      if (!ctrl.signal.aborted) { setActivos(datos); setListo(true); }
    }).catch(e => { if (!ctrl.signal.aborted) setError(e.message); });
    return () => ctrl.abort();
  }, [token]);

  async function guardar(e) {
    e.preventDefault();
    if (ocupado) return;
    const form = e.currentTarget;
    const datos = new FormData(form);
    const body = { ...Object.fromEntries(datos), operativo: datos.has('operativo') };
    for (const campo of ['nombre','tipo','ubicacion']) {
      body[campo]=body[campo].trim();
      if (!body[campo]) { setError('Completa nombre, tipo y ubicación.'); return; }
    }
    bloquear(true); setError('');
    try {
      const activo = await pedir(edicion ? '/inventario/' + edicion.id : '/inventario',
        { token, method: edicion ? 'PUT' : 'POST', body });
      setActivos(lista => edicion ? lista.map(r => r.id === activo.id ? activo : r) : [...lista, activo]);
      form.reset(); editar(null);
    } catch (e) { setError(e.message); }
    finally { bloquear(false); }
  }

  async function eliminar(activo) {
    if (ocupado || !window.confirm('¿Eliminar ' + activo.nombre + '?')) return;
    bloquear(true); setError('');
    try {
      await pedir('/inventario/' + activo.id, { token, method: 'DELETE' });
      setActivos(lista => lista.filter(r => r.id !== activo.id));
      if (edicion?.id === activo.id) editar(null);
    } catch (e) { setError(e.message); }
    finally { bloquear(false); }
  }

  return <details open className="card p-3 mb-4">
    <summary className="fw-bold">Administrar activos del edificio</summary>
    {error && <p role="alert" className="alert alert-danger">{error}</p>}
    <form key={edicion?.id ?? 'alta'} onSubmit={guardar} className="my-3 d-grid gap-2">
      {[['nombre','Nombre'],['tipo','Tipo'],['ubicacion','Ubicación']].map(([campo,label]) =>
        <label key={campo}>{label}<input className="form-control" name={campo} defaultValue={edicion?.[campo] || ''} required /></label>)}
      <label><input type="checkbox" name="operativo" defaultChecked={edicion?.operativo ?? true} /> Operativo</label>
      <button className="btn btn-celeste" disabled={!listo || ocupado}>{edicion ? 'Guardar cambios' : 'Agregar activo'}</button>
      {edicion && <button type="button" disabled={ocupado} onClick={() => editar(null)}>Cancelar edición</button>}
    </form>
    {activos.map(r => <div key={r.id} className="border-top py-2">
      #{r.id} · {r.nombre} · {r.ubicacion} · {r.operativo ? 'Operativo' : 'Fuera de servicio'}
      <button className="btn btn-sm btn-link" disabled={ocupado} onClick={() => editar(r)}>Editar</button>
      <button className="btn btn-sm btn-link text-danger" disabled={ocupado} onClick={() => eliminar(r)}>Eliminar</button>
    </div>)}
  </details>;
}
