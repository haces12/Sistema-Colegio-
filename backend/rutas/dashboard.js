const express = require('express');
const db = require('../connection/connection');
const { permitir, ROLES } = require('../middleware/auth');

const router = express.Router();
const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

// GET /dashboard -> todas las estadísticas en una sola petición.
// Los montos de dinero solo se envían al administrador.
router.get('/', permitir(ROLES.ADMIN, ROLES.PROF_GUIA), async (req, res) => {
  const esAdmin = req.user.ctipousuario === ROLES.ADMIN;

  const conteo = tabla => `(SELECT COUNT(*) FROM ${tabla} WHERE estado = 'Activo') AS ${tabla}`;
  const [[totales]] = await db.query(`SELECT
      ${['estudiante', 'matricula', 'clase', 'curso', 'profesor', 'empleado', 'seccion', 'aula'].map(conteo).join(',\n      ')}`);

  const [porCurso] = await db.query(`
    SELECT c.cod_cur, c.nom_cur, COUNT(m.id_mat) AS total
    FROM curso c
    LEFT JOIN matricula m ON m.cod_cur = c.cod_cur AND m.estado = 'Activo'
    WHERE c.estado = 'Activo'
    GROUP BY c.cod_cur, c.nom_cur
    ORDER BY total DESC, c.nom_cur`);

  const [ocupacion] = await db.query(`
    SELECT s.cod_sec, c.nom_cur, s.cupomax_sec AS cupo, COUNT(m.id_mat) AS inscritos
    FROM seccion s
    LEFT JOIN curso c ON c.cod_cur = s.cod_cur
    LEFT JOIN matricula m ON m.cod_sec = s.cod_sec AND m.estado = 'Activo'
    WHERE s.estado = 'Activo'
    GROUP BY s.cod_sec, c.nom_cur, s.cupomax_sec
    ORDER BY COUNT(m.id_mat) / NULLIF(s.cupomax_sec, 0) DESC, s.cod_sec`);

  // Últimos 12 meses (incluido el actual)
  const [porMes] = await db.query(`
    SELECT DATE_FORMAT(fecha_mat, '%Y-%m') AS mes, COUNT(*) AS total
    FROM matricula
    WHERE estado = 'Activo'
      AND fecha_mat >= DATE_FORMAT(DATE_SUB(CURDATE(), INTERVAL 11 MONTH), '%Y-%m-01')
    GROUP BY mes
    ORDER BY mes`);

  const [[dias]] = await db.query(`
    SELECT ${DIAS.map((d, i) => `SUM(FIND_IN_SET(?, dias) > 0) AS d${i}`).join(', ')}
    FROM clase WHERE estado = 'Activo'`, DIAS);
  const clasesPorDia = DIAS.map((dia, i) => ({ dia, total: Number(dias[`d${i}`] || 0) }));

  let pagos = null;
  if (esAdmin) {
    const [filas] = await db.query(`
      SELECT estado_mat, COUNT(*) AS cantidad, COALESCE(SUM(costo_mat), 0) AS monto
      FROM matricula WHERE estado = 'Activo'
      GROUP BY estado_mat`);
    pagos = ['Pagada', 'Pendiente'].map(e => {
      const f = filas.find(x => x.estado_mat === e) || {};
      return { estado: e, cantidad: Number(f.cantidad || 0), monto: Number(f.monto || 0) };
    });
  }

  const num = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Number(v)]));
  res.json({
    totales: num(totales),
    porCurso: porCurso.map(r => ({ ...r, total: Number(r.total) })),
    ocupacion: ocupacion.map(r => ({ ...r, cupo: Number(r.cupo), inscritos: Number(r.inscritos) })),
    porMes: porMes.map(r => ({ mes: r.mes, total: Number(r.total) })),
    clasesPorDia,
    pagos
  });
});

module.exports = router;
