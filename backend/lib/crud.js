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
 *   busqueda: "CONCAT_WS(' ', t.campo1, t.campo2)"  // texto donde se busca (?buscar=)
 *   orden: 't.campo'                                // orden del listado (por defecto la llave)
 *   validarExtra: async ({ datos, actual, final, id }) // reglas propias de la tabla;
 *                 puede completar campos en `datos` (ej. derivar el curso de la sección)
 * }
 */
function crearCrud(config) {
  const {
    tabla, pk, pkAuto = true, nombre, esquema,
    referencias = {}, dependientes = [], unicoActivo, listaSql, validarExtra,
    busqueda, orden
  } = config;

  async function buscar(id) {
    const [filas] = await db.query('SELECT * FROM ?? WHERE ?? = ?', [tabla, pk, id]);
    if (!filas.length) throw new HttpError(404, `${mayuscula(nombre)} no existe.`);
    return filas[0];
  }

  // El registro padre debe existir y estar Activo.
  // Si se reactiva un registro (Inactivo -> Activo) se revisan todos sus padres.
  async function verificarReferencias(datos, actual = {}, reactivando = false) {
    const valores = reactivando ? { ...actual, ...datos } : datos;
    for (const [campo, ref] of Object.entries(referencias)) {
      if (!(campo in valores) || valores[campo] === null) continue;
      if (!reactivando && String(valores[campo]) === String(actual[campo])) continue; // no cambió
      const [filas] = await db.query('SELECT estado FROM ?? WHERE ?? = ?', [ref.tabla, ref.pk, valores[campo]]);
      if (!filas.length) throw new HttpError(400, `${mayuscula(ref.nombre)} no existe.`);
      if (filas[0].estado !== 'Activo') {
        throw new HttpError(400, `No se puede asignar ${ref.nombre} porque está en estado Inactivo.`);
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
    /*
     * GET /recurso
     *   ?buscar=texto     filtra (cada palabra debe aparecer)
     *   ?estado=Activo    filtra por estado
     *   ?pagina=1&limite=10  -> responde { datos, total, pagina, limite, paginas }
     * Sin "pagina" responde el arreglo completo (lo usan las listas de los formularios).
     */
    list: async (req, res) => {
      const base = listaSql || `SELECT * FROM \`${tabla}\``;
      const where = [];
      const params = [];

      const estado = String(req.query.estado || '');
      if (['Activo', 'Inactivo'].includes(estado)) { where.push('t.estado = ?'); params.push(estado); }

      const terminos = String(req.query.buscar || '').trim().split(/\s+/).filter(Boolean).slice(0, 6);
      if (busqueda) {
        for (const termino of terminos) {
          where.push(`${busqueda} LIKE ?`);
          params.push(`%${termino.replace(/[\\%_]/g, '\\$&')}%`);
        }
      }

      const sqlWhere = where.length ? `WHERE ${where.join(' AND ')}` : '';
      const sqlOrden = `ORDER BY ${orden || `t.\`${pk}\``}`;

      if (req.query.pagina === undefined) {
        const [filas] = await db.query(`SELECT * FROM (${base}) AS t ${sqlWhere} ${sqlOrden}`, params);
        return res.json(filas);
      }

      const limite = Math.min(Math.max(parseInt(req.query.limite, 10) || 10, 1), 100);
      const [[{ total }]] = await db.query(`SELECT COUNT(*) AS total FROM (${base}) AS t ${sqlWhere}`, params);
      const paginas = Math.max(Math.ceil(Number(total) / limite), 1);
      const pagina = Math.min(Math.max(parseInt(req.query.pagina, 10) || 1, 1), paginas);
      const [datos] = await db.query(
        `SELECT * FROM (${base}) AS t ${sqlWhere} ${sqlOrden} LIMIT ? OFFSET ?`,
        [...params, limite, (pagina - 1) * limite]
      );
      res.json({ datos, total: Number(total), pagina, limite, paginas });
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
      if (validarExtra) await validarExtra({ datos, actual: null, final: datos, id: null });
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
      const reactivando = datos.estado === 'Activo' && actual.estado === 'Inactivo';
      await verificarReferencias(datos, actual, reactivando);
      if (validarExtra) {
        await validarExtra({ datos, actual, final: { ...actual, ...datos }, id: req.params.id });
      }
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
