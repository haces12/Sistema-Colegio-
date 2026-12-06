const { HttpError } = require('../middleware/errores');

const ESTADOS = ['Activo', 'Inactivo'];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TELEFONO = /^[0-9+\-\s()]{7,15}$/;
const FECHA = /^\d{4}-\d{2}-\d{2}$/;

// Normaliza un valor según su tipo. Devuelve { valor } o { error }.
function convertir(nombre, regla, crudo) {
  const etiqueta = regla.etiqueta || nombre;
  let v = typeof crudo === 'string' ? crudo.trim() : crudo;

  if (v === '' || v === undefined || v === null) {
    if (regla.requerido) return { error: `${etiqueta} es obligatorio.` };
    if (regla.porDefecto !== undefined) return { valor: regla.porDefecto };
    return { valor: null };
  }

  switch (regla.tipo) {
    case 'texto': {
      v = String(v);
      if (regla.max && v.length > regla.max) return { error: `${etiqueta} admite máximo ${regla.max} caracteres.` };
      if (regla.formato === 'email' && !EMAIL.test(v)) return { error: `${etiqueta} no es un correo válido.` };
      if (regla.formato === 'telefono' && !TELEFONO.test(v)) return { error: `${etiqueta} no es un teléfono válido.` };
      return { valor: v };
    }
    case 'entero': {
      const n = Number(v);
      if (!Number.isInteger(n)) return { error: `${etiqueta} debe ser un número entero.` };
      if (regla.min !== undefined && n < regla.min) return { error: `${etiqueta} debe ser mayor o igual a ${regla.min}.` };
      if (regla.max !== undefined && n > regla.max) return { error: `${etiqueta} debe ser menor o igual a ${regla.max}.` };
      return { valor: n };
    }
    case 'decimal': {
      const n = Number(v);
      if (!Number.isFinite(n)) return { error: `${etiqueta} debe ser un número.` };
      if (regla.min !== undefined && n < regla.min) return { error: `${etiqueta} debe ser mayor o igual a ${regla.min}.` };
      return { valor: Math.round(n * 100) / 100 };
    }
    case 'fecha': {
      const s = String(v).slice(0, 10);
      if (!FECHA.test(s) || Number.isNaN(Date.parse(s))) return { error: `${etiqueta} no es una fecha válida (AAAA-MM-DD).` };
      return { valor: s };
    }
    case 'hora': {
      // Acepta "8:00", "08:00" o "08:00:00" y guarda "08:00:00"
      const m = String(v).match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
      if (!m || Number(m[1]) > 23 || Number(m[2]) > 59) return { error: `${etiqueta} no es una hora válida (HH:MM).` };
      return { valor: `${m[1].padStart(2, '0')}:${m[2]}:00` };
    }
    case 'lista': {
      // Varias opciones: acepta ["Lunes","Martes"] o "Lunes,Martes". Guarda "Lunes,Martes" en orden oficial.
      const originales = (Array.isArray(v) ? v : String(v).split(','))
        .map(x => String(x).trim()).filter(Boolean);
      const partes = originales.map(x => x.toLowerCase());
      const invalidas = originales.filter(p => !regla.valores.some(o => o.toLowerCase() === p.toLowerCase()));
      if (invalidas.length) return { error: `${etiqueta}: valor no permitido "${invalidas[0]}".` };
      const elegidas = regla.valores.filter(o => partes.includes(o.toLowerCase()));
      if (!elegidas.length) {
        if (regla.requerido) return { error: `${etiqueta} es obligatorio.` };
        return { valor: null };
      }
      return { valor: elegidas.join(',') };
    }
    case 'opcion': {
      // Acepta mayúsculas/minúsculas distintas y guarda la forma oficial.
      const encontrado = regla.valores.find(o => o.toLowerCase() === String(v).toLowerCase());
      if (!encontrado) return { error: `${etiqueta} debe ser uno de: ${regla.valores.join(', ')}.` };
      return { valor: encontrado };
    }
    default:
      return { valor: v };
  }
}

/**
 * Valida el body contra el esquema y devuelve SOLO los campos permitidos.
 * - parcial=false (crear): todos los campos requeridos deben venir.
 * - parcial=true (actualizar): solo se validan los campos que vienen.
 */
function validar(esquema, body, { parcial = false, excluir = [] } = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new HttpError(400, 'Datos inválidos.');
  }
  const datos = {};
  const errores = [];

  for (const [nombre, regla] of Object.entries(esquema)) {
    if (excluir.includes(nombre)) continue;
    const viene = Object.prototype.hasOwnProperty.call(body, nombre);
    if (parcial && !viene) continue;
    if (!viene && !regla.requerido) {
      if (regla.porDefecto !== undefined) datos[nombre] = regla.porDefecto;
      continue;
    }
    const r = convertir(nombre, regla, body[nombre]);
    if (r.error) errores.push(r.error);
    else datos[nombre] = r.valor;
  }

  if (errores.length) {
    throw new HttpError(400, errores[0], errores);
  }
  return datos;
}

const campoEstado = { tipo: 'opcion', valores: ESTADOS, etiqueta: 'Estado', porDefecto: 'Activo' };

module.exports = { validar, campoEstado, ESTADOS };
