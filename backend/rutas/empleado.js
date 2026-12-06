const { crearRutas } = require('../lib/rutas');
const controller = require('../controller/empleadoController');

module.exports = crearRutas(controller);
