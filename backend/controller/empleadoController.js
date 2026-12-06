const { crearCrud } = require('../lib/crud');
const { campoEstado } = require('../lib/validar');

module.exports = crearCrud({
  tabla: 'empleado',
  pk: 'id_emp',
  nombre: 'el empleado',
  busqueda: "CONCAT_WS(' ', t.id_emp, t.pnom_emp, t.snom_emp, t.pape_emp, t.sape_emp, t.cor_emp, t.tel_emp)",
  esquema: {
    pnom_emp: { tipo: 'texto', max: 30, requerido: true, etiqueta: 'Primer nombre' },
    snom_emp: { tipo: 'texto', max: 30, etiqueta: 'Segundo nombre' },
    pape_emp: { tipo: 'texto', max: 30, requerido: true, etiqueta: 'Primer apellido' },
    sape_emp: { tipo: 'texto', max: 30, etiqueta: 'Segundo apellido' },
    sexo_emp: { tipo: 'opcion', valores: ['M', 'F'], etiqueta: 'Sexo' },
    tel_emp: { tipo: 'texto', max: 15, formato: 'telefono', etiqueta: 'Teléfono' },
    cor_emp: { tipo: 'texto', max: 80, formato: 'email', etiqueta: 'Correo' },
    estado: campoEstado
  },
  dependientes: [
    { tabla: 'profesor', fk: 'id_emp', nombre: 'registro(s) de profesor' }
  ]
});
