const { crearCrud } = require('../lib/crud');
const { campoEstado } = require('../lib/validar');

module.exports = crearCrud({
  tabla: 'roles',
  pk: 'id_roles',
  nombre: 'el rol',
  esquema: {
    nom_rol: { tipo: 'texto', max: 40, requerido: true, etiqueta: 'Nombre del rol' },
    estado: campoEstado
  },
  dependientes: [
    { tabla: 'usuarios', fk: 'ctipousuario', nombre: 'usuario(s)' }
  ]
});
