const mysql = require('mysql2/promise');

// Un solo pool de conexiones para toda la aplicación.

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'colegio2',
  waitForConnections: true,
  connectionLimit: 10,
  dateStrings: true
});

async function probarConexion() {
  try {
    const conn = await pool.getConnection();
    conn.release();
    console.log('Database ok');
  } catch (err) {
    console.error('Error en db:', err.code, '-', err.message);
  }
}

module.exports = pool;
module.exports.probarConexion = probarConexion;
