const { crearCrud } = require('../lib/crud');
const { campoEstado } = require('../lib/validar');

module.exports = crearCrud({
  tabla: 'estudiante',
  pk: 'id_est',
  nombre: 'el estudiante',
  busqueda: "CONCAT_WS(' ', t.id_est, t.pnom_est, t.snom_est, t.pape_est, t.sape_est, t.cor_est, t.tel_est)",
  esquema: {
    pnom_est: { tipo: 'texto', max: 30, requerido: true, etiqueta: 'Primer nombre' },
    snom_est: { tipo: 'texto', max: 30, etiqueta: 'Segundo nombre' },
    pape_est: { tipo: 'texto', max: 30, requerido: true, etiqueta: 'Primer apellido' },
    sape_est: { tipo: 'texto', max: 30, etiqueta: 'Segundo apellido' },
    sexo_est: { tipo: 'opcion', valores: ['M', 'F'], etiqueta: 'Sexo' },
    tel_est: { tipo: 'texto', max: 15, formato: 'telefono', etiqueta: 'Teléfono' },
    cor_est: { tipo: 'texto', max: 80, formato: 'email', etiqueta: 'Correo' },
    estado: campoEstado
  },
  dependientes: [
    { tabla: 'matricula', fk: 'id_est', nombre: 'matrícula(s)' }
  ]
});
