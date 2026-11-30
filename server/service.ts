import type { RowDataPacket } from 'mysql2';
import { getMysqlPool, REHAB_RUANGAN_ID } from './mysql.js';
import {
  evaluatePeriodFlag,
  FLAG_META,
  WEEKLY_MAX_VISITS,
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

export type SortField = 'priority' | 'norm' | 'name' | 'kunjunganKe' | 'periodeKe' | 'tglAwal' | 'tglAkhir';
export type SortDirection = 'asc' | 'desc';

interface SummaryQueryRow extends RowDataPacket {
  patient_id: number;
  period_id: number;
  period_code: string;
  raw_nama: string;
  gelar_depan: string | null;
  gelar_belakang: string | null;
  jenis_kelamin: number;
  insurance_type: string | null;
  diag_medis: string | null;
  diag_fungsional: string | null;
  diag_teks: string | null;
  cycle_number: number;
  episode_number: number;
  start_date: string;
  end_date_actual: string | null;
  max_sesi: number;
  period_status_num: number;
  reassessment_1: string | null;
  reassessment_2: string | null;
  kfr_has_ra1: number;
  kfr_has_ra2: number;
  present_count: number | string;
  total_visits_recorded: number | string;
  visit_week_tokens: string | null;
}

interface PatientQueryRow extends RowDataPacket {
  NORM: number;
  NAMA: string;
  GELAR_DEPAN: string | null;
  GELAR_BELAKANG: string | null;
  TANGGAL_LAHIR: string | null;
  JENIS_KELAMIN: number;
}

interface PeriodQueryRow extends RowDataPacket {
  id: number;
  nomor: string;
  cycle_number: number;
  kunjungan_awal: string;
  kunjungan_akhir: string | null;
  start_date: string;
  end_date_actual: string | null;
  max_sesi: number;
  status_num: number;
  diag_medis: string | null;
  diag_fungsional: string | null;
  diag_teks: string | null;
  target_terapi: string | null;
  catatan: string | null;
  dokter_nama: string | null;
  insurance_type: string | null;
  reassessment_1: string | null;
  reassessment_2: string | null;
}

interface VisitQueryRow extends RowDataPacket {
  kunjungan_nomor: string;
  visit_date: string;
  iso_week: string;
  registration_no: string;
  kunjungan_status: number;
  pendaftaran_status: number;
  sep_no: string | null;
  has_therapy_action: number;
  therapy_names: string | null;
  fallback_action_names: string | null;
  kfr_target: string | null;
  kfr_kesimpulan: string | null;
  kfr_hasil: string | null;
  kfr_reassessment: number | null;
  kfr_uji_fungsi: number | null;
  doctor_name: string | null;
  therapist_name: string | null;
  dpjp_name: string | null;
}

export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDays(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function formatNorm(norm: number | string): string {
  const digits = String(norm).replace(/\D/g, '').padStart(8, '0');
  return `${digits.slice(0, 2)}-${digits.slice(2, 4)}-${digits.slice(4, 6)}-${digits.slice(6, 8)}`;
}

function formatPersonName(nama: string, gelarDepan?: string | null, gelarBelakang?: string | null): string {
  const prefix = gelarDepan?.trim();
  const core = nama.trim();
  const suffix = gelarBelakang?.trim();
  const base = [prefix, core].filter(Boolean).join(' ');
  return suffix ? `${base}, ${suffix}` : base;
}

function cleanDiagnosis(...candidates: Array<string | null | undefined>): string {
  for (const raw of candidates) {
    if (!raw) continue;
    const parts = raw
      .split('+')
      .map((s) => s.trim())
      .filter((s) => s.length > 0 && s !== '-');
    if (parts.length === 0) continue;
    const unique: string[] = [];
    const seen = new Set<string>();
    for (const part of parts) {
      const key = part.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        unique.push(part);
      }
    }
    return unique.join(', ');
  }
  return '-';
}

function toIsoDateOnly(raw: string | null | undefined): string | null {
  if (!raw) return null;
  return raw.slice(0, 10);
}

function detectWeeklyWarningsFromTokens(rawTokens: string | null): string[] {
  if (!rawTokens) return [];
  const seenVisits = new Set<string>();
  const weekCounts = new Map<string, number>();

  for (const token of rawTokens.split(',')) {
    const [visitNo, weekKey] = token.split('@');
    if (!visitNo || !weekKey || seenVisits.has(visitNo)) continue;
    seenVisits.add(visitNo);
    weekCounts.set(weekKey, (weekCounts.get(weekKey) ?? 0) + 1);
  }

  const warnings: string[] = [];
  for (const [weekKey, count] of weekCounts.entries()) {
    if (count > WEEKLY_MAX_VISITS) {
      warnings.push(`Minggu ${weekKey}: ${count}x kunjungan (maks. ${WEEKLY_MAX_VISITS}x/minggu)`);
    }
  }
  return warnings.sort();
}

function detectWeeklyWarningsFromIsoWeeks(isoWeeks: string[]): string[] {
  const weekCounts = new Map<string, number>();
  for (const wk of isoWeeks) {
    if (!wk) continue;
    weekCounts.set(wk, (weekCounts.get(wk) ?? 0) + 1);
  }
  const warnings: string[] = [];
  for (const [weekKey, count] of weekCounts.entries()) {
    if (count > WEEKLY_MAX_VISITS) {
      warnings.push(`Minggu ${weekKey}: ${count}x kunjungan (maks. ${WEEKLY_MAX_VISITS}x/minggu)`);
    }
  }
  return warnings.sort();
}

interface SummaryCachePayload {
  allRows: Omit<PatientSummaryRow, 'no'>[];
  availablePeriods: number[];
  visitsToday: number;
}

const SUMMARY_CACHE_TTL_MS = 45_000;
const summaryCache = new Map<string, { expiresAt: number; data: SummaryCachePayload }>();
const inFlightSummary = new Map<string, Promise<SummaryCachePayload>>();

async function computeSummaryRows(
  referenceDate: string,
  periodFilter: number | 'all' = 'all',
  forceRefresh = false
): Promise<SummaryCachePayload> {
  const cacheKey = `${referenceDate}:${periodFilter}`;
  const now = Date.now();

  if (!forceRefresh) {
    const cached = summaryCache.get(cacheKey);
    if (cached && cached.expiresAt > now) {
      return cached.data;
    }
    const existingInFlight = inFlightSummary.get(cacheKey);
    if (existingInFlight) {
      return existingInFlight;
    }
  } else {
    summaryCache.delete(cacheKey);
    inFlightSummary.delete(cacheKey);
  }

  const job = fetchSummaryRowsFromDb(referenceDate, periodFilter)
    .then((data) => {
      summaryCache.set(cacheKey, { expiresAt: Date.now() + SUMMARY_CACHE_TTL_MS, data });
      return data;
    })
    .finally(() => {
      if (inFlightSummary.get(cacheKey) === job) {
        inFlightSummary.delete(cacheKey);
      }
    });

  inFlightSummary.set(cacheKey, job);
  return job;
}

async function fetchSummaryRowsFromDb(
  referenceDate: string,
  periodFilter: number | 'all' = 'all'
): Promise<SummaryCachePayload> {
  const pool = getMysqlPool();

  const [episodeRows] = await pool.query<Array<{ episode_number: number } & RowDataPacket>>(
    `WITH numbered AS (
       SELECT ROW_NUMBER() OVER (
         PARTITION BY NORM, SIKLUS
         ORDER BY TANGGAL_MULAI ASC, ID ASC
       ) AS episode_number
       FROM medicalrecord.periode_rehabilitasi
       WHERE STATUS IN (1, 2)
     )
     SELECT DISTINCT episode_number FROM numbered ORDER BY episode_number ASC`
  );
  const availablePeriods = episodeRows.map((r) => Number(r.episode_number));

  const [todayRows] = await pool.query<Array<{ total: number } & RowDataPacket>>(
    `SELECT COUNT(DISTINCT pk.NOMOR) AS total
     FROM pendaftaran.kunjungan pk
     JOIN pendaftaran.pendaftaran pp ON pp.NOMOR = pk.NOPEN
     WHERE pk.RUANGAN = ?
       AND pk.MASUK >= CONCAT(?, ' 00:00:00')
       AND pk.MASUK < DATE_ADD(?, INTERVAL 1 DAY)
       AND pk.STATUS <> 0
       AND pp.STATUS <> 0
       AND EXISTS (
         SELECT 1
         FROM layanan.tindakan_medis tm
         WHERE tm.KUNJUNGAN = pk.NOMOR
           AND tm.STATUS = 1
           AND tm.TINDAKAN <> 10000
       )`,
    [REHAB_RUANGAN_ID, referenceDate, referenceDate]
  );
  const visitsToday = Number(todayRows[0]?.total ?? 0);

  const filterClause = periodFilter === 'all' ? 'WHERE ranked.rn = 1' : 'WHERE ranked.episode_number = ?';
  const orderedParams =
    periodFilter === 'all' ? [REHAB_RUANGAN_ID] : [REHAB_RUANGAN_ID, periodFilter];

  const sql = `
    WITH ranked_periods AS (
      SELECT
        pr.ID AS period_id,
        pr.NOMOR AS period_code,
        pr.NORM,
        pr.KUNJUNGAN_AWAL,
        pr.TANGGAL_MULAI AS start_date,
        pr.TANGGAL_SELESAI AS end_date_actual,
        pr.SIKLUS AS cycle_number,
        ROW_NUMBER() OVER (
          PARTITION BY pr.NORM, pr.SIKLUS
          ORDER BY pr.TANGGAL_MULAI ASC, pr.ID ASC
        ) AS episode_number,
        pr.MAX_SESI AS max_sesi,
        pr.STATUS AS period_status_num,
        pr.REASSESMENT_1 AS reassessment_1,
        pr.REASSESMENT_2 AS reassessment_2,
        pr.DIAGNOSIS_MEDIS AS diag_medis,
        pr.DIAGNOSIS_FUNGSIONAL AS diag_fungsional,
        LEAD(pr.TANGGAL_MULAI) OVER (
          PARTITION BY pr.NORM
          ORDER BY pr.TANGGAL_MULAI ASC, pr.ID ASC
        ) AS next_start_date,
        ROW_NUMBER() OVER (
          PARTITION BY pr.NORM
          ORDER BY CASE WHEN pr.STATUS = 1 THEN 0 ELSE 1 END, pr.SIKLUS DESC, pr.ID DESC
        ) AS rn
      FROM medicalrecord.periode_rehabilitasi pr
      WHERE pr.STATUS IN (1, 2)
    )
    SELECT
      ranked.NORM AS patient_id,
      ranked.period_id,
      ranked.period_code,
      p.NAMA AS raw_nama,
      p.GELAR_DEPAN AS gelar_depan,
      p.GELAR_BELAKANG AS gelar_belakang,
      p.JENIS_KELAMIN AS jenis_kelamin,
      (
        SELECT rpj.DESKRIPSI
        FROM pendaftaran.kunjungan pka
        JOIN pendaftaran.penjamin pj ON pj.NOPEN = pka.NOPEN
        LEFT JOIN master.referensi rpj ON rpj.JENIS = 10 AND rpj.ID = pj.JENIS
        WHERE pka.NOMOR = ranked.KUNJUNGAN_AWAL
        ORDER BY pj.ID DESC
        LIMIT 1
      ) AS insurance_type,
      ranked.diag_medis,
      ranked.diag_fungsional,
      CASE
        WHEN NULLIF(TRIM(ranked.diag_medis), '') IS NULL
         AND NULLIF(TRIM(ranked.diag_fungsional), '') IS NULL
        THEN (
          SELECT master.getDiagnosaTeks(pka.NOPEN)
          FROM pendaftaran.kunjungan pka
          WHERE pka.NOMOR = ranked.KUNJUNGAN_AWAL
          LIMIT 1
        )
        ELSE NULL
      END AS diag_teks,
      ranked.cycle_number,
      ranked.episode_number,
      ranked.start_date,
      ranked.end_date_actual,
      ranked.max_sesi,
      ranked.period_status_num,
      ranked.reassessment_1,
      ranked.reassessment_2,
      MAX(CASE WHEN EXISTS (
        SELECT 1 FROM medicalrecord.pemeriksaan_procedur_kfr kfr
        WHERE kfr.KUNJUNGAN = pk.NOMOR AND kfr.STATUS = 1 AND kfr.RE_ASSESSMENT = 1
      ) THEN 1 ELSE 0 END) AS kfr_has_ra1,
      MAX(CASE WHEN EXISTS (
        SELECT 1 FROM medicalrecord.pemeriksaan_procedur_kfr kfr
        WHERE kfr.KUNJUNGAN = pk.NOMOR AND kfr.STATUS = 1 AND kfr.RE_ASSESSMENT = 2
      ) THEN 1 ELSE 0 END) AS kfr_has_ra2,
      COUNT(DISTINCT CASE
        WHEN pk.STATUS <> 0 AND pp.STATUS <> 0
         AND EXISTS (
           SELECT 1
           FROM layanan.tindakan_medis tm
           WHERE tm.KUNJUNGAN = pk.NOMOR
             AND tm.STATUS = 1
             AND tm.TINDAKAN <> 10000
         )
        THEN pk.NOMOR
      END) AS present_count,
      COUNT(DISTINCT pk.NOMOR) AS total_visits_recorded,
      GROUP_CONCAT(DISTINCT CASE
        WHEN pk.STATUS <> 0 AND pp.STATUS <> 0
         AND EXISTS (
           SELECT 1
           FROM layanan.tindakan_medis tm
           WHERE tm.KUNJUNGAN = pk.NOMOR
             AND tm.STATUS = 1
             AND tm.TINDAKAN <> 10000
         )
        THEN CONCAT(pk.NOMOR, '@', DATE_FORMAT(pk.MASUK, '%x-W%v'))
      END) AS visit_week_tokens
    FROM ranked_periods ranked
    JOIN master.pasien p ON p.NORM = ranked.NORM
    LEFT JOIN pendaftaran.pendaftaran pp ON pp.NORM = ranked.NORM
    LEFT JOIN pendaftaran.kunjungan pk
      ON pk.NOPEN = pp.NOMOR
      AND pk.RUANGAN = ?
      AND pk.MASUK >= CONCAT(ranked.start_date, ' 00:00:00')
      AND (
        (ranked.end_date_actual IS NOT NULL AND pk.MASUK < DATE_ADD(ranked.end_date_actual, INTERVAL 1 DAY))
        OR (
          ranked.end_date_actual IS NULL
          AND (ranked.next_start_date IS NULL OR pk.MASUK < CONCAT(ranked.next_start_date, ' 00:00:00'))
        )
      )
    ${filterClause}
    GROUP BY
      ranked.period_id,
      ranked.period_code,
      ranked.NORM,
      ranked.KUNJUNGAN_AWAL,
      ranked.start_date,
      ranked.end_date_actual,
      ranked.cycle_number,
      ranked.episode_number,
      ranked.max_sesi,
      ranked.period_status_num,
      ranked.reassessment_1,
      ranked.reassessment_2,
      ranked.diag_medis,
      ranked.diag_fungsional,
      p.NAMA,
      p.GELAR_DEPAN,
      p.GELAR_BELAKANG,
      p.JENIS_KELAMIN
  `;

  const [rawRows] = await pool.query<SummaryQueryRow[]>(sql, orderedParams);

  const allRows: Omit<PatientSummaryRow, 'no'>[] = rawRows.map((row) => {
    const startDate = String(row.start_date).slice(0, 10);
    const endDate = row.end_date_actual ? String(row.end_date_actual).slice(0, 10) : addDays(startDate, 29);
    const periodStatus: PeriodStatus = row.period_status_num === 1 ? 'active' : 'completed';
    const presentCount = Number(row.present_count ?? 0);
    const totalVisitsRecorded = Number(row.total_visits_recorded ?? 0);
    const episodeNumber = Number(row.episode_number ?? 1);
    const hasReassessment1 = Boolean(row.reassessment_1?.trim()) || Number(row.kfr_has_ra1) === 1;
    const hasReassessment2 = Boolean(row.reassessment_2?.trim()) || Number(row.kfr_has_ra2) === 1;
    const weeklyLimitWarnings = detectWeeklyWarningsFromTokens(row.visit_week_tokens);

    const flag = evaluatePeriodFlag({
      kunjunganKe: presentCount,
      periodeKe: episodeNumber,
      startDate,
      endDate,
      status: periodStatus,
      referenceDate,
      maxVisits: Number(row.max_sesi) || 8,
      hasReassessment1,
      hasReassessment2,
    });

    return {
      patientId: Number(row.patient_id),
      periodId: Number(row.period_id),
      periodCode: row.period_code,
      cycleNumber: Number(row.cycle_number ?? 1),
      norm: formatNorm(row.patient_id),
      name: formatPersonName(row.raw_nama, row.gelar_depan, row.gelar_belakang),
      gender: row.jenis_kelamin === 1 ? 'L' : 'P',
      insuranceType: row.insurance_type?.trim() || 'BPJS / JKN',
      primaryDiagnosis: cleanDiagnosis(row.diag_medis, row.diag_fungsional, row.diag_teks),
      kunjunganKe: presentCount,
      periodeKe: episodeNumber,
      tglAwal: startDate,
      tglAkhir: endDate,
      periodStatus,
      hasReassessment1,
      hasReassessment2,
      weeklyLimitWarnings,
      totalVisitsRecorded,
      flag,
    };
  });

  return { allRows, availablePeriods, visitsToday };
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
  const qDigits = q.replace(/\D/g, '');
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
    const normDigits = row.norm.replace(/\D/g, '');
    return (
      row.norm.toLowerCase().includes(q) ||
      (qDigits.length > 0 && normDigits.includes(qDigits)) ||
      row.name.toLowerCase().includes(q) ||
      row.primaryDiagnosis.toLowerCase().includes(q) ||
      (row.periodCode?.toLowerCase().includes(q) ?? false)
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
    overdueVisits: 0,
    overdueDays: 0,
    cycle_limit: 0,
    mid_eval: 0,
    safe: 0,
    weeklyWarningCount: 0,
    totalVisitsToday: visitsToday,
    referenceDate,
    availablePeriods,
  };

  for (const row of scopedRows) {
    counts[row.flag.level] += 1;
    if (row.flag.overdueReason === 'visits' || row.flag.overdueReason === 'both') {
      counts.overdueVisits += 1;
    }
    if (row.flag.overdueReason === 'days' || row.flag.overdueReason === 'both') {
      counts.overdueDays += 1;
    }
    if (row.weeklyLimitWarnings.length > 0) {
      counts.weeklyWarningCount += 1;
    }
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

export async function listPatientsSummary(params: {
  search?: string;
  flag?: FlagLevel | 'all';
  period?: number | 'all';
  dateFrom?: string;
  dateTo?: string;
  sortBy?: SortField;
  sortDir?: SortDirection;
  page?: number;
  pageSize?: number;
  forceRefresh?: boolean;
}): Promise<PatientsListResponse> {
  const referenceDate = getTodayIso();
  const { allRows, availablePeriods, visitsToday } = await computeSummaryRows(
    referenceDate,
    params.period ?? 'all',
    params.forceRefresh ?? false
  );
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

export async function getFlaggingReportRows(params: {
  search?: string;
  flag?: FlagLevel | 'all';
  period?: number | 'all';
  dateFrom?: string;
  dateTo?: string;
  forceRefresh?: boolean;
}): Promise<{
  rows: PatientSummaryRow[];
  summary: FlagSummaryCounts;
}> {
  const referenceDate = getTodayIso();
  const { allRows, availablePeriods, visitsToday } = await computeSummaryRows(
    referenceDate,
    params.period ?? 'all',
    params.forceRefresh ?? false
  );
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

function buildTherapySummary(v: VisitQueryRow): string {
  const parts: string[] = [];
  const actions = v.therapy_names?.trim() || v.fallback_action_names?.trim();
  if (actions) {
    parts.push(actions);
  }

  const kfrNote = v.kfr_target?.trim() || v.kfr_kesimpulan?.trim() || v.kfr_hasil?.trim();
  if (kfrNote && kfrNote !== '-') {
    parts.push(kfrNote);
  }

  if (v.kunjungan_status === 0 || v.pendaftaran_status === 0) {
    return parts.length > 0 ? `${parts.join(' · ')} (Kunjungan dibatalkan)` : 'Kunjungan dibatalkan';
  }

  return parts.length > 0 ? parts.join(' · ') : 'Kunjungan Rehabilitasi Medik';
}

function buildAssessmentTags(v: VisitQueryRow, per: PeriodQueryRow): string[] {
  const tags: string[] = [];
  if (per.kunjungan_awal === v.kunjungan_nomor) {
    tags.push('Asesmen Awal');
  }
  if (per.reassessment_1 === v.kunjungan_nomor || v.kfr_reassessment === 1) {
    tags.push('Re-Assessment 1');
  }
  if (per.reassessment_2 === v.kunjungan_nomor || v.kfr_reassessment === 2) {
    tags.push('Re-Assessment 2');
  }
  if (per.kunjungan_akhir === v.kunjungan_nomor || v.kfr_uji_fungsi === 2) {
    tags.push('Asesmen Akhir');
  }
  return tags;
}

function buildPeriodNotes(per: PeriodQueryRow, episodeNumber: number): string | null {
  const notes: string[] = [`Siklus ${per.cycle_number} · Periode ${episodeNumber} (${per.nomor})`];
  if (per.dokter_nama?.trim()) {
    notes.push(`DPJP: ${per.dokter_nama.trim()}`);
  }
  notes.push(per.reassessment_1 ? 'Re-Assessment 1: Selesai' : 'Re-Assessment 1: Belum');
  notes.push(per.reassessment_2 ? 'Re-Assessment 2: Selesai' : 'Re-Assessment 2: Belum');
  if (per.target_terapi?.trim()) {
    notes.push(`Target: ${per.target_terapi.trim()}`);
  }
  if (per.catatan?.trim()) {
    notes.push(per.catatan.trim());
  }
  return notes.join(' · ');
}

export async function getPatientDetailByNorm(norm: string): Promise<PatientDetailResponse | null> {
  const digits = norm.replace(/\D/g, '');
  const numericNorm = Number.parseInt(digits, 10);
  if (!digits || !Number.isFinite(numericNorm)) {
    return null;
  }

  const pool = getMysqlPool();
  const referenceDate = getTodayIso();

  const [patientRows] = await pool.query<PatientQueryRow[]>(
    `SELECT NORM, NAMA, GELAR_DEPAN, GELAR_BELAKANG, TANGGAL_LAHIR, JENIS_KELAMIN
     FROM master.pasien
     WHERE NORM = ?
     LIMIT 1`,
    [numericNorm]
  );

  const patient = patientRows[0];
  if (!patient) {
    return null;
  }

  const [periodsRaw] = await pool.query<PeriodQueryRow[]>(
    `SELECT
       pr.ID AS id,
       pr.NOMOR AS nomor,
       pr.SIKLUS AS cycle_number,
       pr.KUNJUNGAN_AWAL AS kunjungan_awal,
       pr.KUNJUNGAN_AKHIR AS kunjungan_akhir,
       pr.TANGGAL_MULAI AS start_date,
       pr.TANGGAL_SELESAI AS end_date_actual,
       pr.MAX_SESI AS max_sesi,
       pr.STATUS AS status_num,
       pr.DIAGNOSIS_MEDIS AS diag_medis,
       pr.DIAGNOSIS_FUNGSIONAL AS diag_fungsional,
       (
         SELECT master.getDiagnosaTeks(pka.NOPEN)
         FROM pendaftaran.kunjungan pka
         WHERE pka.NOMOR = pr.KUNJUNGAN_AWAL
         LIMIT 1
       ) AS diag_teks,
       pr.TARGET_TERAPI AS target_terapi,
       pr.CATATAN AS catatan,
       TRIM(CONCAT(
         IFNULL(NULLIF(TRIM(pgd.GELAR_DEPAN), ''), ''),
         IF(IFNULL(NULLIF(TRIM(pgd.GELAR_DEPAN), ''), '') <> '', ' ', ''),
         pgd.NAMA,
         IF(IFNULL(NULLIF(TRIM(pgd.GELAR_BELAKANG), ''), '') <> '', CONCAT(', ', TRIM(pgd.GELAR_BELAKANG)), '')
       )) AS dokter_nama,
       (
         SELECT rpj.DESKRIPSI
         FROM pendaftaran.kunjungan pka
         JOIN pendaftaran.penjamin pj ON pj.NOPEN = pka.NOPEN
         LEFT JOIN master.referensi rpj ON rpj.JENIS = 10 AND rpj.ID = pj.JENIS
         WHERE pka.NOMOR = pr.KUNJUNGAN_AWAL
         ORDER BY pj.ID DESC
         LIMIT 1
       ) AS insurance_type,
       pr.REASSESMENT_1 AS reassessment_1,
       pr.REASSESMENT_2 AS reassessment_2
     FROM medicalrecord.periode_rehabilitasi pr
     LEFT JOIN master.dokter dr ON dr.ID = pr.DOKTER
     LEFT JOIN master.pegawai pgd ON pgd.NIP = dr.NIP
     WHERE pr.NORM = ?
       AND pr.STATUS IN (1, 2)
     ORDER BY pr.TANGGAL_MULAI ASC, pr.ID ASC`,
    [numericNorm]
  );

  const [visitsRaw] = await pool.query<VisitQueryRow[]>(
    `SELECT
       pk.NOMOR AS kunjungan_nomor,
       DATE_FORMAT(pk.MASUK, '%Y-%m-%d') AS visit_date,
       DATE_FORMAT(pk.MASUK, '%x-W%v') AS iso_week,
       pk.NOPEN AS registration_no,
       pk.STATUS AS kunjungan_status,
       pp.STATUS AS pendaftaran_status,
       COALESCE(
         (
           SELECT NULLIF(TRIM(pj.NOMOR), '')
           FROM pendaftaran.penjamin pj
           WHERE pj.NOPEN = pk.NOPEN
           ORDER BY pj.ID DESC
           LIMIT 1
         ),
         (
           SELECT NULLIF(TRIM(bk.noSEP), '')
           FROM bpjs.kunjungan bk
           WHERE bk.noTrans = pk.NOPEN AND bk.batalSEP = 0 AND bk.status = 1
           LIMIT 1
         )
       ) AS sep_no,
       EXISTS(
         SELECT 1
         FROM layanan.tindakan_medis tm
         WHERE tm.KUNJUNGAN = pk.NOMOR
           AND tm.STATUS = 1
           AND tm.TINDAKAN <> 10000
       ) AS has_therapy_action,
       (
         SELECT GROUP_CONCAT(DISTINCT mt.NAMA ORDER BY tm.ID SEPARATOR ' + ')
         FROM layanan.tindakan_medis tm
         JOIN master.tindakan mt ON mt.ID = tm.TINDAKAN
         WHERE tm.KUNJUNGAN = pk.NOMOR
           AND tm.STATUS = 1
           AND tm.TINDAKAN <> 10000
       ) AS therapy_names,
       (
         SELECT GROUP_CONCAT(DISTINCT mt.NAMA ORDER BY tm.ID SEPARATOR ' + ')
         FROM layanan.tindakan_medis tm
         JOIN master.tindakan mt ON mt.ID = tm.TINDAKAN
         WHERE tm.KUNJUNGAN = pk.NOMOR
           AND tm.STATUS = 1
       ) AS fallback_action_names,
       (
         SELECT kfr.TARGET_TERAPI
         FROM medicalrecord.pemeriksaan_procedur_kfr kfr
         WHERE kfr.KUNJUNGAN = pk.NOMOR AND kfr.STATUS = 1
         ORDER BY kfr.ID DESC
         LIMIT 1
       ) AS kfr_target,
       (
         SELECT kfr.KESIMPULAN
         FROM medicalrecord.pemeriksaan_procedur_kfr kfr
         WHERE kfr.KUNJUNGAN = pk.NOMOR AND kfr.STATUS = 1
         ORDER BY kfr.ID DESC
         LIMIT 1
       ) AS kfr_kesimpulan,
       (
         SELECT kfr.HASIL_YANG_DIDAPAT
         FROM medicalrecord.pemeriksaan_procedur_kfr kfr
         WHERE kfr.KUNJUNGAN = pk.NOMOR AND kfr.STATUS = 1
         ORDER BY kfr.ID DESC
         LIMIT 1
       ) AS kfr_hasil,
       (
         SELECT kfr.RE_ASSESSMENT
         FROM medicalrecord.pemeriksaan_procedur_kfr kfr
         WHERE kfr.KUNJUNGAN = pk.NOMOR AND kfr.STATUS = 1
         ORDER BY kfr.ID DESC
         LIMIT 1
       ) AS kfr_reassessment,
       (
         SELECT kfr.UJI_FUNGSI
         FROM medicalrecord.pemeriksaan_procedur_kfr kfr
         WHERE kfr.KUNJUNGAN = pk.NOMOR AND kfr.STATUS = 1
         ORDER BY kfr.ID DESC
         LIMIT 1
       ) AS kfr_uji_fungsi,
       (
         SELECT GROUP_CONCAT(DISTINCT
           TRIM(CONCAT(
             IFNULL(NULLIF(TRIM(pgd.GELAR_DEPAN), ''), ''),
             IF(IFNULL(NULLIF(TRIM(pgd.GELAR_DEPAN), ''), '') <> '', ' ', ''),
             pgd.NAMA,
             IF(IFNULL(NULLIF(TRIM(pgd.GELAR_BELAKANG), ''), '') <> '', CONCAT(', ', TRIM(pgd.GELAR_BELAKANG)), '')
           ))
           ORDER BY ptm.KE ASC
           SEPARATOR ', '
         )
         FROM layanan.tindakan_medis tm
         JOIN layanan.petugas_tindakan_medis ptm ON ptm.TINDAKAN_MEDIS = tm.ID AND ptm.STATUS = 1 AND ptm.JENIS = 1
         JOIN master.dokter dr ON dr.ID = ptm.MEDIS
         JOIN master.pegawai pgd ON pgd.NIP = dr.NIP
         WHERE tm.KUNJUNGAN = pk.NOMOR
           AND tm.STATUS = 1
       ) AS doctor_name,
       (
         SELECT GROUP_CONCAT(DISTINCT
           TRIM(CONCAT(
             IFNULL(NULLIF(TRIM(pg.GELAR_DEPAN), ''), ''),
             IF(IFNULL(NULLIF(TRIM(pg.GELAR_DEPAN), ''), '') <> '', ' ', ''),
             pg.NAMA,
             IF(IFNULL(NULLIF(TRIM(pg.GELAR_BELAKANG), ''), '') <> '', CONCAT(', ', TRIM(pg.GELAR_BELAKANG)), '')
           ))
           ORDER BY CASE WHEN ptm.JENIS = 9 THEN 0 ELSE 1 END, ptm.KE ASC
           SEPARATOR ', '
         )
         FROM layanan.tindakan_medis tm
         JOIN layanan.petugas_tindakan_medis ptm ON ptm.TINDAKAN_MEDIS = tm.ID AND ptm.STATUS = 1 AND ptm.JENIS <> 1
         JOIN master.pegawai pg ON pg.ID = ptm.MEDIS
         WHERE tm.KUNJUNGAN = pk.NOMOR
           AND tm.STATUS = 1
       ) AS therapist_name,
       TRIM(CONCAT(
         IFNULL(NULLIF(TRIM(pg_dpjp.GELAR_DEPAN), ''), ''),
         IF(IFNULL(NULLIF(TRIM(pg_dpjp.GELAR_DEPAN), ''), '') <> '', ' ', ''),
         pg_dpjp.NAMA,
         IF(IFNULL(NULLIF(TRIM(pg_dpjp.GELAR_BELAKANG), ''), '') <> '', CONCAT(', ', TRIM(pg_dpjp.GELAR_BELAKANG)), '')
       )) AS dpjp_name
     FROM pendaftaran.kunjungan pk
     JOIN pendaftaran.pendaftaran pp ON pp.NOMOR = pk.NOPEN
     LEFT JOIN master.dokter d_dpjp ON d_dpjp.ID = pk.DPJP
     LEFT JOIN master.pegawai pg_dpjp ON pg_dpjp.NIP = d_dpjp.NIP
     WHERE pp.NORM = ?
       AND pk.RUANGAN = ?
     ORDER BY pk.MASUK ASC, pk.NOMOR ASC`,
    [numericNorm, REHAB_RUANGAN_ID]
  );

  let totalPresentVisits = 0;
  const episodeCounterByCycle = new Map<number, number>();
  const distinctCycles = new Set<number>();

  const periodsAsc: PeriodDetail[] = periodsRaw.map((per, idx) => {
    const cycleNumber = Number(per.cycle_number ?? 1);
    distinctCycles.add(cycleNumber);
    const episodeNumber = (episodeCounterByCycle.get(cycleNumber) ?? 0) + 1;
    episodeCounterByCycle.set(cycleNumber, episodeNumber);

    const startDate = String(per.start_date).slice(0, 10);
    const actualEnd = per.end_date_actual ? String(per.end_date_actual).slice(0, 10) : null;
    const nextStart = periodsRaw[idx + 1] ? String(periodsRaw[idx + 1].start_date).slice(0, 10) : null;
    const endDate = actualEnd ?? addDays(startDate, 29);
    const periodStatus: PeriodStatus = per.status_num === 1 ? 'active' : 'completed';

    const matchedVisits = visitsRaw.filter((v) => {
      if (v.visit_date < startDate) return false;
      if (actualEnd) return v.visit_date <= actualEnd;
      if (nextStart) return v.visit_date < nextStart;
      return true;
    });

    const hasReassessment1 =
      Boolean(per.reassessment_1?.trim()) || matchedVisits.some((v) => v.kfr_reassessment === 1);
    const hasReassessment2 =
      Boolean(per.reassessment_2?.trim()) || matchedVisits.some((v) => v.kfr_reassessment === 2);

    let presentSeq = 0;
    let nonPresentCount = 0;
    const presentWeeks: string[] = [];

    const visits: VisitItem[] = matchedVisits.map((v, vIdx) => {
      const isCancelled = v.kunjungan_status === 0 || v.pendaftaran_status === 0;
      const isTherapyPresent = !isCancelled && Number(v.has_therapy_action) === 1;

      let attendanceStatus: AttendanceStatus;
      if (isCancelled) {
        attendanceStatus = 'absent';
        nonPresentCount += 1;
      } else if (isTherapyPresent) {
        attendanceStatus = 'present';
        presentSeq += 1;
        presentWeeks.push(v.iso_week);
      } else {
        attendanceStatus = 'non_session';
        nonPresentCount += 1;
      }

      return {
        id: per.id * 10000 + vIdx + 1,
        visitDate: v.visit_date,
        registrationNo: v.registration_no,
        sepNo: v.sep_no?.trim() || null,
        attendanceStatus,
        visitSequenceInPeriod: isTherapyPresent ? presentSeq : null,
        therapySummary: buildTherapySummary(v),
        assessmentTags: buildAssessmentTags(v, per),
        doctorName: v.doctor_name?.trim() || v.dpjp_name?.trim() || per.dokter_nama?.trim() || '-',
        therapistName: v.therapist_name?.trim() || '-',
      };
    });

    totalPresentVisits += presentSeq;

    const flag = evaluatePeriodFlag({
      kunjunganKe: presentSeq,
      periodeKe: episodeNumber,
      startDate,
      endDate,
      status: periodStatus,
      referenceDate,
      maxVisits: Number(per.max_sesi) || 8,
      hasReassessment1,
      hasReassessment2,
    });

    return {
      id: Number(per.id),
      periodCode: per.nomor,
      cycleNumber,
      periodNumber: episodeNumber,
      startDate,
      endDate,
      status: periodStatus,
      hasReassessment1,
      hasReassessment2,
      weeklyLimitWarnings: detectWeeklyWarningsFromIsoWeeks(presentWeeks),
      notes: buildPeriodNotes(per, episodeNumber),
      presentCount: presentSeq,
      nonPresentCount,
      flag,
      visits,
    };
  });

  const periods = [...periodsAsc].reverse();
  const activePeriod = periods.find((p) => p.status === 'active') ?? periods[0];
  const latestPeriodRaw = periodsRaw[periodsRaw.length - 1];

  return {
    patient: {
      id: Number(patient.NORM),
      norm: formatNorm(patient.NORM),
      name: formatPersonName(patient.NAMA, patient.GELAR_DEPAN, patient.GELAR_BELAKANG),
      birthDate: toIsoDateOnly(patient.TANGGAL_LAHIR),
      gender: patient.JENIS_KELAMIN === 1 ? 'L' : 'P',
      insuranceType: latestPeriodRaw?.insurance_type?.trim() || 'BPJS / JKN',
      primaryDiagnosis: cleanDiagnosis(
        latestPeriodRaw?.diag_medis,
        latestPeriodRaw?.diag_fungsional,
        latestPeriodRaw?.diag_teks
      ),
    },
    summary: {
      totalPeriods: periods.length,
      totalCycles: Math.max(1, distinctCycles.size),
      totalPresentVisits,
      activeCycleNumber: activePeriod?.cycleNumber ?? 1,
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
    'Siklus ke',
    'Periode ke',
    'No Periode',
    'Kunjungan ke',
    'Tgl Awal',
    'Tgl Akhir',
    'Umur Hari',
    'Re-Assessment 1',
    'Re-Assessment 2',
    'Status Flagging',
    'Keterangan / Pemicu',
    'Catatan Mingguan (>2x/minggu)',
  ];

  const lines = [headers.map(csvCell).join(',')];
  for (const row of rows) {
    lines.push(
      [
        row.no,
        row.norm,
        row.name,
        `S${row.cycleNumber}`,
        `P${row.periodeKe}`,
        row.periodCode ?? '-',
        `K${row.kunjunganKe}/8`,
        row.tglAwal,
        row.tglAkhir,
        `Hari ke-${row.flag.daysElapsed}/30`,
        row.hasReassessment1 ? 'Sudah' : 'Belum',
        row.hasReassessment2 ? 'Sudah' : 'Belum',
        row.flag.label,
        row.flag.trigger,
        row.weeklyLimitWarnings.length > 0 ? row.weeklyLimitWarnings.join('; ') : 'Normal (<=2x/minggu)',
      ]
        .map(csvCell)
        .join(',')
    );
  }

  return `\uFEFF${lines.join('\r\n')}`;
}
