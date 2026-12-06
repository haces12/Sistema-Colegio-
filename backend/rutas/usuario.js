const { crearRutas, ADMIN } = require('../lib/rutas');
const controller = require('../controller/usuarioController');

module.exports = crearRutas(controller, { ver: [ADMIN] });
