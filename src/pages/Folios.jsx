import { useEffect,useState } from 'react';
import { pedir } from '../services/gateway';
export default function Folios({token,jefe}){
  const [filas,listar]=useState([]),[error,fallo]=useState(''),[seleccion,editar]=useState(null),[revision,recargar]=useState(0),[ocupado,bloquear]=useState(false);
  const [busqueda, setBusqueda] = useState('');
  const termino = busqueda.trim().toLocaleLowerCase('es');
  const visibles = filas.filter(folio => [folio.id, folio.recursoNombre, folio.estado]
    .some(valor => String(valor ?? '').toLocaleLowerCase('es').includes(termino)));
  useEffect(()=>{
    const ctrl=new AbortController();
    pedir('/incidencias',{token,signal:ctrl.signal}).then(listar).catch(e=>{if(!ctrl.signal.aborted)fallo(e.message);});
    return ()=>ctrl.abort();
  },[token,revision]);
  async function cambiar(id,method,body){
    bloquear(true);fallo('');
    try{await pedir('/incidencias/'+id,{token,method,body});editar(null);recargar(v=>v+1);}
    catch(e){fallo(e.message);}finally{bloquear(false);}
  }
  function guardarCambios(evento, folio) {
    evento.preventDefault();
    const campos = new FormData(evento.currentTarget);
    const descripcion = campos.get('descripcion').trim();
    if (!descripcion) {
      fallo('Ingresa una descripción de la falla.');
      return;
    }
    cambiar(folio.id, 'PUT', {
      descripcion, prioridad: campos.get('prioridad'), recursoId: folio.recursoId,
      afectaOperatividad: folio.afectaOperatividad
    });
  }
  return <section className="container py-4"><h1 className="h3">{jefe?'Incidencias del edificio':'Seguimiento de mis folios'}</h1>
    {error&&<p role="alert" className="alert alert-danger">{error}</p>}
    <label className="d-block">Buscar por folio, activo o estado
      <input type="search" className="form-control" value={busqueda} onChange={e=>setBusqueda(e.target.value)}/>
    </label>
    {termino && visibles.length === 0 && <p role="status">Sin coincidencias.</p>}
    {visibles.map(f=><article key={f.id} className="card p-3 my-2"><h2 className="h5">Folio {f.id} · {f.recursoNombre}</h2>
      <p>{f.descripcion}</p><p>{f.estado} · Prioridad {f.prioridad} · Activo #{f.recursoId}</p>
      {f.tecnicoAsignado&&<p>Técnico asignado: {f.tecnicoAsignado}</p>}
      {f.estado==='PENDIENTE'&&<div><button className="btn btn-outline-primary me-2" onClick={()=>editar(f)}>Editar</button>
      <button disabled={ocupado} className="btn btn-outline-danger" onClick={()=>window.confirm('¿Anular el folio '+f.id+'?')&&cambiar(f.id,'DELETE')}>Anular</button></div>}
      {seleccion?.id===f.id&&<form onSubmit={e=>guardarCambios(e,f)}>
        <label className="d-block">Descripción<textarea name="descripcion" className="form-control" required maxLength={500} defaultValue={f.descripcion}/></label>
        <label>Prioridad<select name="prioridad" className="form-select" defaultValue={f.prioridad}>{['BAJA','MEDIA','ALTA','CRITICA'].map(p=><option key={p}>{p}</option>)}</select></label>
        <button disabled={ocupado} className="btn btn-primary">Guardar cambios</button></form>}</article>)}</section>;
}
