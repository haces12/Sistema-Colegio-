const db = require('../connection/connection');
const { crearCrud } = require('../lib/crud');
const { campoEstado } = require('../lib/validar');
const { HttpError } = require('../middleware/errores');

async function contarInscritos(codSec) {
  const [filas] = await db.query(
    "SELECT COUNT(*) AS total FROM matricula WHERE cod_sec = ? AND estado = 'Activo'", [codSec]);
  return Number(filas[0].total);
}

module.exports = crearCrud({
  tabla: 'seccion',
  pk: 'cod_sec',
  pkAuto: false, // el código lo escribe el usuario, ej. "BD-101"
  nombre: 'la sección',
  busqueda: "CONCAT_WS(' ', t.cod_sec, t.nom_cur, t.edificio_sec, t.aula_sec)",
  orden: 't.cod_sec',
  // Incluye cuántos estudiantes activos tiene cada sección
  listaSql: `
    SELECT s.*, c.nom_cur,
           (SELECT COUNT(*) FROM matricula m WHERE m.cod_sec = s.cod_sec AND m.estado = 'Activo') AS inscritos
    FROM seccion s
    LEFT JOIN curso c ON c.cod_cur = s.cod_cur
    ORDER BY s.cod_sec`,
  esquema: {
    cod_sec: { tipo: 'texto', max: 15, requerido: true, etiqueta: 'Código de sección' },
    cupomax_sec: { tipo: 'entero', min: 1, max: 500, requerido: true, etiqueta: 'Cupo máximo' },
    edificio_sec: { tipo: 'texto', max: 30, etiqueta: 'Edificio' },
    aula_sec: { tipo: 'texto', max: 20, etiqueta: 'Aula' },
    cod_cur: { tipo: 'entero', requerido: true, etiqueta: 'Curso' },
    estado: campoEstado
  },
  referencias: {
    cod_cur: { tabla: 'curso', pk: 'cod_cur', nombre: 'el curso' }
  },
  dependientes: [
    { tabla: 'clase', fk: 'cod_sec', nombre: 'clase(s)' },
    { tabla: 'matricula', fk: 'cod_sec', nombre: 'matrícula(s)' }
  ],

  validarExtra: async ({ datos, actual }) => {
    if (!actual) return; // sección nueva: no tiene inscritos
    const inscritos = await contarInscritos(actual.cod_sec);

    if (datos.cupomax_sec !== undefined && datos.cupomax_sec !== null && datos.cupomax_sec < inscritos) {
      throw new HttpError(409,
        `No puedes bajar el cupo a ${datos.cupomax_sec}: la sección ya tiene ${inscritos} estudiante(s) matriculado(s).`);
    }
    if (datos.cod_cur !== undefined && String(datos.cod_cur) !== String(actual.cod_cur) && inscritos > 0) {
      throw new HttpError(409,
        `No puedes cambiar el curso de la sección: tiene ${inscritos} estudiante(s) matriculado(s).`);
    }
  }
});
