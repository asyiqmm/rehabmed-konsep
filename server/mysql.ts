import fs from 'node:fs';
import path from 'node:path';
import mysql from 'mysql2/promise';

function loadEnvFile(): void {
  const envPath = path.resolve(process.cwd(), '.env');
  if (!fs.existsSync(envPath)) {
    return;
  }

  const lines = fs.readFileSync(envPath, 'utf-8').split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) {
      continue;
    }
    const eqIndex = line.indexOf('=');
    if (eqIndex <= 0) {
      continue;
    }
    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith("'") && value.endsWith("'") && value.length >= 2) ||
      (value.startsWith('"') && value.endsWith('"') && value.length >= 2)
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

loadEnvFile();

export const REHAB_RUANGAN_ID = process.env.REHAB_RUANGAN_ID?.trim() || '102020101';

let poolInstance: mysql.Pool | null = null;

export function getMysqlPool(): mysql.Pool {
  if (poolInstance) {
    return poolInstance;
  }

  const host = process.env.MASTER_DB_HOST || '127.0.0.1';
  const port = Number.parseInt(process.env.MASTER_DB_PORT || '3306', 10) || 3306;
  const database = process.env.MASTER_DB_DATABASE || 'master';
  const user = process.env.MASTER_DB_USERNAME || '';
  const password = process.env.MASTER_DB_PASSWORD || '';

  poolInstance = mysql.createPool({
    host,
    port,
    database,
    user,
    password,
    dateStrings: true,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    connectTimeout: 5000,
  });

  return poolInstance;
}

export async function pingDatabase(): Promise<void> {
  const pool = getMysqlPool();
  await pool.query('SELECT 1');
}
