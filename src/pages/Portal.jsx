import { BrowserRouter, NavLink, Navigate, Route, Routes } from 'react-router-dom';
import { catalogo } from '../services/catalogo.mjs';
import Modulo from './Modulo';
import ActivosGateway from './ActivosGateway';
import DashArrendatario from './DashArrendatario';
import Folios from './Folios';

export default function Portal({usuario,sidebarAbierta}){
  const arr=usuario.rol==='Arrendatario',tec=usuario.rol==='Técnico',admin=usuario.rol==='Administrador',jefe=usuario.rol==='Jefe de Mantenimiento';
  const modulos=admin?Object.keys(catalogo).filter(k=>k!=='indicadores'):jefe?Object.keys(catalogo).filter(k=>k!=='directorio'):tec?['trabajos','avisos']:['avisos'];
  const menu=Object.fromEntries(modulos.map(k=>[k,catalogo[k].titulo]));
  const inicio=arr?'solicitar':jefe?'folios':admin?'directorio':'trabajos';
  if(arr)menu.solicitar='Reportar falla';
  if(jefe||arr)menu.folios='Solicitudes';
  if(jefe)menu.inventario='Activos';
  return <BrowserRouter>
    {sidebarAbierta&&<nav aria-label="Módulos" className="bg-white border-bottom p-2 d-flex flex-wrap gap-2">{Object.entries(menu).map(([k,v])=>
      <NavLink end key={k} to={'/'+k} className={({isActive})=>'btn btn-sm '+(isActive?'btn-primary':'btn-outline-secondary')}>{v}</NavLink>)}</nav>}
    <Routes>
      {modulos.map(k=><Route key={k} path={'/'+k} element={<Modulo key={k} alias={k} token={usuario.token} tecnico={tec}/>}/>)}
      {arr&&<Route path="/solicitar" element={<DashArrendatario usuario={usuario} sidebarAbierta={sidebarAbierta}/>}/>}
      {(arr||jefe)&&<Route path="/folios" element={<Folios token={usuario.token} jefe={jefe}/>}/>}
      {jefe&&<Route path="/inventario" element={<div className="container py-4"><ActivosGateway token={usuario.token}/></div>}/>}
      <Route path="*" element={<Navigate replace to={'/'+inicio}/>}/>
    </Routes>
  </BrowserRouter>;
}
