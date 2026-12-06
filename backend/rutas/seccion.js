const { crearRutas } = require('../lib/rutas');
const controller = require('../controller/seccionController');

module.exports = crearRutas(controller);
