const db = require('../connection/connection');
const { crearCrud } = require('../lib/crud');
const { campoEstado } = require('../lib/validar');
const { HttpError } = require('../middleware/errores');

const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const hhmm = t => String(t || '').slice(0, 5);

// Busca otra clase activa del mismo profesor o en la misma aula
// que comparta algún día y se cruce en horas.
async function buscarChoque(clase, idActual) {
  const dias = String(clase.dias).split(',');
  const condDias = dias.map(() => 'FIND_IN_SET(?, dias)').join(' OR ');
  const [filas] = await db.query(
    `SELECT cod_cl, nom_cl, id_emp, cod_aula, hora_inicio, hora_fin, dias
     FROM clase
     WHERE estado = 'Activo'
       AND cod_cl <> ?
       AND hora_inicio < ? AND hora_fin > ?
       AND (${condDias})
       AND (id_emp = ? OR (cod_aula IS NOT NULL AND cod_aula = ?))
     LIMIT 1`,
    [idActual || 0, clase.hora_fin, clase.hora_inicio, ...dias, clase.id_emp, clase.cod_aula ?? null]
  );
  return filas[0];
}

module.exports = crearCrud({
  tabla: 'clase',
  pk: 'cod_cl',
  nombre: 'la clase',
  // Incluye el nombre del profesor (para buscar por él)
  listaSql: `
    SELECT c.*, CONCAT_WS(' ', e.pnom_emp, e.pape_emp) AS profesor
    FROM clase c
    LEFT JOIN empleado e ON e.id_emp = c.id_emp`,
  busqueda: "CONCAT_WS(' ', t.nom_cl, t.profesor, t.cod_sec, t.dias, t.modalidad_cl)",
  orden: "FIELD(t.estado, 'Activo', 'Inactivo'), t.hora_inicio, t.cod_cl",
  esquema: {
    nom_cl: { tipo: 'texto', max: 60, requerido: true, etiqueta: 'Nombre de la clase' },
    hora_inicio: { tipo: 'hora', requerido: true, etiqueta: 'Hora de inicio' },
    hora_fin: { tipo: 'hora', requerido: true, etiqueta: 'Hora de fin' },
    dias: { tipo: 'lista', valores: DIAS, requerido: true, etiqueta: 'Días' },
    modalidad_cl: { tipo: 'opcion', valores: ['Presencial', 'Virtual', 'Híbrida'], etiqueta: 'Modalidad' },
    cod_sec: { tipo: 'texto', max: 15, requerido: true, etiqueta: 'Sección' },
    id_emp: { tipo: 'entero', requerido: true, etiqueta: 'Profesor' },
    cod_aula: { tipo: 'entero', etiqueta: 'Aula' },
    estado: campoEstado
  },
  referencias: {
    cod_sec: { tabla: 'seccion', pk: 'cod_sec', nombre: 'la sección' },
    id_emp: { tabla: 'profesor', pk: 'id_emp', nombre: 'el profesor' },
    cod_aula: { tabla: 'aula', pk: 'cod_aula', nombre: 'el aula' }
  },

  // Horario válido y sin choques de profesor ni de aula.
  validarExtra: async ({ final, id }) => {
    const { hora_inicio: ini, hora_fin: fin } = final;
    if (ini && fin && fin <= ini) {
      throw new HttpError(400, 'La hora de fin debe ser posterior a la hora de inicio.');
    }
    if (final.estado !== 'Activo' || !ini || !fin || !final.dias) return;

    const choque = await buscarChoque(final, id);
    if (!choque) return;

    const comunes = String(choque.dias).split(',').filter(d => String(final.dias).split(',').includes(d));
    const cuando = `${comunes.join(', ')} de ${hhmm(choque.hora_inicio)} a ${hhmm(choque.hora_fin)}`;
    const quien = String(choque.id_emp) === String(final.id_emp)
      ? 'el profesor ya tiene asignada'
      : 'el aula ya está ocupada por';
    throw new HttpError(409, `Choque de horario: ${quien} la clase "${choque.nom_cl}" (${cuando}).`);
  }
});
