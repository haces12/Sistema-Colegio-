const { crearRutas } = require('../lib/rutas');
const controller = require('../controller/matriculaController');

module.exports = crearRutas(controller);
