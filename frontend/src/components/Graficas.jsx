import { useState } from 'react';
import { AlertCircle, BarChart3, Table2 } from 'lucide-react';

/*
 * Gráficas simples hechas con HTML/CSS (sin librerías).
 * Colores validados para el fondo oscuro de las tarjetas (daltonismo y contraste).
 */
export const COLORES = {
    serie1: '#338ced',   // azul
    serie2: '#e76624',   // naranja
    critico: '#dc3c3d'   // estado "lleno"
};

const fmtNum = n => Number(n || 0).toLocaleString('es-HN');

/* Tarjeta contenedora con botón para alternar entre gráfica y tabla */
export function TarjetaGrafica({ titulo, subtitulo, tabla, children, ancha }) {
    const [verTabla, setVerTabla] = useState(false);
    return (
        <section className={`card grafica-card${ancha ? ' ancha' : ''}`}>
            <header className="grafica-header">
                <div>
                    <h2>{titulo}</h2>
                    {subtitulo && <p className="grafica-sub">{subtitulo}</p>}
                </div>
                {tabla && (
                    <button type="button" className="grafica-toggle" onClick={() => setVerTabla(v => !v)}
                            title={verTabla ? 'Ver gráfica' : 'Ver como tabla'}>
                        {verTabla ? <BarChart3 size={16} /> : <Table2 size={16} />}
                        {verTabla ? 'Gráfica' : 'Tabla'}
                    </button>
                )}
            </header>
            {verTabla && tabla ? <TablaDatos {...tabla} /> : children}
        </section>
    );
}

function TablaDatos({ columnas, filas }) {
    return (
        <table className="grafica-tabla">
            <thead><tr>{columnas.map(c => <th key={c}>{c}</th>)}</tr></thead>
            <tbody>
                {filas.map((f, i) => <tr key={i}>{f.map((v, j) => <td key={j}>{v}</td>)}</tr>)}
            </tbody>
        </table>
    );
}

function SinDatos({ texto = 'Aún no hay datos para mostrar.' }) {
    return <div className="grafica-vacia">{texto}</div>;
}

/* Tooltip que sigue al elemento con el cursor */
function useTooltip() {
    const [tip, setTip] = useState(null);
    const mostrar = (e, contenido) => {
        const caja = e.currentTarget.closest('.grafica-area').getBoundingClientRect();
        const r = e.currentTarget.getBoundingClientRect();
        setTip({ x: r.left - caja.left + r.width / 2, y: r.top - caja.top, contenido });
    };
    const ocultar = () => setTip(null);
    const nodo = tip && (
        <div className="grafica-tooltip" style={{ left: tip.x, top: tip.y }}>{tip.contenido}</div>
    );
    return { mostrar, ocultar, nodo };
}

/* Barras horizontales: una barra por categoría, ordenadas de mayor a menor */
export function BarrasHorizontales({ datos, unidad = '' }) {
    const { mostrar, ocultar, nodo } = useTooltip();
    if (!datos.length) return <SinDatos />;
    const max = Math.max(...datos.map(d => d.valor), 1);
    return (
        <div className="grafica-area barras-h">
            {datos.map(d => (
                <div key={d.etiqueta} className="barra-h-fila">
                    <span className="barra-h-etiqueta" title={d.etiqueta}>{d.etiqueta}</span>
                    <div className="barra-h-pista"
                         onMouseEnter={e => mostrar(e, <><strong>{d.etiqueta}</strong><br />{fmtNum(d.valor)} {unidad}</>)}
                         onMouseLeave={ocultar}>
                        <div className="barra-h-valor" style={{ width: `${(d.valor / max) * 100}%`, background: COLORES.serie1 }} />
                    </div>
                    <span className="barra-h-numero">{fmtNum(d.valor)}</span>
                </div>
            ))}
            {nodo}
        </div>
    );
}

/* Ocupación: cada sección muestra inscritos sobre su cupo */
export function BarrasOcupacion({ datos }) {
    const { mostrar, ocultar, nodo } = useTooltip();
    if (!datos.length) return <SinDatos texto="No hay secciones activas." />;
    return (
        <div className="grafica-area barras-h">
            {datos.map(d => {
                const pct = d.cupo ? Math.min(d.inscritos / d.cupo, 1) : 0;
                const llena = d.cupo && d.inscritos >= d.cupo;
                return (
                    <div key={d.cod_sec} className="barra-h-fila">
                        <span className="barra-h-etiqueta" title={`${d.cod_sec} · ${d.nom_cur}`}>
                            <strong>{d.cod_sec}</strong> <small>{d.nom_cur}</small>
                        </span>
                        <div className="barra-h-pista"
                             onMouseEnter={e => mostrar(e, <><strong>{d.cod_sec}</strong> · {d.nom_cur}<br />
                                 {d.inscritos} de {d.cupo} lugares ({Math.round(pct * 100)}%)<br />
                                 {llena ? 'Sin lugares disponibles' : `${d.cupo - d.inscritos} lugar(es) libre(s)`}</>)}
                             onMouseLeave={ocultar}>
                            <div className="barra-h-valor"
                                 style={{ width: `${pct * 100}%`, background: llena ? COLORES.critico : COLORES.serie1 }} />
                        </div>
                        <span className="barra-h-numero">
                            {d.inscritos}/{d.cupo}
                            {llena && <span className="badge-llena"><AlertCircle size={12} /> Llena</span>}
                        </span>
                    </div>
                );
            })}
            {nodo}
        </div>
    );
}

/* Columnas verticales con líneas guía discretas */
export function Columnas({ datos, unidad = '' }) {
    const { mostrar, ocultar, nodo } = useTooltip();
    const max = Math.max(...datos.map(d => d.valor), 0);
    if (!datos.length || max === 0) return <SinDatos />;
    const tope = Math.max(Math.ceil(max / 4) * 4, 4); // eje redondeado
    const marcas = [tope, tope / 2, 0];
    return (
        <div className="grafica-area columnas">
            <div className="columnas-eje">
                {marcas.map(m => <span key={m}>{fmtNum(m)}</span>)}
            </div>
            <div className="columnas-plano">
                {marcas.map(m => <div key={m} className="columnas-guia" style={{ bottom: `${(m / tope) * 100}%` }} />)}
                <div className="columnas-barras">
                    {datos.map(d => (
                        <div key={d.etiqueta} className="columna"
                             onMouseEnter={e => mostrar(e, <><strong>{d.detalle || d.etiqueta}</strong><br />{fmtNum(d.valor)} {unidad}</>)}
                             onMouseLeave={ocultar}>
                            <div className="columna-valor"
                                 style={{ height: `${(d.valor / tope) * 100}%`, background: COLORES.serie1 }} />
                        </div>
                    ))}
                </div>
                <div className="columnas-etiquetas">
                    {datos.map(d => <span key={d.etiqueta}>{d.etiqueta}</span>)}
                </div>
            </div>
            {nodo}
        </div>
    );
}

/* Barra 100% dividida en dos partes (ej. pagadas vs pendientes) */
export function BarraDividida({ partes, formato = fmtNum }) {
    const total = partes.reduce((s, p) => s + p.valor, 0);
    if (!total) return <SinDatos />;
    return (
        <div className="grafica-area dividida">
            <div className="dividida-barra">
                {partes.filter(p => p.valor > 0).map(p => (
                    <div key={p.etiqueta} className="dividida-parte"
                         style={{ flexGrow: p.valor, background: p.color }}
                         title={`${p.etiqueta}: ${formato(p.valor)} (${Math.round((p.valor / total) * 100)}%)`} />
                ))}
            </div>
            <ul className="dividida-leyenda">
                {partes.map(p => (
                    <li key={p.etiqueta}>
                        <span className="muestra" style={{ background: p.color }} />
                        <span className="leyenda-nombre">{p.etiqueta}</span>
                        <strong>{formato(p.valor)}</strong>
                        <span className="leyenda-pct">{Math.round((p.valor / total) * 100)}%</span>
                        {p.extra && <span className="leyenda-extra">{p.extra}</span>}
                    </li>
                ))}
            </ul>
        </div>
    );
}
