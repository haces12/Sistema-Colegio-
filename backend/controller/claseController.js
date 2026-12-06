const { crearCrud } = require('../lib/crud');
const { campoEstado } = require('../lib/validar');

module.exports = crearCrud({
  tabla: 'clase',
  pk: 'cod_cl',
  nombre: 'la clase',
  esquema: {
    nom_cl: { tipo: 'texto', max: 60, requerido: true, etiqueta: 'Nombre de la clase' },
    horario_cl: { tipo: 'texto', max: 40, etiqueta: 'Horario' },
    dias_cl: { tipo: 'texto', max: 40, etiqueta: 'Días' },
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
  }
});
