import {documentacion} from './server/documentacion.mjs';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';
import { cwd } from 'node:process';
import { sessionProxy } from './server/sessionProxy.mjs';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, cwd(), '');
  const instalar = server => {
    server.middlewares.use(documentacion());
    server.middlewares.use(sessionProxy(env.TORRE_GATEWAY_URL || env.VITE_API_URL || 'http://127.0.0.1:8080/api/v2',
      env.TORRE_COOKIE_SECURE === 'true'));
  };
  return { server:{host:'127.0.0.1',port:5173,strictPort:true,proxy:{'/api/v2':'http://127.0.0.1:8080'}}, plugins: [react(), { name: 'torre-sesion', configureServer: instalar, configurePreviewServer: instalar }] };
});
