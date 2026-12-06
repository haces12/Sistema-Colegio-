const express = require('express');
const { permitir, ROLES } = require('../middleware/auth');

const { ADMIN, PROF_GUIA } = ROLES;
const TODOS = [ADMIN, PROF_GUIA];

/**
 * Crea las rutas REST de un recurso con permisos por rol.
 * Todas requieren sesión (verificarToken se aplica en app.js).
 *
 * permisos = { ver, crear, modificar, eliminar } -> arreglo de roles
 * Por defecto: todos pueden ver; solo el admin puede crear/modificar/eliminar.
 */
function crearRutas(controller, permisos = {}) {
  const p = { ver: TODOS, crear: [ADMIN], modificar: [ADMIN], eliminar: [ADMIN], ...permisos };
  const router = express.Router();

  router.get('/', permitir(...p.ver), controller.list);
  router.get('/:id', permitir(...p.ver), controller.edit);
  router.post('/', permitir(...p.crear), controller.save);
  router.put('/:id', permitir(...p.modificar), controller.update);
  router.delete('/:id', permitir(...p.eliminar), controller.delete);

  return router;
}

module.exports = { crearRutas, ADMIN, PROF_GUIA, TODOS };
