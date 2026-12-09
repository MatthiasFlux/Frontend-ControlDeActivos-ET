import Portal from './pages/Portal';
import { gateway, recuperarSesion, salir } from './services/gateway';
import { useEffect, useState } from 'react';
import Header from './components/Header';
import Footer from './components/Footer';
import LoginRegistro from './pages/LoginRegistro';
import DashArrendatario from './pages/DashArrendatario';
import DashAdministrador from './pages/DashAdministrador';

export default function App() {
  const [usuario, setUsuario] = useState(null);
  const [sidebarAbierta, setSidebarAbierta] = useState(true);

  const [comprobando, setComprobando] = useState(Boolean(gateway));
  const [aviso, setAviso] = useState('');

  useEffect(() => {
    if (!gateway) return;
    let activa = true;
    recuperarSesion().then(perfil => { if (activa) setUsuario(perfil); })
      .catch(error => { if (activa && error.status !== 401) setAviso(error.message); })
      .finally(() => { if (activa) setComprobando(false); });
    function vencer() {
      setUsuario(null);
      setAviso('Tu sesión terminó. Vuelve a ingresar.');
    }
    window.addEventListener('torre:sesion-vencida', vencer);
    return () => { activa = false; window.removeEventListener('torre:sesion-vencida', vencer); };
  }, []);

  async function cerrarSesion() {
    try {
      if (gateway) await salir();
      setUsuario(null);
      setAviso('');
    } catch (error) { setAviso(error.message); }
  }

  return (
    <div className="d-flex flex-column min-vh-100 bg-light">
      <Header
        usuario={usuario}
        onLogout={cerrarSesion}
        onToggleSidebar={() => setSidebarAbierta(!sidebarAbierta)}
      />

      <main className="flex-grow-1 d-flex flex-column">
        {aviso && <div role="alert" className="alert alert-warning">{aviso}</div>}
        {comprobando ? <p role="status" className="p-3">Comprobando sesión…</p> : !usuario ? (
          <LoginRegistro onLogin={(u) => { setAviso(''); setUsuario(u); }} />
        ) : gateway ? <Portal usuario={usuario} sidebarAbierta={sidebarAbierta}/> : usuario.rol === 'Arrendatario' ? (
          <DashArrendatario usuario={usuario} sidebarAbierta={sidebarAbierta} />
        ) : usuario.rol === 'Jefe de Mantenimiento' || usuario.rol === 'Jefe Mantenimiento' || usuario.rol === 'Administrador' ? (
          <DashAdministrador usuario={usuario} sidebarAbierta={sidebarAbierta} />
        ) : (
          <div className="container py-5 text-center">
            <h3>Bienvenido, {usuario.nombre}</h3>
            <p className="text-muted">El panel para el rol "{usuario.rol}" está en desarrollo.</p>
            <button className="btn btn-secondary mt-3" onClick={() => setUsuario(null)}>
              Cerrar Sesión
            </button>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}