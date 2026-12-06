import { useEffect, useState } from 'react';
import CoolAlert from 'coolalertjs/dist/coolalert.js';
import ExportarBotones from '../components/ExportarBotones.jsx';
import { apiFetch, puedeCrear, puedeModificar, puedeEliminar, normalizarTexto } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import Modal from '../components/Modal.jsx';
import useListado from '../hooks/useListado.js';
import Paginador, { FiltroEstado } from '../components/Paginador.jsx';

const RECURSO = 'matricula';

const esActivo = x => x.estado === 'Activo';
const llena = s => Number(s.inscritos ?? 0) >= Number(s.cupomax_sec);

function hoy() { return new Date().toISOString().slice(0, 10); }

const VACIO = {
    id_est: '', cod_cur: '', cod_sec: '', fecha_mat: hoy(),
    costo_mat: '', estado_mat: 'Pendiente', estado: 'Activo'
};

export default function Matricula() {
    const { sesion } = useAuth();
    const mostrarIngresar = puedeCrear(sesion, RECURSO);
    const mostrarModificar = puedeModificar(sesion, RECURSO);
    const mostrarEliminar = puedeEliminar(sesion, RECURSO);

    const lista = useListado('/matricula'); // paginación y búsqueda en el servidor
    const registros = lista.registros;
    const [estudiantes, setEstudiantes] = useState([]);
    const [cursos, setCursos] = useState([]);
    const [secciones, setSecciones] = useState([]);
    const [seleccionadoId, setSeleccionadoId] = useState(null);
    const [modo, setModo] = useState(null);
    const [form, setForm] = useState(VACIO);
    const [msg, setMsg] = useState(null);
    const [mostrarBuscador, setMostrarBuscador] = useState(false);
    const [busqueda, setBusqueda] = useState('');
    const filtro = lista.filtro;

    function nombreEstudiante(id) {
        const e = estudiantes.find(x => String(x.id_est) === String(id));
        return e ? `${e.pnom_est} ${e.pape_est}` : `#${id}`;
    }
    function nombreCurso(id) {
        const c = cursos.find(x => String(x.cod_cur) === String(id));
        return c ? c.nom_cur : `#${id}`;
    }

    async function cargarListasApoyo() {
        const [est, cur, sec] = await Promise.all([apiFetch('/estudiante'), apiFetch('/curso'), apiFetch('/seccion')]);
        setEstudiantes(est || []);
        setCursos(cur || []);
        setSecciones(sec || []);
        return { est: est || [], cur: cur || [], sec: sec || [] };
    }

    // Primera sección activa con cupo disponible del curso indicado
    function primeraSeccionLibre(listaSecciones, codCur) {
        const delCurso = listaSecciones.filter(s => String(s.cod_cur) === String(codCur) && esActivo(s));
        return (delCurso.find(s => !llena(s)) || delCurso[0])?.cod_sec || '';
    }

    function textoSeccion(s) {
        const lugar = [s.edificio_sec, s.aula_sec].filter(Boolean).join(' ');
        const libres = Math.max(Number(s.cupomax_sec) - Number(s.inscritos ?? 0), 0);
        return `${s.cod_sec}${lugar ? ` — ${lugar}` : ''} (${s.inscritos ?? 0}/${s.cupomax_sec}, ${libres ? `${libres} libre(s)` : 'llena'})`;
    }

    function cambiarCurso(codCur) {
        setForm(f => ({ ...f, cod_cur: codCur, cod_sec: primeraSeccionLibre(secciones, codCur) }));
    }

    async function consultar() {
        setMsg(null);
        setModo(null);
        try {
            await cargarListasApoyo(); // se recarga siempre para ver el cupo actualizado
            await lista.recargar();
            setMostrarBuscador(true);
        } catch (err) {
            setMsg({ texto: err.message, tipo: 'error' });
        }
    }

    function buscar() { lista.buscar(busqueda); }
    function limpiarBusqueda() { setBusqueda(''); lista.buscar(''); }

    const registrosFiltrados = registros; // ya vienen filtrados y paginados del servidor

    useEffect(() => { consultar(); }, []);

    async function abrirIngresar() {
        setMsg(null);
        if (!mostrarIngresar) return;
        try {
            const r = await cargarListasApoyo();
            const curso = r.cur.find(esActivo);
            setSeleccionadoId(null);
            setForm({
                ...VACIO,
                id_est: r.est.find(esActivo)?.id_est || '',
                cod_cur: curso?.cod_cur || '',
                cod_sec: curso ? primeraSeccionLibre(r.sec, curso.cod_cur) : '',
                fecha_mat: hoy()
            });
            setModo('insertar');
        } catch (err) {
            setMsg({ texto: err.message, tipo: 'error' });
        }
    }

    function abrirModificar() {
        setMsg(null);
        if (!mostrarModificar) return;
        if (!seleccionadoId) {
            setMsg({ texto: 'Selecciona una matrícula de la tabla antes de modificar.', tipo: 'error' });
            return;
        }
        const r = registros.find(x => String(x.id_mat) === String(seleccionadoId));
        if (!r) return;
        setForm({
            id_est: r.id_est, cod_cur: r.cod_cur, cod_sec: r.cod_sec || '',
            fecha_mat: r.fecha_mat ? String(r.fecha_mat).slice(0, 10) : hoy(),
            costo_mat: r.costo_mat ?? '', estado_mat: r.estado_mat || 'Pendiente',
            estado: r.estado || 'Activo'
        });
        setModo('modificar');
    }

    async function eliminar() {
        setMsg(null);
        if (!mostrarEliminar) return;
        if (!seleccionadoId) {
            setMsg({ texto: 'Selecciona una matrícula de la tabla antes de eliminar.', tipo: 'error' });
            return;
        }
        const confirmacion = await CoolAlert.show({
            title: '¿Dar de baja este registro?',
            text: `Esta acción dará de baja la matrícula #${seleccionadoId}.`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Sí, dar de baja',
            cancelButtonText: 'Cancelar'
        });
        if (!confirmacion.isConfirmed) return;
        try {
            await apiFetch(`/matricula/${seleccionadoId}`, { method: 'DELETE' });
            setMsg({ texto: 'Registro eliminado.', tipo: 'ok' });
            CoolAlert.show({ icon: 'success', title: '¡Eliminado!', text: 'La matrícula fue dada de baja correctamente.', confirmButtonText: 'Aceptar', showCancelButton: false });
            setSeleccionadoId(null);
            await consultar();
        } catch (err) {
            setMsg({ texto: err.message, tipo: 'error' });
            CoolAlert.show({ icon: 'error', title: 'Error', text: err.message, confirmButtonText: 'Aceptar', showCancelButton: false });
        }
    }

    async function guardar(e) {
        e.preventDefault();
        setMsg(null);
        try {
            if (modo === 'insertar' && mostrarIngresar) {
                await apiFetch('/matricula', { method: 'POST', body: JSON.stringify(form) });
                setMsg({ texto: 'Matrícula ingresada.', tipo: 'ok' });
                CoolAlert.show({ icon: 'success', title: '¡Guardado!', text: 'La matrícula fue ingresada correctamente.', confirmButtonText: 'Aceptar', showCancelButton: false });
            } else if (modo === 'modificar' && mostrarModificar) {
                await apiFetch(`/matricula/${seleccionadoId}`, { method: 'PUT', body: JSON.stringify(form) });
                setMsg({ texto: 'Matrícula actualizada.', tipo: 'ok' });
                CoolAlert.show({ icon: 'success', title: '¡Actualizado!', text: 'La matrícula fue actualizada correctamente.', confirmButtonText: 'Aceptar', showCancelButton: false });
            }
            setModo(null);
            await consultar();
        } catch (err) {
            setMsg({ texto: err.message, tipo: 'error' });
            CoolAlert.show({ icon: 'error', title: 'Error', text: err.message, confirmButtonText: 'Aceptar', showCancelButton: false });
        }
    }

    function campo(nombre) {
        return {
            value: form[nombre],
            onChange: e => setForm(f => ({ ...f, [nombre]: e.target.value }))
        };
    }


    // Columnas para exportar a Excel / PDF (las mismas de la tabla)
    const columnasExportar = [
        { titulo: 'ID', valor: r => r.id_mat },
        { titulo: 'Estudiante', valor: r => nombreEstudiante(r.id_est) },
        { titulo: 'Curso', valor: r => nombreCurso(r.cod_cur) },
        { titulo: 'Sección', valor: r => r.cod_sec || '' },
        { titulo: 'Fecha', valor: r => (r.fecha_mat ? String(r.fecha_mat).slice(0, 10) : '') },
        { titulo: 'Costo', valor: r => (r.costo_mat === null || r.costo_mat === undefined ? '' : Number(r.costo_mat)) },
        { titulo: 'Pago', valor: r => r.estado_mat },
        { titulo: 'Estado', valor: r => r.estado }
    ];

    return (
        <div className="page-inner">
            <div className="page-header-inner">
                <h1>Matrícula</h1>
            </div>

            <div className="card panel">
                {msg && <div className={`msg ${msg.tipo}`}>{msg.texto}</div>}

                <div className="toolbar">
                    
                    {mostrarIngresar && <button className="btn" onClick={abrirIngresar}>Ingresar</button>}
                    {mostrarModificar && <button className="btn" onClick={abrirModificar}>Modificar</button>}
                    {mostrarEliminar && <button className="btn danger" onClick={eliminar}>Eliminar</button>}
                    <ExportarBotones titulo="Matrículas" archivo="matriculas" columnas={columnasExportar}
                                     obtenerFilas={lista.obtenerTodos} filtro={filtro} />
                </div>

                {mostrarBuscador && (
                    <div className="search-bar">
                        <input type="text" placeholder="Buscar por estudiante, curso, sección o pago..."
                               value={busqueda} onChange={e => setBusqueda(e.target.value)}
                               onKeyDown={e => e.key === 'Enter' && buscar()} />
                        <FiltroEstado lista={lista} />
                        <button className="btn secondary" onClick={buscar}>Consultar</button>
                        {filtro && <button className="btn secondary" onClick={limpiarBusqueda}>Limpiar</button>}
                    </div>
                )}

                <Modal abierto={!!modo} onClose={() => setModo(null)}
                       titulo={modo === 'insertar' ? 'Nueva matrícula' : `Modificar matrícula #${seleccionadoId}`}>
                    <form onSubmit={guardar}>
                            <div className="form-grid">
                                <label>Estudiante
                                    <select {...campo('id_est')} required>
                                        {estudiantes.filter(e => esActivo(e) || String(e.id_est) === String(form.id_est)).map(e => (
                                            <option key={e.id_est} value={e.id_est}>{e.pnom_est} {e.pape_est}</option>
                                        ))}
                                    </select>
                                </label>
                                <label>Curso
                                    <select value={form.cod_cur} onChange={e => cambiarCurso(e.target.value)} required>
                                        {cursos.filter(c => esActivo(c) || String(c.cod_cur) === String(form.cod_cur)).map(c => (
                                            <option key={c.cod_cur} value={c.cod_cur}>{c.nom_cur}</option>
                                        ))}
                                    </select>
                                </label>
                                <label>Sección
                                    <select {...campo('cod_sec')} required>
                                        <option value="" disabled>
                                            {secciones.some(s => String(s.cod_cur) === String(form.cod_cur) && esActivo(s))
                                                ? 'Selecciona una sección' : 'Este curso no tiene secciones activas'}
                                        </option>
                                        {secciones
                                            .filter(s => String(s.cod_cur) === String(form.cod_cur) && (esActivo(s) || s.cod_sec === form.cod_sec))
                                            .map(s => (
                                                <option key={s.cod_sec} value={s.cod_sec}
                                                        disabled={llena(s) && s.cod_sec !== form.cod_sec}>
                                                    {textoSeccion(s)}
                                                </option>
                                            ))}
                                    </select>
                                </label>
                                <label>Fecha<input type="date" required {...campo('fecha_mat')} /></label>
                                <label>Costo<input type="number" step="0.01" required {...campo('costo_mat')} /></label>
                                <label>Estado de pago
                                    <select {...campo('estado_mat')}>
                                        <option value="Pagada">Pagada</option>
                                        <option value="Pendiente">Pendiente</option>
                                    </select>
                                </label>
                                <label>Estado
                                    <select {...campo('estado')}>
                                        <option value="Activo">Activo</option>
                                        <option value="Inactivo">Inactivo</option>
                                    </select>
                                </label>
                            </div>
                            <div className="form-actions">
                                <button type="submit" className="btn">Guardar</button>
                                <button type="button" className="btn secondary" onClick={() => setModo(null)}>Cancelar</button>
                            </div>
                        </form>
                </Modal>

                <h2 style={{ marginTop: 22 }}>Listado</h2>
                <table>
                    <thead>
                        <tr>
                            <th>ID</th><th>Estudiante</th><th>Curso</th><th>Sección</th><th>Fecha</th>
                            <th>Costo</th><th>Pago</th><th>Estado</th>
                        </tr>
                    </thead>
                    <tbody>
                        {registrosFiltrados.map(r => (
                            <tr key={r.id_mat}
                                className={String(r.id_mat) === String(seleccionadoId) ? 'selected' : ''}
                                onClick={() => setSeleccionadoId(r.id_mat)}>
                                <td>{r.id_mat}</td>
                                <td>{nombreEstudiante(r.id_est)}</td>
                                <td>{nombreCurso(r.cod_cur)}</td>
                                <td>{r.cod_sec || '—'}</td>
                                <td>{r.fecha_mat ? String(r.fecha_mat).slice(0, 10) : ''}</td>
                                <td>{r.costo_mat ?? ''}</td>
                                <td>{r.estado_mat}</td>
                                <td><span className={`estado-pill ${(r.estado||'').toLowerCase()==='activo'?'activo':'inactivo'}`}>{r.estado}</span></td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                <Paginador lista={lista} />
                {registrosFiltrados.length === 0 && (
                    <div className="empty">
                        {filtro ? `Sin resultados para "${filtro}".` : 'No hay matrículas para mostrar. Presiona "Consultar".'}
                    </div>
                )}
            </div>
        </div>
    );
}