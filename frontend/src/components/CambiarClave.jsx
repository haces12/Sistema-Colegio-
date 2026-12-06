import { useState } from 'react';
import CoolAlert from 'coolalertjs/dist/coolalert.js';
import Modal from './Modal.jsx';
import { apiFetch } from '../api.js';

const VACIO = { actual: '', nueva: '', confirmar: '' };

/** Ventana para que el usuario con sesión cambie su propia contraseña */
export default function CambiarClave({ abierto, onClose }) {
    const [form, setForm] = useState(VACIO);
    const [error, setError] = useState('');
    const [guardando, setGuardando] = useState(false);

    function cerrar() {
        setForm(VACIO);
        setError('');
        onClose();
    }

    async function guardar(e) {
        e.preventDefault();
        setError('');
        if (form.nueva !== form.confirmar) {
            setError('La nueva contraseña y su confirmación no coinciden.');
            return;
        }
        setGuardando(true);
        try {
            const r = await apiFetch('/auth/cambiar-clave', {
                method: 'POST',
                body: JSON.stringify({ actual: form.actual, nueva: form.nueva })
            });
            cerrar();
            CoolAlert.show({ icon: 'success', title: '¡Listo!', text: r?.message, confirmButtonText: 'Aceptar', showCancelButton: false });
        } catch (err) {
            setError(err.message);
        } finally {
            setGuardando(false);
        }
    }

    const campo = nombre => ({
        value: form[nombre],
        onChange: e => setForm(f => ({ ...f, [nombre]: e.target.value }))
    });

    return (
        <Modal abierto={abierto} onClose={cerrar} titulo="Cambiar mi contraseña">
            <form onSubmit={guardar}>
                {error && <div className="msg error">{error}</div>}
                <div className="form-grid una-columna">
                    <label>Contraseña actual
                        <input type="password" required autoComplete="current-password" {...campo('actual')} />
                    </label>
                    <label>Nueva contraseña
                        <input type="password" required minLength={6} maxLength={72} autoComplete="new-password"
                               placeholder="Mínimo 6 caracteres" {...campo('nueva')} />
                    </label>
                    <label>Confirmar nueva contraseña
                        <input type="password" required autoComplete="new-password" {...campo('confirmar')} />
                    </label>
                </div>
                <div className="form-actions">
                    <button type="submit" className="btn" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar'}</button>
                    <button type="button" className="btn secondary" onClick={cerrar}>Cancelar</button>
                </div>
            </form>
        </Modal>
    );
}
