import { useEffect, useState } from 'react';
import CoolAlert from 'coolalertjs/dist/coolalert.js';
import ExportarBotones from '../components/ExportarBotones.jsx';
import Modal from '../components/Modal.jsx';
import { apiFetch, normalizarTexto } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';

const VACIO = { usuario: '', clave: '', confirmar: '', ctipousuario: '', estado: 'Activo' };

const alerta = (icon, title, text) =>
    CoolAlert.show({ icon, title, text, confirmButtonText: 'Aceptar', showCancelButton: false });

export default function Usuarios() {
    const { sesion } = useAuth();
    const miId = sesion?.user?.cusuario;

    const [registros, setRegistros] = useState([]);
    const [roles, setRoles] = useState([]);
    const [seleccionadoId, setSeleccionadoId] = useState(null);
    const [modo, setModo] = useState(null);
    const [form, setForm] = useState(VACIO);
    const [msg, setMsg] = useState(null);
    const [busqueda, setBusqueda] = useState('');

    async function consultar() {
        setMsg(null);
        try {
            const [usuarios, listaRoles] = await Promise.all([apiFetch('/usuario'), apiFetch('/roles')]);
            setRegistros(usuarios || []);
            setRoles(listaRoles || []);
        } catch (err) {
            setMsg({ texto: err.message, tipo: 'error' });
        }
    }

    useEffect(() => { consultar(); }, []);

    const filtrados = busqueda.trim()
        ? registros.filter(r => normalizarTexto(`${r.usuario} ${r.nom_rol}`).includes(normalizarTexto(busqueda)))
        : registros;

    const seleccionado = registros.find(r => String(r.cusuario) === String(seleccionadoId));

    function abrirIngresar() {
        setMsg(null);
        setSeleccionadoId(null);
        setForm(VACIO); // el rol se elige a propósito (no hay uno por defecto)
        setModo('insertar');
    }

    function abrirModificar() {
        setMsg(null);
        if (!seleccionado) {
            setMsg({ texto: 'Selecciona un usuario de la tabla antes de modificar.', tipo: 'error' });
            return;
        }
        setForm({
            usuario: seleccionado.usuario, clave: '', confirmar: '',
            ctipousuario: seleccionado.ctipousuario, estado: seleccionado.estado
        });
        setModo('modificar');
    }

    async function eliminar() {
        setMsg(null);
        if (!seleccionado) {
            setMsg({ texto: 'Selecciona un usuario de la tabla antes de dar de baja.', tipo: 'error' });
            return;
        }
        if (seleccionado.cusuario === miId) {
            alerta('warning', 'No permitido', 'No puedes dar de baja tu propio usuario.');
            return;
        }
        const confirmacion = await CoolAlert.show({
            title: '¿Dar de baja este usuario?',
            text: `"${seleccionado.usuario}" ya no podrá iniciar sesión y su sesión activa se cerrará.`,
            icon: 'warning', showCancelButton: true,
            confirmButtonText: 'Sí, dar de baja', cancelButtonText: 'Cancelar'
        });
        if (!confirmacion.isConfirmed) return;
        try {
            const r = await apiFetch(`/usuario/${seleccionado.cusuario}`, { method: 'DELETE' });
            alerta('success', 'Listo', r?.message || 'Usuario dado de baja.');
            setSeleccionadoId(null);
            await consultar();
        } catch (err) {
            alerta('error', 'Error', err.message);
        }
    }

    async function guardar(e) {
        e.preventDefault();
        if (form.clave !== form.confirmar) {
            alerta('warning', 'Revisa la contraseña', 'La contraseña y su confirmación no coinciden.');
            return;
        }
        const datos = { usuario: form.usuario, ctipousuario: form.ctipousuario, estado: form.estado };
        if (form.clave) datos.clave = form.clave; // al modificar, vacía = no cambiarla
        try {
            const r = modo === 'insertar'
                ? await apiFetch('/usuario', { method: 'POST', body: JSON.stringify(datos) })
                : await apiFetch(`/usuario/${seleccionadoId}`, { method: 'PUT', body: JSON.stringify(datos) });
            alerta('success', modo === 'insertar' ? '¡Creado!' : '¡Actualizado!', r?.message);
            setModo(null);
            await consultar();
        } catch (err) {
            alerta('error', 'Error', err.message);
        }
    }

    function campo(nombre) {
        return { value: form[nombre], onChange: e => setForm(f => ({ ...f, [nombre]: e.target.value })) };
    }

    const esMiUsuario = modo === 'modificar' && Number(seleccionadoId) === Number(miId);

    const columnasExportar = [
        { titulo: 'ID', valor: r => r.cusuario },
        { titulo: 'Usuario', valor: r => r.usuario },
        { titulo: 'Rol', valor: r => r.nom_rol },
        { titulo: 'Estado', valor: r => r.estado }
    ];

    return (
        <div className="page-inner">
            <div className="page-header-inner">
                <h1>Usuarios</h1>
            </div>

            <div className="card panel">
                {msg && <div className={`msg ${msg.tipo}`}>{msg.texto}</div>}

                <div className="toolbar">
                    <button className="btn" onClick={abrirIngresar}>Ingresar</button>
                    <button className="btn" onClick={abrirModificar}>Modificar</button>
                    <button className="btn danger" onClick={eliminar}>Eliminar</button>
                    <ExportarBotones titulo="Usuarios" archivo="usuarios" columnas={columnasExportar}
                                     filas={filtrados} filtro={busqueda} />
                </div>

                <div className="search-bar">
                    <input type="text" placeholder="Buscar por usuario o rol..."
                           value={busqueda} onChange={e => setBusqueda(e.target.value)} />
                </div>

                <Modal abierto={!!modo} onClose={() => setModo(null)}
                       titulo={modo === 'insertar' ? 'Nuevo usuario' : `Modificar usuario "${seleccionado?.usuario || ''}"`}>
                    <form onSubmit={guardar} autoComplete="off">
                        <div className="form-grid">
                            <label>Usuario
                                <input type="text" required maxLength={30} {...campo('usuario')} />
                            </label>
                            <label>Rol
                                <select required {...campo('ctipousuario')} disabled={esMiUsuario}>
                                    <option value="" disabled>Selecciona un rol</option>
                                    {roles.filter(r => r.estado === 'Activo' || String(r.id_roles) === String(form.ctipousuario)).map(r => (
                                        <option key={r.id_roles} value={r.id_roles}>{r.nom_rol}</option>
                                    ))}
                                </select>
                            </label>
                            <label>{modo === 'insertar' ? 'Contraseña' : 'Nueva contraseña'}
                                <input type="password" minLength={6} maxLength={72} autoComplete="new-password"
                                       required={modo === 'insertar'}
                                       placeholder={modo === 'insertar' ? 'Mínimo 6 caracteres' : 'Déjala vacía para no cambiarla'}
                                       {...campo('clave')} />
                            </label>
                            <label>Confirmar contraseña
                                <input type="password" autoComplete="new-password"
                                       required={modo === 'insertar' || !!form.clave} {...campo('confirmar')} />
                            </label>
                            <label>Estado
                                <select {...campo('estado')} disabled={esMiUsuario}>
                                    <option value="Activo">Activo</option>
                                    <option value="Inactivo">Inactivo</option>
                                </select>
                            </label>
                        </div>
                        {esMiUsuario && (
                            <p className="nota-form">Es tu propio usuario: no puedes cambiar tu rol ni desactivarte.</p>
                        )}
                        <div className="form-actions">
                            <button type="submit" className="btn">Guardar</button>
                            <button type="button" className="btn secondary" onClick={() => setModo(null)}>Cancelar</button>
                        </div>
                    </form>
                </Modal>

                <h2 style={{ marginTop: 22 }}>Listado</h2>
                <table>
                    <thead>
                        <tr><th>ID</th><th>Usuario</th><th>Rol</th><th>Estado</th></tr>
                    </thead>
                    <tbody>
                        {filtrados.map(r => (
                            <tr key={r.cusuario}
                                className={String(r.cusuario) === String(seleccionadoId) ? 'selected' : ''}
                                onClick={() => setSeleccionadoId(r.cusuario)}>
                                <td>{r.cusuario}</td>
                                <td>{r.usuario}{r.cusuario === miId && <span className="tag-tu">tú</span>}</td>
                                <td>{r.nom_rol}</td>
                                <td><span className={`estado-pill ${r.estado === 'Activo' ? 'activo' : 'inactivo'}`}>{r.estado}</span></td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {filtrados.length === 0 && (
                    <div className="empty">{busqueda ? `Sin resultados para "${busqueda}".` : 'No hay usuarios.'}</div>
                )}
            </div>
        </div>
    );
}
