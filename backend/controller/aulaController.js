const { crearCrud } = require('../lib/crud');
const { campoEstado } = require('../lib/validar');

module.exports = crearCrud({
  tabla: 'aula',
  pk: 'cod_aula',
  nombre: 'el aula',
  busqueda: "CONCAT_WS(' ', t.num_aula, t.edf_aula)",
  esquema: {
    num_aula: { tipo: 'texto', max: 20, requerido: true, etiqueta: 'Número de aula' },
    edf_aula: { tipo: 'texto', max: 20, etiqueta: 'Edificio' },
    piso_aula: { tipo: 'entero', min: 0, max: 50, etiqueta: 'Piso' },
    cap_aula: { tipo: 'entero', min: 1, max: 500, etiqueta: 'Capacidad' },
    estado: campoEstado
  },
  dependientes: [
    { tabla: 'clase', fk: 'cod_aula', nombre: 'clase(s)' }
  ]
});
