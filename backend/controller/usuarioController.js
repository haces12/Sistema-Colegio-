const bcrypt = require('bcryptjs');
const db = require('../connection/connection');
const { HttpError } = require('../middleware/errores');
const { validar, campoEstado } = require('../lib/validar');

// Nunca se devuelve la clave ni el token.
const COLUMNAS = 'u.cusuario, u.usuario, u.ctipousuario, r.nom_rol, u.estado';

const esquema = {
  usuario: { tipo: 'texto', max: 30, requerido: true, etiqueta: 'Usuario' },
  clave: { tipo: 'texto', max: 72, requerido: true, etiqueta: 'Contraseña' },
  ctipousuario: { tipo: 'entero', requerido: true, etiqueta: 'Rol' },
  estado: campoEstado
};

async function buscar(id) {
  const [filas] = await db.query(
    `SELECT ${COLUMNAS} FROM usuarios u LEFT JOIN roles r ON r.id_roles = u.ctipousuario WHERE u.cusuario = ?`, [id]);
  if (!filas.length) throw new HttpError(404, 'El usuario no existe.');
  return filas[0];
}

async function verificarRol(id) {
  const [filas] = await db.query('SELECT estado FROM roles WHERE id_roles = ?', [id]);
  if (!filas.length) throw new HttpError(400, 'El rol seleccionado no existe.');
  if (filas[0].estado !== 'Activo') throw new HttpError(400, 'El rol seleccionado está inactivo.');
}

function verificarClave(clave) {
  if (clave.length < 6) throw new HttpError(400, 'La contraseña debe tener al menos 6 caracteres.');
}

const controller = {};

controller.list = async (req, res) => {
  const [filas] = await db.query(
    `SELECT ${COLUMNAS} FROM usuarios u LEFT JOIN roles r ON r.id_roles = u.ctipousuario ORDER BY u.cusuario`);
  res.json(filas);
};

controller.edit = async (req, res) => {
  res.json(await buscar(req.params.id));
};

controller.save = async (req, res) => {
  const datos = validar(esquema, req.body);
  verificarClave(datos.clave);
  await verificarRol(datos.ctipousuario);
  const [existe] = await db.query('SELECT 1 FROM usuarios WHERE usuario = ?', [datos.usuario]);
  if (existe.length) throw new HttpError(409, 'Ese nombre de usuario ya está en uso.');

  datos.clave = await bcrypt.hash(datos.clave, 10);
  const [r] = await db.query('INSERT INTO usuarios SET ?', [datos]);
  res.status(201).json({ message: 'El usuario se creó correctamente.', id: r.insertId });
};

controller.update = async (req, res) => {
  const id = Number(req.params.id);
  const actual = await buscar(id);
  const datos = validar(esquema, req.body, { parcial: true });
  if (!Object.keys(datos).length) throw new HttpError(400, 'No se envió ningún campo para actualizar.');

  if (id === req.user.cusuario && (datos.estado === 'Inactivo' || (datos.ctipousuario && datos.ctipousuario !== actual.ctipousuario))) {
    throw new HttpError(400, 'No puedes desactivar ni cambiar el rol de tu propio usuario.');
  }
  if (datos.ctipousuario && datos.ctipousuario !== actual.ctipousuario) await verificarRol(datos.ctipousuario);
  if (datos.usuario && datos.usuario !== actual.usuario) {
    const [existe] = await db.query('SELECT 1 FROM usuarios WHERE usuario = ? AND cusuario <> ?', [datos.usuario, id]);
    if (existe.length) throw new HttpError(409, 'Ese nombre de usuario ya está en uso.');
  }
  if (datos.clave) {
    verificarClave(datos.clave);
    datos.clave = await bcrypt.hash(datos.clave, 10);
  }
  // Si cambian clave, rol o estado, se cierra su sesión activa.
  if (datos.clave || datos.estado === 'Inactivo' || datos.ctipousuario) datos.token_activo = null;

  await db.query('UPDATE usuarios SET ? WHERE cusuario = ?', [datos, id]);
  res.json({ message: 'El usuario se actualizó correctamente.' });
};

controller.delete = async (req, res) => {
  const id = Number(req.params.id);
  const actual = await buscar(id);
  if (id === req.user.cusuario) throw new HttpError(400, 'No puedes dar de baja tu propio usuario.');
  if (actual.estado === 'Inactivo') return res.json({ message: 'El usuario ya estaba dado de baja.' });
  await db.query("UPDATE usuarios SET estado = 'Inactivo', token_activo = NULL WHERE cusuario = ?", [id]);
  res.json({ message: 'El usuario se dio de baja correctamente.' });
};

module.exports = controller;
