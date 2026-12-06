const { crearCrud } = require('../lib/crud');
const { campoEstado } = require('../lib/validar');

module.exports = crearCrud({
  tabla: 'seccion',
  pk: 'cod_sec',
  pkAuto: false, // el código lo escribe el usuario, ej. "BD-101"
  nombre: 'la sección',
  esquema: {
    cod_sec: { tipo: 'texto', max: 15, requerido: true, etiqueta: 'Código de sección' },
    cupomax_sec: { tipo: 'entero', min: 1, max: 500, etiqueta: 'Cupo máximo' },
    edificio_sec: { tipo: 'texto', max: 30, etiqueta: 'Edificio' },
    aula_sec: { tipo: 'texto', max: 20, etiqueta: 'Aula' },
    cod_cur: { tipo: 'entero', requerido: true, etiqueta: 'Curso' },
    estado: campoEstado
  },
  referencias: {
    cod_cur: { tabla: 'curso', pk: 'cod_cur', nombre: 'el curso' }
  },
  dependientes: [
    { tabla: 'clase', fk: 'cod_sec', nombre: 'clase(s)' }
  ]
});
