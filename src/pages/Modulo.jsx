import {comprobarAgenda, comprobarMovimiento} from '../services/validacionesOperacion.mjs';
import { useEffect, useState } from 'react';
import { catalogo, validar } from '../services/catalogo.mjs';
import { pedir } from '../services/gateway';

const etiquetas = {activoId:'ID del activo', tecnicoId:'ID del técnico',incidenciaId:'Folio de incidencia',repuestoId:'ID del repuesto',ordenId:'ID de la orden',movimientoOrigenId:'ID del consumo original',frecuenciaDias:'Frecuencia (días)',proximaFecha:'Próxima fecha',observacion:'Observaciones',password:'Contraseña',email:'Correo',fecha:'Fecha',leido:'Leído'};
const etiqueta = campo => etiquetas[campo] || campo[0].toUpperCase()+campo.slice(1);
export default function Modulo({ alias, token, tecnico=false }) {
  const {titulo, campos, modo}=catalogo[alias];
  const [filas,setFilas]=useState([]);
  const [edicion,editar]=useState(null);
  const [error,setError]=useState('');
  const [mensaje,avisar]=useState('');
  const [ocupado,bloquear]=useState(false);
  const [cargando,cargar]=useState(true);
  const [revision,refrescar]=useState(0);
  const [filtros,filtrar]=useState('');
  useEffect(()=>{
    const ctrl=new AbortController();
    pedir('/'+alias+filtros,{token,signal:ctrl.signal}).then(setFilas)
      .catch(e=>{if(!ctrl.signal.aborted)setError(e.message);})
      .finally(()=>{if(!ctrl.signal.aborted)cargar(false);});
    return ()=>ctrl.abort();
  },[alias,token,revision,filtros]);
  async function ejecutar(ruta,method,body) {
    bloquear(true);setError('');avisar('');
    try{
      await pedir('/'+alias+ruta,{token,method,body});
      editar(null);avisar('Cambios guardados.');refrescar(v=>v+1);
      return true;
    }catch(e){setError(e.message);return false;}
    finally{bloquear(false);}
  }
  async function guardar(e){
    e.preventDefault();
    const form=e.currentTarget;
    try {
      const editables={...campos};
      if(edicion?.planId)delete editables.incidenciaId;
      const datos=validar(editables,Object.fromEntries(new FormData(form)),!!edicion);
      if(alias==='calendario') comprobarAgenda(datos,filas.filter(f=>f.id!==edicion?.id));
      if(alias==='bodega') comprobarMovimiento(datos,filas);
      if(await ejecutar(edicion?'/'+edicion.id:'',edicion?'PUT':'POST',datos)) form.reset();
    }catch(e){setError(e.message);}
  }
  const columnas=[...new Set(filas.flatMap(Object.keys))].filter(k=>!['password','eventoId'].includes(k));
  return <section className="container-fluid py-4"><h1 className="h3">{titulo}</h1>
    {alias==='indicadores' && <form className="d-flex gap-2 align-items-end my-3" onSubmit={e=>{e.preventDefault();filtrar('?'+new URLSearchParams(new FormData(e.currentTarget)));}}>
      <label>Desde<input className="form-control" type="date" name="desde"/></label>
      <label>Hasta<input className="form-control" type="date" name="hasta"/></label><button className="btn btn-primary">Consultar</button></form>}
    {error && <p role="alert" className="alert alert-danger">{error}</p>}
    {mensaje && <p role="status" className="alert alert-success">{mensaje}</p>}
    {(!modo || modo==='append') && (!tecnico || edicion) && <form key={edicion?.id??'alta'} onSubmit={guardar} className="card p-3 my-3">
      <h2 className="h5">{edicion?'Editar registro #'+edicion.id:'Nuevo registro'}</h2><div className="row g-3">
      {Object.entries(campos).filter(([k])=>!(edicion?.planId && k==='incidenciaId')).map(([k,t])=><label className="col-md-4" key={k}>{etiqueta(k)}
        {Array.isArray(t)?<select className="form-select" name={k} defaultValue={edicion?.[k]??t[0]}>{t.map(v=><option key={v}>{v}</option>)}</select>:
          <input className="form-control" name={k} defaultValue={edicion?.[k]??''} readOnly={tecnico && k!=='observacion'}
            type={['optionalId','nonnegative'].includes(t)?'number':t==='optional'?'text':t}
            min={t==='nonnegative'?0:1} required={!['optional','optionalId'].includes(t) && !(edicion&&t==='password')} />}
      </label>)}</div><div className="mt-3">
      <button className="btn btn-primary" disabled={ocupado}>{edicion?'Guardar cambios':'Registrar'}</button>
      {edicion&&<button type="button" className="btn btn-link" onClick={()=>editar(null)}>Cancelar edición</button>}</div></form>}
    {cargando?<p role="status">Cargando…</p>:!filas.length?<p>Sin registros.</p>:<div className="table-responsive"><table className="table table-striped align-middle"><thead><tr>
      {columnas.map(k=><th key={k}>{etiqueta(k)}</th>)}{(!modo||modo==='bandeja')&&<th>Acciones</th>}</tr></thead>
      <tbody>{filas.map((r,i)=><tr key={r.id??i}>{columnas.map(k=><td key={k}>{typeof r[k]==='boolean'?(r[k]?'Sí':'No'):String(r[k]??'')}</td>)}
        {!modo&&<td>{alias==='rutinas' && <button className="btn btn-outline-primary" disabled={ocupado} onClick={()=>ejecutar('/'+r.id+'/programar','POST',{fecha:r.proximaFecha})}>Programar próxima OT</button>}<button className="btn btn-link" disabled={ocupado} onClick={()=>editar(r)}>Editar</button>
        {!tecnico&&<button className="btn btn-link text-danger" disabled={ocupado} onClick={()=>window.confirm('¿Eliminar el registro #'+r.id+'?')&&ejecutar('/'+r.id,'DELETE')}>Eliminar</button>}</td>}
        {modo==='bandeja'&&<td>{!r.leido && <button className="btn btn-link" onClick={()=>ejecutar('/'+r.id,'PUT',{leido:true})}>Marcar leído</button>}</td>}</tr>)}</tbody></table></div>}
  </section>;
}
