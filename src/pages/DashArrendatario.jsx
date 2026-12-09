import { pedir, filaSolicitud } from '../services/gateway';
import { useEffect, useState } from 'react';
import { Container, Card, Form, Table, Badge, Alert } from 'react-bootstrap';
import Sidebar from '../components/Sidebar';
import { solicitudesService } from '../services/solicitudesService';

export default function DashArrendatario({ usuario, sidebarAbierta }) {
  const [pestaña, setPestaña] = useState(usuario?.token?'crear':'solicitudes'); // 'crear' o 'solicitudes'
  const [activo, setActivo] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [mensaje, setMensaje] = useState('');

  const [solicitudes, setSolicitudes] = useState(() => usuario?.token ? [] : solicitudesService.obtenerSolicitudes());

  const token = usuario?.token;
  const [cargando, setCargando] = useState(Boolean(token));
  const [recursos, setRecursos] = useState([]);
  const [error, setError] = useState('');
  const [ocupado, setOcupado] = useState(false);
  useEffect(() => {
    if (!token) return;
    const ctrl = new AbortController();
    const opciones = { token, signal: ctrl.signal };
    Promise.all([pedir('/inventario', opciones), pedir('/incidencias', opciones)])
      .then(([catalogo, propias]) => {
        if (ctrl.signal.aborted) return;
        setRecursos(catalogo);
        setSolicitudes(propias.map(filaSolicitud));
      })
      .catch(e => { if (!ctrl.signal.aborted) setError(e.message); })
      .finally(() => { if (!ctrl.signal.aborted) setCargando(false); });
    return () => ctrl.abort();
  }, [token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    let nuevaSolicitud;
    if (token) {
      if (ocupado) return;
      if(!descripcion.trim()||!activo){setError('Selecciona un activo y describe la falla.');return;}
      setOcupado(true);
      setError('');
      try {
        nuevaSolicitud = filaSolicitud(await pedir('/incidencias', { token, method: 'POST', body: {
          recursoId: Number(activo), descripcion, prioridad: e.currentTarget.elements.prioridad.value,
          afectaOperatividad: e.currentTarget.elements.afecta.checked,
        } }));
        setSolicitudes(lista => [nuevaSolicitud, ...lista]);
      } catch (e) { setError(e.message); return; }
      finally { setOcupado(false); }
    } else {
      nuevaSolicitud = solicitudesService.crearSolicitud(usuario?.nombre, activo, descripcion);
      setSolicitudes(solicitudesService.obtenerSolicitudes());
    }
    setMensaje(`Solicitud ingresada correctamente con el folio ${nuevaSolicitud.id}.`);
    setActivo('');
    setDescripcion('');
    
    setTimeout(() => {
      setPestaña('solicitudes');
      setMensaje('');
    }, 2000);
  };

  return (
    <div className="d-flex flex-fill overflow-hidden dashboard-layout">
      {/* Componente Sidebar Reutilizable */}
      <Sidebar 
        usuario={usuario} 
        sidebarAbierta={sidebarAbierta} 
        pestaña={pestaña} 
        setPestaña={setPestaña} 
      />

      {/* Área Principal de Contenido */}
      <section className="main-content bg-light p-4">
        <Container fluid>
          {error && <Alert variant="danger">{error}</Alert>}
          {pestaña === 'crear' ? (
            /* Vista 1: Reportar Falla o Avería */
            <div>
              <h2 className="fw-normal mb-1">Reportar Falla o Avería</h2>
              <p className="text-muted small mb-4">
                Ingrese los detalles del problema detectado en su oficina o espacio.
              </p>

              {mensaje && (
                <Alert variant="success" onClose={() => setMensaje('')} dismissible>
                  {mensaje}
                </Alert>
              )}

              <Card className="p-4 border-0 shadow-sm rounded-3 bg-white">
                <Form onSubmit={handleSubmit}>
                  {token && !cargando && !error && !recursos.length && <p>No hay activos disponibles para reportar.</p>}
                  <Form.Group className="mb-3">
                    <Form.Label className="fw-bold">
                      Activo o Ubicación Afectada
                    </Form.Label>
                    <Form.Select
                      value={activo}
                      onChange={(e) => setActivo(e.target.value)}
                      required
                      className="py-2"
                    >
                      <option value="">Seleccione una opción</option>
                      {token ? recursos.map(r => <option key={r.id} value={r.id}>{r.nombre}</option>) : <>
                      <option value="Ascensor 1 (Piso 1)">Ascensor 1 (Piso 1)</option>
                      <option value="Ascensor 2 (Piso 1)">Ascensor 2 (Piso 1)</option>
                      <option value="Climatización Piso 8">Climatización Piso 8</option>
                      <option value="Luminaria Pasillo Central">Luminaria Pasillo Central</option>
                      <option value="Bomba de Agua Subterráneo">Bomba de Agua Subterráneo</option>
                    </>}
                    </Form.Select>
                  </Form.Group>

                  <Form.Group className="mb-4">
                    <Form.Label className="fw-bold">
                      Descripción del Problema
                    </Form.Label>
                    <Form.Control
                      as="textarea" maxLength={500}
                      rows={4}
                      placeholder="Describa brevemente la falla..."
                      value={descripcion}
                      onChange={(e) => setDescripcion(e.target.value)}
                      required
                    />
                  </Form.Group>

                  {token && <Form.Group className="mb-3">
                    <Form.Label>Prioridad</Form.Label>
                    <Form.Select name="prioridad" defaultValue="ALTA">
                      {['BAJA','MEDIA','ALTA','CRITICA'].map(p => <option key={p}>{p}</option>)}
                    </Form.Select>
                    <Form.Check name="afecta" label="El activo quedó fuera de servicio" />
                  </Form.Group>}
                  <button disabled={ocupado || (token && !recursos.length)} type="submit" className="btn btn-celeste btn-lg-touch w-100 fs-5 fw-bold py-2">
                    Enviar Solicitud
                  </button>
                </Form>
              </Card>
            </div>
          ) : (
            /* Vista 2: Mis Solicitudes de Reparación */
            <div>
              <h2 className="fw-normal mb-1">Mis Solicitudes de Reparación</h2>
              <p className="text-muted small mb-4">
                Estado actualizado en tiempo real de sus reportes.
              </p>

              <Card className="p-4 border-0 shadow-sm rounded-3 bg-white">
                {token && cargando && <p role="status">Cargando solicitudes…</p>}
                {token && !cargando && !error && !solicitudes.length && <p>No hay solicitudes registradas.</p>}
                <Table responsive hover align="middle" className="mb-0">
                  <thead className="table-dark">
                    <tr>
                      <th>Folio</th>
                      <th>Activo</th>
                      <th>Fecha</th>
                      <th>Estado</th>
                      <th>Técnico Asignado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {solicitudes.map((sol) => (
                      <tr key={sol.id}>
                        <td><strong>{sol.id}</strong></td>
                        <td>{sol.activo}</td>
                        <td>{sol.fecha}</td>
                        <td>
                          <Badge
                            bg={
                              sol.estado === 'En ejecución'
                                ? 'warning'
                                : sol.estado === 'Finalizada'
                                ? 'success'
                                : 'info'
                            }
                            text={sol.estado === 'En ejecución' ? 'dark' : 'white'}
                            className="px-2 py-1"
                          >
                            {sol.estado}
                          </Badge>
                        </td>
                        <td>{sol.tecnico}</td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </Card>
            </div>
          )}
        </Container>
      </section>
    </div>
  );
}