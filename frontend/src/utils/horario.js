// Utilidades para mostrar y editar horarios de clase.

export const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

// "08:00:00" -> "08:00"
export function hhmm(hora) {
    return hora ? String(hora).slice(0, 5) : '';
}

// "Lunes,Miércoles" -> ['Lunes', 'Miércoles']
export function parseDias(dias) {
    if (Array.isArray(dias)) return dias;
    return String(dias || '').split(',').map(d => d.trim()).filter(Boolean);
}

export function formatDias(registro) {
    const dias = parseDias(registro.dias);
    if (!dias.length) return registro.dias_cl || ''; // dato viejo sin convertir
    return dias.join(', ');
}

export function formatHorario(registro) {
    if (!registro.hora_inicio) return registro.horario_cl || ''; // dato viejo sin convertir
    return `${hhmm(registro.hora_inicio)} – ${hhmm(registro.hora_fin)}`;
}
