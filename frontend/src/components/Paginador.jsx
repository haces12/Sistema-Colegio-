import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';

// Números de página a mostrar: 1 … 4 5 [6] 7 8 … 20
function paginasVisibles(actual, total) {
    const set = new Set([1, total, actual - 1, actual, actual + 1].filter(n => n >= 1 && n <= total));
    const lista = [...set].sort((a, b) => a - b);
    const resultado = [];
    lista.forEach((n, i) => {
        if (i > 0 && n - lista[i - 1] > 1) resultado.push('…' + n);
        resultado.push(n);
    });
    return resultado;
}

/** Paginación debajo de una tabla. Recibe el objeto de useListado(). */
export default function Paginador({ lista }) {
    const { total, pagina, paginas, limite, cargando } = lista;
    if (!total) return null;
    const desde = (pagina - 1) * limite + 1;
    const hasta = Math.min(pagina * limite, total);

    return (
        <div className="paginador">
            <span className="paginador-info">
                Mostrando <strong>{desde}–{hasta}</strong> de <strong>{total}</strong>
            </span>

            <div className="paginador-botones">
                <button type="button" onClick={() => lista.irAPagina(1)} disabled={pagina === 1 || cargando} title="Primera página">
                    <ChevronsLeft size={16} />
                </button>
                <button type="button" onClick={() => lista.irAPagina(pagina - 1)} disabled={pagina === 1 || cargando} title="Anterior">
                    <ChevronLeft size={16} />
                </button>
                {paginasVisibles(pagina, paginas).map(n =>
                    typeof n === 'string'
                        ? <span key={n} className="paginador-salto">…</span>
                        : <button type="button" key={n} className={n === pagina ? 'actual' : ''}
                                  onClick={() => lista.irAPagina(n)} disabled={cargando}
                                  aria-current={n === pagina ? 'page' : undefined}>{n}</button>
                )}
                <button type="button" onClick={() => lista.irAPagina(pagina + 1)} disabled={pagina === paginas || cargando} title="Siguiente">
                    <ChevronRight size={16} />
                </button>
                <button type="button" onClick={() => lista.irAPagina(paginas)} disabled={pagina === paginas || cargando} title="Última página">
                    <ChevronsRight size={16} />
                </button>
            </div>

            <label className="paginador-limite">
                Filas
                <select value={limite} onChange={e => lista.cambiarLimite(e.target.value)}>
                    {[10, 25, 50, 100].map(n => <option key={n} value={n}>{n}</option>)}
                </select>
            </label>
        </div>
    );
}

/** Selector Todos / Activos / Inactivos para la barra de búsqueda */
export function FiltroEstado({ lista }) {
    return (
        <select className="filtro-estado" value={lista.estado}
                onChange={e => lista.cambiarEstado(e.target.value)} title="Filtrar por estado">
            <option value="">Todos</option>
            <option value="Activo">Activos</option>
            <option value="Inactivo">Inactivos</option>
        </select>
    );
}
