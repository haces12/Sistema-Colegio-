const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const db = require('../connection/connection');
const { HttpError } = require('../middleware/errores');
const { verificarToken } = require('../middleware/auth');

const router = express.Router();
const CREDENCIALES_INVALIDAS = 'Usuario o contraseña incorrectos.';

const esHash = clave => typeof clave === 'string' && /^\$2[aby]\$/.test(clave);

router.post('/login', async (req, res) => {
  const usuario = String(req.body?.usuario || '').trim();
  const clave = String(req.body?.clave || '');
  if (!usuario || !clave) throw new HttpError(400, 'Escribe tu usuario y contraseña.');

  const [filas] = await db.query('SELECT * FROM usuarios WHERE usuario = ?', [usuario]);
  const user = filas[0];
  if (!user || user.estado !== 'Activo') throw new HttpError(401, CREDENCIALES_INVALIDAS);

  let valida;
  if (esHash(user.clave)) {
    valida = await bcrypt.compare(clave, user.clave);
  } else {
    // Clave antigua guardada en texto plano: se compara y se convierte a hash.
    valida = clave === user.clave;
    if (valida) {
      await db.query('UPDATE usuarios SET clave = ? WHERE cusuario = ?', [await bcrypt.hash(clave, 10), user.cusuario]);
    }
  }
  if (!valida) throw new HttpError(401, CREDENCIALES_INVALIDAS);

  const token = jwt.sign(
    { cusuario: user.cusuario, ctipousuario: user.ctipousuario },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES || '8h' }
  );
  // Se guarda como la sesión activa: un nuevo login reemplaza al anterior
  // (ya no queda bloqueado si alguien cerró el navegador sin salir).
  await db.query('UPDATE usuarios SET token_activo = ? WHERE cusuario = ?', [token, user.cusuario]);

  res.json({
    token,
    user: { cusuario: user.cusuario, usuario: user.usuario, ctipousuario: user.ctipousuario }
  });
});

router.post('/logout', verificarToken, async (req, res) => {
  await db.query('UPDATE usuarios SET token_activo = NULL WHERE cusuario = ?', [req.user.cusuario]);
  res.json({ message: 'Sesión cerrada.' });
});

// Cualquier usuario puede cambiar su propia contraseña
router.post('/cambiar-clave', verificarToken, async (req, res) => {
  const actual = String(req.body?.actual || '');
  const nueva = String(req.body?.nueva || '');
  if (!actual || !nueva) throw new HttpError(400, 'Escribe tu contraseña actual y la nueva.');
  if (nueva.length < 6) throw new HttpError(400, 'La nueva contraseña debe tener al menos 6 caracteres.');
  if (nueva.length > 72) throw new HttpError(400, 'La nueva contraseña es demasiado larga.');
  if (nueva === actual) throw new HttpError(400, 'La nueva contraseña debe ser diferente a la actual.');

  const [filas] = await db.query('SELECT clave FROM usuarios WHERE cusuario = ?', [req.user.cusuario]);
  const guardada = filas[0]?.clave;
  const correcta = esHash(guardada) ? await bcrypt.compare(actual, guardada) : actual === guardada;
  if (!correcta) throw new HttpError(400, 'La contraseña actual no es correcta.');

  await db.query('UPDATE usuarios SET clave = ? WHERE cusuario = ?', [await bcrypt.hash(nueva, 10), req.user.cusuario]);
  res.json({ message: 'Tu contraseña se cambió correctamente.' });
});

router.get('/me', verificarToken, (req, res) => {
  res.json({ user: req.user });
});

module.exports = router;
