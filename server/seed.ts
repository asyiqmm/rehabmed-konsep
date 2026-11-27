import { getDb } from './db.js';
import type { AttendanceStatus, PeriodStatus } from '../shared/rules.js';

function addDays(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function getTodayIso(): string {
  // Menggunakan tanggal lokal host agar selaras dengan jam kerja RS
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

interface SeedVisit {
  offsetDays: number;
  status: AttendanceStatus;
  therapy: string;
  therapist: string;
}

interface SeedPeriod {
  periodNumber: number;
  startOffsetFromToday: number;
  status: PeriodStatus;
  notes: string;
  visits: SeedVisit[];
}

interface SeedPatient {
  norm: string;
  name: string;
  birthDate: string;
  gender: 'L' | 'P';
  insuranceType: string;
  diagnosis: string;
  periods: SeedPeriod[];
}

const THERAPISTS = [
  'Rina Kusuma, S.Ft',
  'Dimas Pratama, S.Ft',
  'Sari Wulandari, A.Md.Ft',
  'Hendra Wijaya, S.Ft',
];

const DIAGNOSES = [
  'Post Stroke Iskemik (Hemiparese Dextra)',
  'Low Back Pain (HNP Lumbal L4-L5)',
  'Osteoarthritis Genu Bilateral Grade III',
  'Frozen Shoulder Dextra (Adhesive Capsulitis)',
  'Post ORIF Fraktur Radius Distal Sinistra',
  'Bell Palsy Sinistra Fase Pemulihan',
  'Cervical Radiculopathy C5-C6',
  'Delayed Motor Development Pediatri',
  'Post Total Knee Replacement Dextra',
  'Carpal Tunnel Syndrome Bilateral',
];

const THERAPIES = [
  'IRR + TENS + Latihan Penguatan Ekstremitas',
  'Ultrasound Therapy + ROM Exercise Aktif',
  'MWD + Core Stability Exercise + Stretching',
  'Electrical Stimulation + Latihan Reedukasi Jalan',
  'Cold Pack + Mobilisasi Sendi Bertahap',
  'Latihan Keseimbangan + Gait Training',
];

const FIRST_NAMES_L = [
  'Budi', 'Ahmad', 'Slamet', 'Hendra', 'Agus', 'Wahyu', 'Rizky', 'Fajar',
  'Dedi', 'Eko', 'Yusuf', 'Teguh', 'Irfan', 'Bayu', 'Bagas', 'Kurniawan',
  'Mulyono', 'Taufik', 'Galih', 'Nugroho', 'Surya', 'Arif', 'Rama',
];

const FIRST_NAMES_P = [
  'Siti', 'Dewi', 'Sri', 'Rina', 'Lestari', 'Indah', 'Novi', 'Putri',
  'Ayu', 'Ratna', 'Maya', 'Wulan', 'Ani', 'Kartika', 'Fitri', 'Yuni',
  'Nur', 'Endang', 'Tari', 'Mega', 'Hani', 'Amalia', 'Diana',
];

const LAST_NAMES = [
  'Santoso', 'Wijaya', 'Hidayat', 'Prasetyo', 'Susanto', 'Ningsih', 'Rahayu',
  'Saputra', 'Kurnia', 'Handayani', 'Permana', 'Utami', 'Purnomo', 'Mahendra',
  'Anggraini', 'Setiawan', 'Mulyani', 'Hakim', 'Suryani', 'Gunawan',
];

function buildVisitSchedule(countPresent: number, includeNonPresent: boolean, maxSpanDays: number): SeedVisit[] {
  const visits: SeedVisit[] = [];
  const step = Math.max(1, Math.floor(maxSpanDays / Math.max(1, countPresent + (includeNonPresent ? 1 : 0))));
  let cursor = 0;

  for (let i = 0; i < countPresent; i++) {
    if (includeNonPresent && i === 2) {
      visits.push({
        offsetDays: Math.min(cursor, maxSpanDays),
        status: 'absent',
        therapy: 'Pasien berhalangan hadir (dijadwalkan ulang, kuota K tidak berkurang)',
        therapist: THERAPISTS[i % THERAPISTS.length],
      });
      cursor += Math.max(1, step - 1);
    }
    visits.push({
      offsetDays: Math.min(cursor, maxSpanDays),
      status: 'present',
      therapy: THERAPIES[(i + countPresent) % THERAPIES.length],
      therapist: THERAPISTS[i % THERAPISTS.length],
    });
    cursor += step;
  }
  return visits;
}

export function seedDatabase(forceReset = false): number {
  const db = getDb();
  const existing = db.prepare('SELECT COUNT(*) AS total FROM patients').get() as { total: number };
  if (!forceReset && existing.total > 0) {
    return existing.total;
  }

  const today = getTodayIso();

  const records: SeedPatient[] = [
    // Kasus spesifik termasuk nama panjang (edge case 60+ karakter), multi-periode, & 4 level flag
    {
      norm: '00-41-82-01',
      name: 'Tn. Budi Santoso',
      birthDate: '1968-05-14',
      gender: 'L',
      insuranceType: 'BPJS',
      diagnosis: DIAGNOSES[0],
      periods: [
        {
          periodNumber: 1,
          startOffsetFromToday: -56,
          status: 'completed',
          notes: 'Periode 1 selesai 8 kunjungan, lanjut Periode 2 atas indikasi Sp.KFR.',
          visits: buildVisitSchedule(8, true, 26),
        },
        {
          periodNumber: 2,
          startOffsetFromToday: -24,
          status: 'active',
          notes: 'Latihan ambulasi & penguatan ekstremitas kanan.',
          visits: buildVisitSchedule(6, false, 23),
        },
      ],
    },
    {
      norm: '00-41-82-02',
      name: 'Ny. Siti Rahayu Kusumawardhani Wijayakusuma Ningrum Hadiningrat',
      birthDate: '1974-09-21',
      gender: 'P',
      insuranceType: 'BPJS',
      diagnosis: DIAGNOSES[1],
      periods: [
        {
          periodNumber: 1,
          startOffsetFromToday: -34,
          status: 'active',
          notes: 'Melewati batas 30 hari kalender, belum ditutup.',
          visits: buildVisitSchedule(6, false, 29),
        },
      ],
    },
    {
      norm: '00-41-82-03',
      name: 'Tn. Ahmad Hidayat',
      birthDate: '1961-03-08',
      gender: 'L',
      insuranceType: 'BPJS',
      diagnosis: DIAGNOSES[2],
      periods: [
        {
          periodNumber: 1,
          startOffsetFromToday: -21,
          status: 'active',
          notes: 'Tercatat 9 kunjungan hadir dalam 1 periode (pelanggaran batas 8K).',
          visits: buildVisitSchedule(9, false, 20),
        },
      ],
    },
    {
      norm: '00-41-82-04',
      name: 'Ny. Dewi Lestari',
      birthDate: '1980-11-19',
      gender: 'P',
      insuranceType: 'BPJS',
      diagnosis: DIAGNOSES[3],
      periods: [
        {
          periodNumber: 1,
          startOffsetFromToday: -26,
          status: 'active',
          notes: 'Mencapai kunjungan ke-8 hari ini, siap evaluasi akhir.',
          visits: buildVisitSchedule(8, true, 26),
        },
      ],
    },
    {
      norm: '00-41-82-05',
      name: 'Tn. Hendra Prasetyo',
      birthDate: '1977-01-30',
      gender: 'L',
      insuranceType: 'BPJS',
      diagnosis: DIAGNOSES[4],
      periods: [
        {
          periodNumber: 1,
          startOffsetFromToday: -29,
          status: 'active',
          notes: 'Hari ke-30 kalender siklus berjalan.',
          visits: buildVisitSchedule(5, false, 27),
        },
      ],
    },
    {
      norm: '00-41-82-06',
      name: 'Nn. Putri Anggraini',
      birthDate: '1995-07-12',
      gender: 'P',
      insuranceType: 'UMUM',
      diagnosis: DIAGNOSES[5],
      periods: [
        {
          periodNumber: 1,
          startOffsetFromToday: -27,
          status: 'active',
          notes: 'Hari ke-28 berjalan (sisa 2 hari kalender).',
          visits: buildVisitSchedule(3, false, 24),
        },
      ],
    },
  ];

  // Generate 54 tambahan pasien sehingga total = 60 pasien untuk simulasi ratusan/ribuan & pagination
  const profiles: Array<{
    count: number;
    kVisits: number;
    startOffset: number;
    periodsCount: number;
    nonPresent: boolean;
  }> = [
    // Overdue > 30 hari
    { count: 6, kVisits: 7, startOffset: -33, periodsCount: 1, nonPresent: true },
    // Overdue > 8 kunjungan
    { count: 3, kVisits: 9, startOffset: -19, periodsCount: 2, nonPresent: false },
    // Batas Siklus K8
    { count: 8, kVisits: 8, startOffset: -23, periodsCount: 2, nonPresent: false },
    // Batas Siklus Hari ke-30
    { count: 4, kVisits: 6, startOffset: -29, periodsCount: 1, nonPresent: true },
    // Evaluasi Tengah K4-K7
    { count: 14, kVisits: 5, startOffset: -14, periodsCount: 1, nonPresent: false },
    // Evaluasi Tengah H25-H29
    { count: 5, kVisits: 3, startOffset: -26, periodsCount: 1, nonPresent: false },
    // Aman K1-K3
    { count: 14, kVisits: 2, startOffset: -6, periodsCount: 1, nonPresent: false },
  ];

  let idx = 7;
  for (const prof of profiles) {
    for (let j = 0; j < prof.count; j++) {
      const gender: 'L' | 'P' = idx % 2 === 0 ? 'P' : 'L';
      const firstList = gender === 'L' ? FIRST_NAMES_L : FIRST_NAMES_P;
      const prefix = gender === 'L' ? 'Tn.' : 'Ny.';
      const fullName = `${prefix} ${firstList[(idx * 3) % firstList.length]} ${LAST_NAMES[(idx * 5) % LAST_NAMES.length]}`;
      const norm = `00-41-${String(82 + Math.floor(idx / 10)).padStart(2, '0')}-${String(idx).padStart(2, '0')}`;

      const periods: SeedPeriod[] = [];
      if (prof.periodsCount > 1) {
        periods.push({
          periodNumber: 1,
          startOffsetFromToday: prof.startOffset - 32,
          status: 'completed',
          notes: 'Periode 1 selesai 8 kunjungan.',
          visits: buildVisitSchedule(8, false, 27),
        });
      }

      const activePeriodNum = prof.periodsCount;
      const startOff = prof.startOffset - (j % 3);
      const maxSpan = Math.max(1, Math.min(28, Math.abs(startOff)));
      const kCount = prof.kVisits === 5 ? 4 + (j % 4) : prof.kVisits === 2 ? 1 + (j % 3) : prof.kVisits;

      periods.push({
        periodNumber: activePeriodNum,
        startOffsetFromToday: startOff,
        status: 'active',
        notes: 'Program rehabilitasi medik terpantau.',
        visits: buildVisitSchedule(kCount, prof.nonPresent, maxSpan),
      });

      records.push({
        norm,
        name: fullName,
        birthDate: `${1958 + (idx % 38)}-${String((idx % 12) + 1).padStart(2, '0')}-${String((idx % 27) + 1).padStart(2, '0')}`,
        gender,
        insuranceType: idx % 7 === 0 ? 'UMUM' : 'BPJS',
        diagnosis: DIAGNOSES[idx % DIAGNOSES.length],
        periods,
      });
      idx++;
    }
  }

  const insertPatient = db.prepare(`
    INSERT INTO patients (norm, name, birth_date, gender, insurance_type, primary_diagnosis)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  const insertPeriod = db.prepare(`
    INSERT INTO periods (patient_id, period_number, start_date, end_date, status, notes)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  const insertVisit = db.prepare(`
    INSERT INTO visits (period_id, visit_date, registration_no, sep_no, attendance_status, therapy_summary, therapist_name)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const runTx = db.transaction(() => {
    if (forceReset) {
      db.exec('DELETE FROM visits; DELETE FROM periods; DELETE FROM patients;');
    }

    let regSeq = 1;
    for (const p of records) {
      const pRes = insertPatient.run(
        p.norm,
        p.name,
        p.birthDate,
        p.gender,
        p.insuranceType,
        p.diagnosis
      );
      const patientId = Number(pRes.lastInsertRowid);

      for (const per of p.periods) {
        const startDate = addDays(today, per.startOffsetFromToday);
        // 1 Periode = 30 hari kalender inklusif (Tgl Awal + 29 hari)
        const endDate = addDays(startDate, 29);
        const perRes = insertPeriod.run(
          patientId,
          per.periodNumber,
          startDate,
          endDate,
          per.status,
          per.notes
        );
        const periodId = Number(perRes.lastInsertRowid);

        for (const v of per.visits) {
          const visitDate = addDays(startDate, v.offsetDays);
          const dateCompact = visitDate.replaceAll('-', '').slice(2);
          const regNo = `${dateCompact}${String(regSeq).padStart(4, '0')}`;
          const sepNo =
            p.insuranceType === 'BPJS'
              ? `0123R001${dateCompact.slice(0, 4)}V${String(regSeq).padStart(6, '0')}`
              : null;
          insertVisit.run(
            periodId,
            visitDate,
            regNo,
            sepNo,
            v.status,
            v.therapy,
            v.therapist
          );
          regSeq++;
        }
      }
    }
  });

  runTx();
  return records.length;
}

if (import.meta.url === `file://${process.argv[1]?.replaceAll('\\', '/')}` || process.argv[1]?.endsWith('seed.ts')) {
  const count = seedDatabase(true);
  console.log(`Seeded ${count} patients into SQLite.`);
}
