const db = require('../connection/connection');
const { HttpError } = require('../middleware/errores');
const { validar } = require('./validar');

const mayuscula = s => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * Crea los 5 controladores (list, edit, save, update, delete) de una tabla.
 *
 * config = {
 *   tabla, pk, pkAuto,          // nombre de la tabla y su llave primaria
 *   nombre: 'el profesor',      // para los mensajes
 *   esquema,                    // reglas de validación por campo
 *   referencias: { campo: { tabla, pk, nombre } }   // padres (llaves foráneas)
 *   dependientes: [{ tabla, fk, nombre }]           // hijos que impiden la baja
 *   unicoActivo: { campos: [...], mensaje }         // no repetir entre registros activos
 *   listaSql                                        // SELECT personalizado (opcional)
 * }
 */
function crearCrud(config) {
  const {
    tabla, pk, pkAuto = true, nombre, esquema,
    referencias = {}, dependientes = [], unicoActivo, listaSql
  } = config;

  async function buscar(id) {
    const [filas] = await db.query('SELECT * FROM ?? WHERE ?? = ?', [tabla, pk, id]);
    if (!filas.length) throw new HttpError(404, `${mayuscula(nombre)} no existe.`);
    return filas[0];
  }

  // El registro padre debe existir y estar Activo.
  async function verificarReferencias(datos, actual = {}) {
    for (const [campo, ref] of Object.entries(referencias)) {
      if (!(campo in datos) || datos[campo] === null) continue;
      if (String(datos[campo]) === String(actual[campo])) continue; // no cambió
      const [filas] = await db.query('SELECT estado FROM ?? WHERE ?? = ?', [ref.tabla, ref.pk, datos[campo]]);
      if (!filas.length) throw new HttpError(400, `${mayuscula(ref.nombre)} seleccionado no existe.`);
      if (filas[0].estado !== 'Activo') {
        throw new HttpError(400, `${mayuscula(ref.nombre)} seleccionado está inactivo. Elige uno activo.`);
      }
    }
  }

  // No se puede dar de baja si hay registros activos que dependen de este.
  async function verificarDependientes(id) {
    const encontrados = [];
    for (const dep of dependientes) {
      const [filas] = await db.query(
        "SELECT COUNT(*) AS total FROM ?? WHERE ?? = ? AND estado = 'Activo'",
        [dep.tabla, dep.fk, id]
      );
      const total = Number(filas[0].total);
      if (total > 0) encontrados.push(`${total} ${dep.nombre}`);
    }
    if (encontrados.length) {
      throw new HttpError(409,
        `No se puede dar de baja ${nombre} porque tiene registros activos asociados: ` +
        `${encontrados.join(' y ')}. Primero reasígnalos o dalos de baja.`);
    }
  }

  async function verificarUnico(datos, idActual) {
    if (!unicoActivo || datos.estado !== 'Activo') return;
    const condiciones = unicoActivo.campos.map(() => '?? = ?').join(' AND ');
    const valores = unicoActivo.campos.flatMap(c => [c, datos[c]]);
    let sql = `SELECT COUNT(*) AS total FROM ?? WHERE ${condiciones} AND estado = 'Activo'`;
    const params = [tabla, ...valores];
    if (idActual !== undefined) { sql += ' AND ?? <> ?'; params.push(pk, idActual); }
    const [filas] = await db.query(sql, params);
    if (Number(filas[0].total) > 0) throw new HttpError(409, unicoActivo.mensaje);
  }

  return {
    list: async (req, res) => {
      const [filas] = await db.query(listaSql || `SELECT * FROM ?? ORDER BY ??`, listaSql ? [] : [tabla, pk]);
      res.json(filas);
    },

    edit: async (req, res) => {
      res.json(await buscar(req.params.id));
    },

    save: async (req, res) => {
      const datos = validar(esquema, req.body);
      if (!pkAuto) {
        const [filas] = await db.query('SELECT 1 FROM ?? WHERE ?? = ?', [tabla, pk, datos[pk]]);
        if (filas.length) throw new HttpError(409, `Ya existe ${nombre} con ese código.`);
      }
      await verificarReferencias(datos);
      await verificarUnico(datos);
      const [r] = await db.query('INSERT INTO ?? SET ?', [tabla, datos]);
      res.status(201).json({
        message: `${mayuscula(nombre)} se guardó correctamente.`,
        id: pkAuto ? r.insertId : datos[pk]
      });
    },

    update: async (req, res) => {
      const actual = await buscar(req.params.id);
      const datos = validar(esquema, req.body, { parcial: true, excluir: [pk] });
      if (!Object.keys(datos).length) throw new HttpError(400, 'No se envió ningún campo para actualizar.');

      if (datos.estado === 'Inactivo' && actual.estado !== 'Inactivo') {
        await verificarDependientes(req.params.id);
      }
      await verificarReferencias(datos, actual);
      await verificarUnico({ ...actual, ...datos }, req.params.id);

      await db.query('UPDATE ?? SET ? WHERE ?? = ?', [tabla, datos, pk, req.params.id]);
      res.json({ message: `${mayuscula(nombre)} se actualizó correctamente.` });
    },

    delete: async (req, res) => {
      const actual = await buscar(req.params.id);
      if (actual.estado === 'Inactivo') {
        return res.json({ message: `${mayuscula(nombre)} ya estaba dado de baja.` });
      }
      await verificarDependientes(req.params.id);
      await db.query("UPDATE ?? SET estado = 'Inactivo' WHERE ?? = ?", [tabla, pk, req.params.id]);
      res.json({ message: `${mayuscula(nombre)} se dio de baja correctamente.` });
    }
  };
}

module.exports = { crearCrud };
