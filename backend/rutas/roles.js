const { crearRutas, ADMIN } = require('../lib/rutas');
const controller = require('../controller/rolesController');

module.exports = crearRutas(controller, { ver: [ADMIN] });
