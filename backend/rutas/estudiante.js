const { crearRutas, ADMIN, PROF_GUIA } = require('../lib/rutas');
const controller = require('../controller/estudianteController');

module.exports = crearRutas(controller, {
  // El profesor guía puede registrar y modificar estudiantes
  crear: [ADMIN, PROF_GUIA],
  modificar: [ADMIN, PROF_GUIA]
});
