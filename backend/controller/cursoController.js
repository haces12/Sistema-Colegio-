const { crearCrud } = require('../lib/crud');
const { campoEstado } = require('../lib/validar');

module.exports = crearCrud({
  tabla: 'curso',
  pk: 'cod_cur',
  nombre: 'el curso',
  // Incluye el nombre del profesor encargado (para buscar por él)
  listaSql: `
    SELECT c.*, CONCAT_WS(' ', e.pnom_emp, e.pape_emp) AS encargado
    FROM curso c
    LEFT JOIN empleado e ON e.id_emp = c.id_emp`,
  busqueda: "CONCAT_WS(' ', t.cod_cur, t.nom_cur, t.descrip_cur, t.encargado)",
  orden: 't.cod_cur',
  esquema: {
    nom_cur: { tipo: 'texto', max: 60, requerido: true, etiqueta: 'Nombre del curso' },
    descrip_cur: { tipo: 'texto', max: 150, etiqueta: 'Descripción' },
    horas_cur: { tipo: 'entero', min: 0, max: 1000, etiqueta: 'Horas' },
    creditos_cur: { tipo: 'entero', min: 0, max: 50, etiqueta: 'Créditos' },
    id_emp: { tipo: 'entero', etiqueta: 'Profesor encargado' },
    estado: campoEstado
  },
  referencias: {
    id_emp: { tabla: 'profesor', pk: 'id_emp', nombre: 'el profesor' }
  },
  dependientes: [
    { tabla: 'seccion', fk: 'cod_cur', nombre: 'sección(es)' },
    { tabla: 'matricula', fk: 'cod_cur', nombre: 'matrícula(s)' }
  ]
});
