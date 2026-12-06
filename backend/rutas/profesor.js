const { crearRutas } = require('../lib/rutas');
const controller = require('../controller/profesorController');

module.exports = crearRutas(controller);
