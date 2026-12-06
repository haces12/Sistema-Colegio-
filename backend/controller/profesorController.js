const { crearCrud } = require('../lib/crud');
const { campoEstado } = require('../lib/validar');

module.exports = crearCrud({
  tabla: 'profesor',
  pk: 'id_emp',
  pkAuto: false, // el profesor usa el mismo id del empleado
  nombre: 'el profesor',
  busqueda: "CONCAT_WS(' ', t.id_emp, t.pnom_emp, t.snom_emp, t.pape_emp, t.sape_emp, t.especialidad_pr, t.titulo_pr)",
  // Incluye el nombre del empleado para que el frontend lo pueda mostrar
  listaSql: `
    SELECT p.*, e.pnom_emp, e.snom_emp, e.pape_emp, e.sape_emp
    FROM profesor p
    JOIN empleado e ON e.id_emp = p.id_emp
    ORDER BY p.id_emp`,
  esquema: {
    id_emp: { tipo: 'entero', requerido: true, etiqueta: 'Empleado' },
    especialidad_pr: { tipo: 'texto', max: 60, etiqueta: 'Especialidad' },
    exp_pr: { tipo: 'entero', min: 0, max: 60, etiqueta: 'Años de experiencia' },
    titulo_pr: { tipo: 'texto', max: 80, etiqueta: 'Título' },
    estado: campoEstado
  },
  referencias: {
    id_emp: { tabla: 'empleado', pk: 'id_emp', nombre: 'el empleado' }
  },
  dependientes: [
    { tabla: 'clase', fk: 'id_emp', nombre: 'clase(s)' },
    { tabla: 'curso', fk: 'id_emp', nombre: 'curso(s)' }
  ]
});
