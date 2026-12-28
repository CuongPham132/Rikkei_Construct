import mysql from 'mysql2/promise';
import { env } from '../../../src/config/env.js';

export async function getTestConnection() {
  const conn = await mysql.createConnection({
    ...env.db,
    allowPublicKeyRetrieval: true,
    charset: 'utf8mb4',
    timezone: 'Z',
  });

  await conn.query("SET time_zone = '+00:00'");
  return conn;
}
