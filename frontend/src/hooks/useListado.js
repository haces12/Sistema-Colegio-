import { useCallback, useRef, useState } from 'react';
import { apiFetch } from '../api.js';

/**
 * Maneja un listado paginado que se filtra en el servidor.
 *
 *   const lista = useListado('/estudiante');
 *   lista.registros   -> filas de la página actual
 *   lista.recargar()  -> vuelve a pedir la página actual (después de guardar/eliminar)
 *   lista.buscar('texto'), lista.cambiarEstado('Activo'), lista.irAPagina(2), lista.cambiarLimite(25)
 *   lista.obtenerTodos() -> todas las filas que cumplen el filtro (para exportar)
 */
export default function useListado(endpoint, { limiteInicial = 10 } = {}) {
    const [registros, setRegistros] = useState([]);
    const [info, setInfo] = useState({ total: 0, pagina: 1, paginas: 1, limite: limiteInicial });
    const [filtro, setFiltro] = useState('');
    const [estado, setEstado] = useState('');
    const [cargando, setCargando] = useState(false);

    // Parámetros actuales (en un ref para que recargar() siempre use los últimos)
    const params = useRef({ pagina: 1, limite: limiteInicial, filtro: '', estado: '' });

    const cargar = useCallback(async (cambios = {}) => {
        const p = { ...params.current, ...cambios };
        params.current = p;
        setFiltro(p.filtro);
        setEstado(p.estado);
        setCargando(true);
        try {
            const q = new URLSearchParams({ pagina: p.pagina, limite: p.limite });
            if (p.filtro) q.set('buscar', p.filtro);
            if (p.estado) q.set('estado', p.estado);
            const r = await apiFetch(`${endpoint}?${q}`);
            params.current.pagina = r.pagina; // el servidor ajusta si la página ya no existe
            setRegistros(r.datos || []);
            setInfo({ total: r.total, pagina: r.pagina, paginas: r.paginas, limite: r.limite });
        } finally {
            setCargando(false);
        }
    }, [endpoint]);

    const obtenerTodos = useCallback(async () => {
        const q = new URLSearchParams();
        if (params.current.filtro) q.set('buscar', params.current.filtro);
        if (params.current.estado) q.set('estado', params.current.estado);
        return (await apiFetch(`${endpoint}?${q}`)) || [];
    }, [endpoint]);

    return {
        registros,
        ...info,
        filtro,
        estado,
        cargando,
        recargar: () => cargar(),
        buscar: texto => cargar({ filtro: String(texto || '').trim(), pagina: 1 }),
        cambiarEstado: e => cargar({ estado: e, pagina: 1 }),
        irAPagina: n => cargar({ pagina: n }),
        cambiarLimite: l => cargar({ limite: Number(l), pagina: 1 }),
        obtenerTodos
    };
}
