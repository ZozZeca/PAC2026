// Conexão com o MySQL: um "pool" que reaproveita até 10 conexões.
// Os dados (servidor, usuário, senha...) vêm das variáveis de ambiente (.env ou Azure).
const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'marcia_confeitaria',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  // datas chegam como texto "AAAA-MM-DD" (evita conversão de fuso horário)
  dateStrings: true,
  // No Azure o MySQL exige conexão criptografada (SSL). No computador local não precisa.
  ssl: process.env.DB_SSL === 'true' ? {} : undefined
});

module.exports = pool;
