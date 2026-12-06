// Error con código HTTP y mensaje pensado para mostrarse al usuario.
class HttpError extends Error {
  constructor(status, message, detalles) {
    super(message);
    this.status = status;
    this.detalles = detalles;
  }
}

// Traduce los errores de MySQL más comunes a mensajes claros.
const ERRORES_MYSQL = {
  ER_DUP_ENTRY: [409, 'Ya existe un registro con esos datos (valor duplicado).'],
  ER_NO_REFERENCED_ROW_2: [400, 'El registro relacionado no existe.'],
  ER_ROW_IS_REFERENCED_2: [409, 'No se puede modificar: hay registros relacionados.'],
  ER_DATA_TOO_LONG: [400, 'Uno de los campos es demasiado largo.'],
  ER_TRUNCATED_WRONG_VALUE: [400, 'Uno de los campos tiene un valor inválido.'],
  ER_TRUNCATED_WRONG_VALUE_FOR_FIELD: [400, 'Uno de los campos tiene un valor inválido.'],
  WARN_DATA_TRUNCATED: [400, 'Uno de los campos tiene un valor inválido.'],
  ER_BAD_NULL_ERROR: [400, 'Falta un campo obligatorio.'],
  ER_CHECK_CONSTRAINT_VIOLATED: [400, 'Uno de los campos no cumple las reglas permitidas.']
};

function noEncontrado(req, res) {
  res.status(404).json({ message: `Ruta no encontrada: ${req.method} ${req.originalUrl}` });
}

// eslint-disable-next-line no-unused-vars
function manejarErrores(err, req, res, next) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ message: err.message, ...(err.detalles ? { detalles: err.detalles } : {}) });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'El cuerpo de la petición no es JSON válido.' });
  }
  if (err.code && ERRORES_MYSQL[err.code]) {
    const [status, message] = ERRORES_MYSQL[err.code];
    return res.status(status).json({ message });
  }
  if (err.code === 'ECONNREFUSED' || err.code === 'ER_ACCESS_DENIED_ERROR') {
    console.error('Base de datos no disponible:', err.code);
    return res.status(503).json({ message: 'La base de datos no está disponible.' });
  }
  console.error(err);
  res.status(500).json({ message: 'Error interno del servidor.' });
}

module.exports = { HttpError, noEncontrado, manejarErrores };
