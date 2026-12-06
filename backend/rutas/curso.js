const { crearRutas } = require('../lib/rutas');
const controller = require('../controller/cursoController');

module.exports = crearRutas(controller);
