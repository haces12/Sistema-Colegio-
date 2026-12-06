const { crearCrud } = require('../lib/crud');
const { campoEstado } = require('../lib/validar');

module.exports = crearCrud({
  tabla: 'matricula',
  pk: 'id_mat',
  nombre: 'la matrícula',
  esquema: {
    fecha_mat: { tipo: 'fecha', requerido: true, etiqueta: 'Fecha de matrícula' },
    costo_mat: { tipo: 'decimal', min: 0, etiqueta: 'Costo' },
    estado_mat: { tipo: 'opcion', valores: ['Pendiente', 'Pagada'], etiqueta: 'Estado de pago', porDefecto: 'Pendiente' },
    id_est: { tipo: 'entero', requerido: true, etiqueta: 'Estudiante' },
    cod_cur: { tipo: 'entero', requerido: true, etiqueta: 'Curso' },
    estado: campoEstado
  },
  referencias: {
    id_est: { tabla: 'estudiante', pk: 'id_est', nombre: 'el estudiante' },
    cod_cur: { tabla: 'curso', pk: 'cod_cur', nombre: 'el curso' }
  },
  unicoActivo: {
    campos: ['id_est', 'cod_cur'],
    mensaje: 'Este estudiante ya tiene una matrícula activa en ese curso.'
  }
});
