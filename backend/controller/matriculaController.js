const db = require('../connection/connection');
const { crearCrud } = require('../lib/crud');
const { campoEstado } = require('../lib/validar');
const { HttpError } = require('../middleware/errores');

module.exports = crearCrud({
  tabla: 'matricula',
  pk: 'id_mat',
  nombre: 'la matrícula',
  // Incluye nombres del estudiante y del curso (para buscar por ellos)
  listaSql: `
    SELECT m.*, CONCAT_WS(' ', e.pnom_est, e.pape_est) AS estudiante, c.nom_cur
    FROM matricula m
    LEFT JOIN estudiante e ON e.id_est = m.id_est
    LEFT JOIN curso c ON c.cod_cur = m.cod_cur`,
  busqueda: "CONCAT_WS(' ', t.id_mat, t.estudiante, t.nom_cur, t.cod_sec, t.estado_mat)",
  orden: 't.id_mat DESC',
  esquema: {
    fecha_mat: { tipo: 'fecha', requerido: true, etiqueta: 'Fecha de matrícula' },
    costo_mat: { tipo: 'decimal', min: 0, etiqueta: 'Costo' },
    estado_mat: { tipo: 'opcion', valores: ['Pendiente', 'Pagada'], etiqueta: 'Estado de pago', porDefecto: 'Pendiente' },
    id_est: { tipo: 'entero', requerido: true, etiqueta: 'Estudiante' },
    cod_sec: { tipo: 'texto', max: 15, requerido: true, etiqueta: 'Sección' },
    estado: campoEstado
    // cod_cur NO se recibe: se toma automáticamente de la sección
  },
  referencias: {
    id_est: { tabla: 'estudiante', pk: 'id_est', nombre: 'el estudiante' },
    cod_sec: { tabla: 'seccion', pk: 'cod_sec', nombre: 'la sección' }
  },
  unicoActivo: {
    campos: ['id_est', 'cod_cur'],
    mensaje: 'Este estudiante ya tiene una matrícula activa en ese curso.'
  },

  // Control de cupo: una sección no puede tener más matrículas activas que su cupo máximo.
  validarExtra: async ({ datos, actual, final, id }) => {
    if (!final.cod_sec) return;

    const [secs] = await db.query('SELECT cod_cur, cupomax_sec FROM seccion WHERE cod_sec = ?', [final.cod_sec]);
    const seccion = secs[0];
    if (!seccion) return; // verificarReferencias ya lo reporta

    const cambioSeccion = !actual || String(final.cod_sec) !== String(actual.cod_sec);
    if (cambioSeccion) datos.cod_cur = seccion.cod_cur;
    else if (!final.cod_cur) datos.cod_cur = seccion.cod_cur;

    // ¿Esta matrícula va a ocupar un lugar nuevo en la sección?
    const ocupaLugar = final.estado === 'Activo' && (cambioSeccion || actual.estado !== 'Activo');
    if (!ocupaLugar || seccion.cupomax_sec === null) return;

    const [filas] = await db.query(
      "SELECT COUNT(*) AS total FROM matricula WHERE cod_sec = ? AND estado = 'Activo' AND id_mat <> ?",
      [final.cod_sec, id || 0]
    );
    const inscritos = Number(filas[0].total);
    if (inscritos >= seccion.cupomax_sec) {
      throw new HttpError(409,
        `La sección ${final.cod_sec} está llena (${inscritos}/${seccion.cupomax_sec}). ` +
        'Elige otra sección o aumenta su cupo.');
    }
  }
});
