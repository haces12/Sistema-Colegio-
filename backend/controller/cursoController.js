const { crearCrud } = require('../lib/crud');
const { campoEstado } = require('../lib/validar');

module.exports = crearCrud({
  tabla: 'curso',
  pk: 'cod_cur',
  nombre: 'el curso',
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
