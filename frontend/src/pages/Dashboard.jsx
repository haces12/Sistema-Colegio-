import { useEffect, useState } from 'react';
import {
    GraduationCap, BookMarked, CalendarClock, BookOpen,
    UserCog, Users, LayoutGrid, Building2, RefreshCw
} from 'lucide-react';
import { apiFetch, tieneAccesoRuta } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import {
    TarjetaGrafica, BarrasHorizontales, BarrasOcupacion, Columnas, BarraDividida, COLORES
} from '../components/Graficas.jsx';

/* Cada tarjeta se muestra solo si el rol tiene permiso 'ver' sobre esa ruta */
const TARJETAS = [
    { ruta: 'estudiante', clave: 'estudiante', label: 'Estudiantes', icon: GraduationCap },
    { ruta: 'matricula', clave: 'matricula', label: 'Matrículas', icon: BookMarked },
    { ruta: 'clase', clave: 'clase', label: 'Clases', icon: CalendarClock },
    { ruta: 'curso', clave: 'curso', label: 'Cursos', icon: BookOpen },
    { ruta: 'profesor', clave: 'profesor', label: 'Profesores', icon: UserCog },
    { ruta: 'empleado', clave: 'empleado', label: 'Empleados', icon: Users },
    { ruta: 'seccion', clave: 'seccion', label: 'Secciones', icon: LayoutGrid },
    { ruta: 'aula', clave: 'aula', label: 'Aulas', icon: Building2 },
];

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const MESES_LARGOS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto',
    'septiembre', 'octubre', 'noviembre', 'diciembre'];

const lempiras = n => `L. ${Number(n || 0).toLocaleString('es-HN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// Rellena los 12 meses (aunque alguno tenga 0 matrículas)
function ultimos12Meses(porMes) {
    const hoy = new Date();
    return Array.from({ length: 12 }, (_, i) => {
        const d = new Date(hoy.getFullYear(), hoy.getMonth() - 11 + i, 1);
        const clave = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        const fila = porMes.find(m => m.mes === clave);
        return {
            etiqueta: MESES[d.getMonth()] + (d.getMonth() === 0 || i === 0 ? ` ${String(d.getFullYear()).slice(2)}` : ''),
            detalle: `${MESES_LARGOS[d.getMonth()]} ${d.getFullYear()}`,
            valor: fila ? fila.total : 0
        };
    });
}

export default function Dashboard() {
    const { sesion } = useAuth();
    const nombre = sesion?.user?.usuario || 'usuario';
    const tarjetasVisibles = TARJETAS.filter(t => tieneAccesoRuta(sesion, t.ruta));
    const verMatriculas = tieneAccesoRuta(sesion, 'matricula');
    const verClases = tieneAccesoRuta(sesion, 'clase');

    const [datos, setDatos] = useState(null);
    const [cargando, setCargando] = useState(true);
    const [msg, setMsg] = useState(null);

    async function cargar() {
        setCargando(true);
        setMsg(null);
        try {
            setDatos(await apiFetch('/dashboard'));
        } catch (err) {
            setMsg({ texto: err.message, tipo: 'error' });
        } finally {
            setCargando(false);
        }
    }

    useEffect(() => { cargar(); }, []);

    const totales = datos?.totales || {};
    const porCurso = (datos?.porCurso || []).map(c => ({ etiqueta: c.nom_cur, valor: c.total }));
    const meses = ultimos12Meses(datos?.porMes || []);
    const dias = (datos?.clasesPorDia || []).map(d => ({ etiqueta: d.dia.slice(0, 3), detalle: d.dia, valor: d.total }));
    const ocupacion = datos?.ocupacion || [];
    const llenas = ocupacion.filter(s => s.cupo && s.inscritos >= s.cupo).length;
    const pagos = datos?.pagos;
    const pagada = pagos?.find(p => p.estado === 'Pagada');
    const pendiente = pagos?.find(p => p.estado === 'Pendiente');

    return (
        <div className="page-inner">
            <div className="page-header-inner dashboard-encabezado">
                <h1>Bienvenido, {nombre}</h1>
                <button type="button" className="btn secondary" onClick={cargar} disabled={cargando}>
                    <RefreshCw size={15} className={cargando ? 'girando' : ''} /> Actualizar
                </button>
            </div>

            {msg && <div className={`msg ${msg.tipo}`}>{msg.texto}</div>}

            <div className="dashboard-grid">
                {tarjetasVisibles.map(t => {
                    const Icon = t.icon;
                    return (
                        <div key={t.ruta} className="card dashboard-tarjeta">
                            <div className="dashboard-tarjeta-icono"><Icon size={22} /></div>
                            <div className="dashboard-tarjeta-info">
                                <span className="dashboard-tarjeta-numero">
                                    {cargando && !datos ? '…' : (totales[t.clave] ?? 0).toLocaleString('es-HN')}
                                </span>
                                <span className="dashboard-tarjeta-label">{t.label}</span>
                                <span className="dashboard-tarjeta-sub">activos</span>
                            </div>
                        </div>
                    );
                })}
            </div>

            {datos && (
                <div className="dashboard-graficas">
                    {pagos && (
                        <TarjetaGrafica
                            titulo="Estado de pagos"
                            subtitulo={`${(pagada?.cantidad || 0) + (pendiente?.cantidad || 0)} matrículas activas`}
                            tabla={{
                                columnas: ['Estado', 'Matrículas', 'Monto'],
                                filas: pagos.map(p => [p.estado === 'Pagada' ? 'Pagadas' : 'Pendientes', p.cantidad, lempiras(p.monto)])
                            }}>
                            <BarraDividida
                                formato={lempiras}
                                partes={[
                                    { etiqueta: 'Recaudado', valor: pagada?.monto || 0, color: COLORES.serie1, extra: `${pagada?.cantidad || 0} pagadas` },
                                    { etiqueta: 'Por cobrar', valor: pendiente?.monto || 0, color: COLORES.serie2, extra: `${pendiente?.cantidad || 0} pendientes` }
                                ]} />
                        </TarjetaGrafica>
                    )}

                    {verMatriculas && (
                        <TarjetaGrafica
                            titulo="Matrículas por curso"
                            subtitulo="Estudiantes activos en cada curso"
                            tabla={{ columnas: ['Curso', 'Matrículas'], filas: porCurso.map(c => [c.etiqueta, c.valor]) }}>
                            <BarrasHorizontales datos={porCurso} unidad="matrícula(s)" />
                        </TarjetaGrafica>
                    )}

                    {verMatriculas && (
                        <TarjetaGrafica
                            titulo="Ocupación de secciones"
                            subtitulo={llenas ? `${llenas} sección(es) sin cupo` : 'Todas las secciones tienen lugares disponibles'}
                            tabla={{
                                columnas: ['Sección', 'Curso', 'Inscritos', 'Cupo', 'Ocupación'],
                                filas: ocupacion.map(s => [s.cod_sec, s.nom_cur, s.inscritos, s.cupo,
                                    `${s.cupo ? Math.round((s.inscritos / s.cupo) * 100) : 0}%`])
                            }}>
                            <BarrasOcupacion datos={ocupacion} />
                        </TarjetaGrafica>
                    )}

                    {verClases && (
                        <TarjetaGrafica
                            ancha={!pagos /* sin la tarjeta de pagos queda impar */}
                            titulo="Clases por día"
                            subtitulo="Carga semanal de clases activas"
                            tabla={{ columnas: ['Día', 'Clases'], filas: dias.map(d => [d.detalle, d.valor]) }}>
                            <Columnas datos={dias} unidad="clase(s)" />
                        </TarjetaGrafica>
                    )}

                    {verMatriculas && (
                        <TarjetaGrafica
                            ancha
                            titulo="Matrículas por mes"
                            subtitulo="Últimos 12 meses"
                            tabla={{ columnas: ['Mes', 'Matrículas'], filas: meses.map(m => [m.detalle, m.valor]) }}>
                            <Columnas datos={meses} unidad="matrícula(s)" />
                        </TarjetaGrafica>
                    )}

                </div>
            )}

            {tarjetasVisibles.length === 0 && (
                <div className="empty">No hay estadísticas disponibles para tu rol.</div>
            )}
        </div>
    );
}
