const { crearRutas, ADMIN, PROF_GUIA } = require('../lib/rutas');
const controller = require('../controller/claseController');

module.exports = crearRutas(controller, {
  // El profesor guía puede crear clases
  crear: [ADMIN, PROF_GUIA]
});
