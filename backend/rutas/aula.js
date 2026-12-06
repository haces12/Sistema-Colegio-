const { crearRutas } = require('../lib/rutas');
const controller = require('../controller/aulaController');

module.exports = crearRutas(controller);
