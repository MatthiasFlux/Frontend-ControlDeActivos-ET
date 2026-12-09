import { readFileSync } from 'node:fs';
const servicios=JSON.parse(readFileSync(new URL('./servicios.json',import.meta.url)));
const interfaces=servicios.map(s=>({name:s.mascara,url:'/documentacion/'+s.mascara+'.json'}));
export function documentacion(){
  return async(req,res,next)=>{
    const ruta=req.url.split('?')[0];
    if(!ruta.startsWith('/documentacion'))return next();
    if(req.method!=='GET'){res.writeHead(405);res.end();return;}
    if(ruta==='/documentacion'||ruta==='/documentacion/'){
      res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});
      res.end('<!doctype html><html lang="es"><meta charset="utf-8"><title>APIs de Torre Central</title><link rel="stylesheet" href="/documentacion/swagger-ui.css"><div id="swagger"></div><script src="/documentacion/swagger-ui-bundle.js"></script><script src="/documentacion/swagger-ui-standalone-preset.js"></script><script>SwaggerUIBundle({dom_id:"#swagger",urls:'+JSON.stringify(interfaces)+',presets:[SwaggerUIBundle.presets.apis,SwaggerUIStandalonePreset],layout:"StandaloneLayout",validatorUrl:null})</script></html>');
      return;
    }
    try{
      const nombre=ruta.split('/').pop();
      if(['swagger-ui.css','swagger-ui-bundle.js','swagger-ui-standalone-preset.js'].includes(nombre)){
        const r=await fetch('http://127.0.0.1:8081/swagger-ui/'+nombre);
        res.writeHead(r.status,{'Content-Type':r.headers.get('content-type')});res.end(Buffer.from(await r.arrayBuffer()));return;
      }
      const servicio=servicios.find(s=>s.mascara+'.json'===nombre);
      if(!servicio){res.writeHead(404);res.end();return;}
      const doc=await (await fetch('http://127.0.0.1:'+servicio.puerto+'/v3/api-docs')).json();
      const paths={};
      for(const [path,op] of Object.entries(doc.paths)){
        if(path==='/api/v1/usuarios/me' && servicio.mascara==='acceso'){paths['/acceso/me']=op;continue;}
        const base='/api/v1/'+servicio.interno;
        if(path!==base && !path.startsWith(base+'/'))continue;
        if(path.endsWith('/orden')||path.endsWith('/estado'))continue;
        paths['/'+servicio.mascara+path.slice(base.length)]=op;
      }
      res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify({...doc,servers:[{url:'/api/v2'}],paths}));
    }catch{res.writeHead(503);res.end('Servicio de documentación no disponible');}
  };
}
