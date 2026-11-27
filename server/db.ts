import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';

const DATA_DIR = path.resolve(process.cwd(), 'data');
export const DB_PATH = path.join(DATA_DIR, 'rehabmed.sqlite');

let dbInstance: Database.Database | null = null;

export function getDb(): Database.Database {
  if (dbInstance) {
    return dbInstance;
  }

  fs.mkdirSync(DATA_DIR, { recursive: true });
  const db = new Database(DB_PATH);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  db.exec(`
    CREATE TABLE IF NOT EXISTS patients (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      norm TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      birth_date TEXT,
      gender TEXT NOT NULL CHECK(gender IN ('L', 'P')),
      insurance_type TEXT NOT NULL DEFAULT 'BPJS',
      primary_diagnosis TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS periods (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      patient_id INTEGER NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
      period_number INTEGER NOT NULL,
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('active', 'completed')) DEFAULT 'active',
      notes TEXT,
      UNIQUE(patient_id, period_number)
    );

    CREATE TABLE IF NOT EXISTS visits (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      period_id INTEGER NOT NULL REFERENCES periods(id) ON DELETE CASCADE,
      visit_date TEXT NOT NULL,
      registration_no TEXT NOT NULL,
      sep_no TEXT,
      attendance_status TEXT NOT NULL CHECK(attendance_status IN ('present', 'absent', 'rescheduled')) DEFAULT 'present',
      therapy_summary TEXT NOT NULL,
      therapist_name TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_patients_norm ON patients(norm);
    CREATE INDEX IF NOT EXISTS idx_patients_name ON patients(name);
    CREATE INDEX IF NOT EXISTS idx_periods_patient_number ON periods(patient_id, period_number);
    CREATE INDEX IF NOT EXISTS idx_visits_period_date ON visits(period_id, visit_date);
  `);

  dbInstance = db;
  return db;
}
