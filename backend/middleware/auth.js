const jwt = require('jsonwebtoken');
const db = require('../connection/connection');
const { HttpError } = require('./errores');

const ROLES = { ADMIN: 1, PROF_GUIA: 2 };

// Verifica el token JWT en el header "Authorization: Bearer <token>".
// Además revisa que sea la sesión activa guardada en la base de datos,
// así un "Cerrar sesión" invalida el token de verdad.
async function verificarToken(req, res, next) {
  const header = req.headers.authorization || '';
  const [tipo, token] = header.split(' ');
  if (tipo !== 'Bearer' || !token) {
    return next(new HttpError(401, 'Debes iniciar sesión.'));
  }

  let datos;
  try {
    datos = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    const msg = err.name === 'TokenExpiredError'
      ? 'Tu sesión expiró. Inicia sesión de nuevo.'
      : 'Sesión inválida. Inicia sesión de nuevo.';
    return next(new HttpError(401, msg));
  }

  try {
    const [filas] = await db.query(
      'SELECT cusuario, usuario, ctipousuario, estado, token_activo FROM usuarios WHERE cusuario = ?',
      [datos.cusuario]
    );
    const user = filas[0];
    if (!user || user.estado !== 'Activo') {
      return next(new HttpError(401, 'Tu usuario ya no está activo.'));
    }
    if (user.token_activo !== token) {
      return next(new HttpError(401, 'Tu sesión se cerró o se inició en otro equipo. Inicia sesión de nuevo.'));
    }
    req.user = { cusuario: user.cusuario, usuario: user.usuario, ctipousuario: Number(user.ctipousuario) };
    req.token = token;
    next();
  } catch (err) {
    next(err);
  }
}

// Permite el acceso solo a los roles indicados. Ej: permitir(ROLES.ADMIN)
function permitir(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.ctipousuario)) {
      return next(new HttpError(403, 'No tienes permiso para realizar esta acción.'));
    }
    next();
  };
}

module.exports = { verificarToken, permitir, ROLES };
