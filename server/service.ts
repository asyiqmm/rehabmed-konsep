import { getDb } from './db.js';
import { getTodayIso } from './seed.js';
import {
  evaluatePeriodFlag,
  FLAG_META,
  type AttendanceStatus,
  type FlagLevel,
  type FlagSummaryCounts,
  type PatientDetailResponse,
  type PatientSummaryRow,
  type PatientsListResponse,
  type PeriodDetail,
  type PeriodStatus,
  type VisitItem,
} from '../shared/rules.js';

interface RawLatestPeriodRow {
  patient_id: number;
  norm: string;
  name: string;
  gender: 'L' | 'P';
  insurance_type: string;
  primary_diagnosis: string;
  period_id: number;
  period_number: number;
  start_date: string;
  end_date: string;
  period_status: PeriodStatus;
  present_count: number;
  total_visits_recorded: number;
}

export type SortField = 'priority' | 'norm' | 'name' | 'kunjunganKe' | 'periodeKe' | 'tglAwal' | 'tglAkhir';
export type SortDirection = 'asc' | 'desc';

function computeSummaryRows(
  referenceDate: string,
  periodFilter: number | 'all' = 'all'
): {
  allRows: Omit<PatientSummaryRow, 'no'>[];
  availablePeriods: number[];
  visitsToday: number;
} {
  const db = getDb();

  const availablePeriods = (
    db.prepare(`SELECT DISTINCT period_number FROM periods ORDER BY period_number ASC`).all() as Array<{
      period_number: number;
    }>
  ).map((r) => r.period_number);

  const sql =
    periodFilter === 'all'
      ? `
      WITH ranked_periods AS (
        SELECT
          p.id AS patient_id,
          p.norm,
          p.name,
          p.gender,
          p.insurance_type,
          p.primary_diagnosis,
          per.id AS period_id,
          per.period_number,
          per.start_date,
          per.end_date,
          per.status AS period_status,
          ROW_NUMBER() OVER (
            PARTITION BY p.id
            ORDER BY CASE WHEN per.status = 'active' THEN 0 ELSE 1 END, per.period_number DESC
          ) AS rn
        FROM patients p
        JOIN periods per ON per.patient_id = p.id
      )
      SELECT
        rp.patient_id,
        rp.norm,
        rp.name,
        rp.gender,
        rp.insurance_type,
        rp.primary_diagnosis,
        rp.period_id,
        rp.period_number,
        rp.start_date,
        rp.end_date,
        rp.period_status,
        COALESCE(SUM(CASE WHEN v.attendance_status = 'present' THEN 1 ELSE 0 END), 0) AS present_count,
        COUNT(v.id) AS total_visits_recorded
      FROM ranked_periods rp
      LEFT JOIN visits v ON v.period_id = rp.period_id
      WHERE rp.rn = 1
      GROUP BY rp.patient_id, rp.period_id
      `
      : `
      SELECT
        p.id AS patient_id,
        p.norm,
        p.name,
        p.gender,
        p.insurance_type,
        p.primary_diagnosis,
        per.id AS period_id,
        per.period_number,
        per.start_date,
        per.end_date,
        per.status AS period_status,
        COALESCE(SUM(CASE WHEN v.attendance_status = 'present' THEN 1 ELSE 0 END), 0) AS present_count,
        COUNT(v.id) AS total_visits_recorded
      FROM patients p
      JOIN periods per ON per.patient_id = p.id
      LEFT JOIN visits v ON v.period_id = per.id
      WHERE per.period_number = ?
      GROUP BY p.id, per.id
      `;

  const rawRows = (
    periodFilter === 'all' ? db.prepare(sql).all() : db.prepare(sql).all(periodFilter)
  ) as RawLatestPeriodRow[];

  const visitsTodayRow = db
    .prepare(`SELECT COUNT(*) AS total FROM visits WHERE visit_date = ? AND attendance_status = 'present'`)
    .get(referenceDate) as { total: number };

  const allRows: Omit<PatientSummaryRow, 'no'>[] = rawRows.map((row) => {
    const flag = evaluatePeriodFlag({
      kunjunganKe: row.present_count,
      periodeKe: row.period_number,
      startDate: row.start_date,
      endDate: row.end_date,
      status: row.period_status,
      referenceDate,
    });

    return {
      patientId: row.patient_id,
      norm: row.norm,
      name: row.name,
      gender: row.gender,
      insuranceType: row.insurance_type,
      primaryDiagnosis: row.primary_diagnosis,
      kunjunganKe: row.present_count,
      periodeKe: row.period_number,
      tglAwal: row.start_date,
      tglAkhir: row.end_date,
      periodStatus: row.period_status,
      totalVisitsRecorded: row.total_visits_recorded,
      flag,
    };
  });

  return { allRows, availablePeriods, visitsToday: visitsTodayRow.total };
}

function applyScopeFilters(
  allRows: Omit<PatientSummaryRow, 'no'>[],
  options: {
    search?: string;
    dateFrom?: string;
    dateTo?: string;
  }
): Omit<PatientSummaryRow, 'no'>[] {
  const q = (options.search ?? '').trim().toLowerCase();
  const dateFrom = (options.dateFrom ?? '').trim();
  const dateTo = (options.dateTo ?? '').trim();

  return allRows.filter((row) => {
    if (dateFrom && row.tglAkhir < dateFrom) {
      return false;
    }
    if (dateTo && row.tglAwal > dateTo) {
      return false;
    }
    if (!q) {
      return true;
    }
    return (
      row.norm.toLowerCase().includes(q) ||
      row.name.toLowerCase().includes(q) ||
      row.primaryDiagnosis.toLowerCase().includes(q)
    );
  });
}

function countByFlag(
  scopedRows: Omit<PatientSummaryRow, 'no'>[],
  referenceDate: string,
  availablePeriods: number[],
  visitsToday: number
): FlagSummaryCounts {
  const counts: FlagSummaryCounts = {
    totalPatients: scopedRows.length,
    overdue: 0,
    cycle_limit: 0,
    mid_eval: 0,
    safe: 0,
    totalVisitsToday: visitsToday,
    referenceDate,
    availablePeriods,
  };

  for (const row of scopedRows) {
    counts[row.flag.level] += 1;
  }

  return counts;
}

function filterFlagAndSortRows(
  scopedRows: Omit<PatientSummaryRow, 'no'>[],
  options: {
    flagFilter?: FlagLevel | 'all';
    sortBy?: SortField;
    sortDir?: SortDirection;
  }
): Omit<PatientSummaryRow, 'no'>[] {
  const flagFilter = options.flagFilter ?? 'all';
  const sortBy = options.sortBy ?? 'priority';
  const sortDir = options.sortDir ?? 'asc';
  const dirMul = sortDir === 'desc' ? -1 : 1;

  const filtered =
    flagFilter === 'all' ? [...scopedRows] : scopedRows.filter((row) => row.flag.level === flagFilter);

  filtered.sort((a, b) => {
    if (sortBy === 'priority') {
      const orderDiff = FLAG_META[a.flag.level].order - FLAG_META[b.flag.level].order;
      if (orderDiff !== 0) return orderDiff * dirMul;
      const kDiff = b.kunjunganKe - a.kunjunganKe;
      if (kDiff !== 0) return kDiff;
      return a.norm.localeCompare(b.norm);
    }
    if (sortBy === 'norm') return a.norm.localeCompare(b.norm) * dirMul;
    if (sortBy === 'name') return a.name.localeCompare(b.name) * dirMul;
    if (sortBy === 'kunjunganKe') return (a.kunjunganKe - b.kunjunganKe) * dirMul;
    if (sortBy === 'periodeKe') return (a.periodeKe - b.periodeKe) * dirMul;
    if (sortBy === 'tglAwal') return a.tglAwal.localeCompare(b.tglAwal) * dirMul;
    if (sortBy === 'tglAkhir') return a.tglAkhir.localeCompare(b.tglAkhir) * dirMul;
    return 0;
  });

  return filtered;
}

export function listPatientsSummary(params: {
  search?: string;
  flag?: FlagLevel | 'all';
  period?: number | 'all';
  dateFrom?: string;
  dateTo?: string;
  sortBy?: SortField;
  sortDir?: SortDirection;
  page?: number;
  pageSize?: number;
}): PatientsListResponse {
  const referenceDate = getTodayIso();
  const { allRows, availablePeriods, visitsToday } = computeSummaryRows(referenceDate, params.period ?? 'all');
  const scoped = applyScopeFilters(allRows, {
    search: params.search,
    dateFrom: params.dateFrom,
    dateTo: params.dateTo,
  });
  const summary = countByFlag(scoped, referenceDate, availablePeriods, visitsToday);
  const sorted = filterFlagAndSortRows(scoped, {
    flagFilter: params.flag,
    sortBy: params.sortBy,
    sortDir: params.sortDir,
  });

  const pageSize = Math.min(100, Math.max(5, params.pageSize ?? 15));
  const total = sorted.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(totalPages, Math.max(1, params.page ?? 1));
  const offset = (page - 1) * pageSize;

  const rows: PatientSummaryRow[] = sorted.slice(offset, offset + pageSize).map((item, idx) => ({
    ...item,
    no: offset + idx + 1,
  }));

  return {
    rows,
    total,
    page,
    pageSize,
    totalPages,
    summary,
  };
}

export function getFlaggingReportRows(params: {
  search?: string;
  flag?: FlagLevel | 'all';
  period?: number | 'all';
  dateFrom?: string;
  dateTo?: string;
}): {
  rows: PatientSummaryRow[];
  summary: FlagSummaryCounts;
} {
  const referenceDate = getTodayIso();
  const { allRows, availablePeriods, visitsToday } = computeSummaryRows(referenceDate, params.period ?? 'all');
  const scoped = applyScopeFilters(allRows, {
    search: params.search,
    dateFrom: params.dateFrom,
    dateTo: params.dateTo,
  });
  const summary = countByFlag(scoped, referenceDate, availablePeriods, visitsToday);
  const sorted = filterFlagAndSortRows(scoped, {
    flagFilter: params.flag,
    sortBy: 'priority',
    sortDir: 'asc',
  });

  return {
    rows: sorted.map((item, idx) => ({ ...item, no: idx + 1 })),
    summary,
  };
}

export function getPatientDetailByNorm(norm: string): PatientDetailResponse | null {
  const db = getDb();
  const referenceDate = getTodayIso();

  const patient = db
    .prepare(
      `SELECT id, norm, name, birth_date, gender, insurance_type, primary_diagnosis
       FROM patients WHERE norm = ?`
    )
    .get(norm) as
    | {
        id: number;
        norm: string;
        name: string;
        birth_date: string | null;
        gender: 'L' | 'P';
        insurance_type: string;
        primary_diagnosis: string;
      }
    | undefined;

  if (!patient) {
    return null;
  }

  const periodsRaw = db
    .prepare(
      `SELECT id, period_number, start_date, end_date, status, notes
       FROM periods WHERE patient_id = ? ORDER BY period_number DESC`
    )
    .all(patient.id) as Array<{
    id: number;
    period_number: number;
    start_date: string;
    end_date: string;
    status: PeriodStatus;
    notes: string | null;
  }>;

  const selectVisits = db.prepare(
    `SELECT id, visit_date, registration_no, sep_no, attendance_status, therapy_summary, therapist_name
     FROM visits WHERE period_id = ? ORDER BY visit_date ASC, id ASC`
  );

  let totalPresentVisits = 0;

  const periods: PeriodDetail[] = periodsRaw.map((per) => {
    const visitsRaw = selectVisits.all(per.id) as Array<{
      id: number;
      visit_date: string;
      registration_no: string;
      sep_no: string | null;
      attendance_status: AttendanceStatus;
      therapy_summary: string;
      therapist_name: string;
    }>;

    let presentSeq = 0;
    let nonPresentCount = 0;

    const visits: VisitItem[] = visitsRaw.map((v) => {
      if (v.attendance_status === 'present') {
        presentSeq += 1;
      } else {
        nonPresentCount += 1;
      }
      return {
        id: v.id,
        visitDate: v.visit_date,
        registrationNo: v.registration_no,
        sepNo: v.sep_no,
        attendanceStatus: v.attendance_status,
        visitSequenceInPeriod: v.attendance_status === 'present' ? presentSeq : null,
        therapySummary: v.therapy_summary,
        therapistName: v.therapist_name,
      };
    });

    totalPresentVisits += presentSeq;

    const flag = evaluatePeriodFlag({
      kunjunganKe: presentSeq,
      periodeKe: per.period_number,
      startDate: per.start_date,
      endDate: per.end_date,
      status: per.status,
      referenceDate,
    });

    return {
      id: per.id,
      periodNumber: per.period_number,
      startDate: per.start_date,
      endDate: per.end_date,
      status: per.status,
      notes: per.notes,
      presentCount: presentSeq,
      nonPresentCount,
      flag,
      visits,
    };
  });

  const activePeriod = periods.find((p) => p.status === 'active') ?? periods[0];

  return {
    patient: {
      id: patient.id,
      norm: patient.norm,
      name: patient.name,
      birthDate: patient.birth_date,
      gender: patient.gender,
      insuranceType: patient.insurance_type,
      primaryDiagnosis: patient.primary_diagnosis,
    },
    summary: {
      totalPeriods: periods.length,
      totalPresentVisits,
      activePeriodNumber: activePeriod?.periodNumber ?? 1,
      activeFlag:
        activePeriod?.flag ??
        evaluatePeriodFlag({
          kunjunganKe: 0,
          periodeKe: 1,
          startDate: referenceDate,
          endDate: referenceDate,
          status: 'active',
          referenceDate,
        }),
    },
    periods,
  };
}

function csvCell(value: string | number): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replaceAll('"', '""')}"`;
  }
  return str;
}

export function buildFlaggingCsv(rows: PatientSummaryRow[]): string {
  const headers = [
    'No',
    'NORM',
    'Nama',
    'Kunjungan ke',
    'Periode ke',
    'Tgl Awal',
    'Tgl Akhir',
    'Hari Berjalan',
    'Status Flagging',
    'Pemicu Aturan',
  ];

  const lines = [headers.map(csvCell).join(',')];
  for (const row of rows) {
    lines.push(
      [
        row.no,
        row.norm,
        row.name,
        `K${row.kunjunganKe}`,
        `P${row.periodeKe}`,
        row.tglAwal,
        row.tglAkhir,
        `Hari ke-${row.flag.daysElapsed}`,
        row.flag.label,
        row.flag.trigger,
      ]
        .map(csvCell)
        .join(',')
    );
  }

  return `\uFEFF${lines.join('\r\n')}`;
}
