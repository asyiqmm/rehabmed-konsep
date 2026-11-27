export type FlagLevel = 'overdue' | 'cycle_limit' | 'mid_eval' | 'safe';

export type AttendanceStatus = 'present' | 'absent' | 'rescheduled';

export type PeriodStatus = 'active' | 'completed';

export interface FlagEvaluation {
  level: FlagLevel;
  label: string;
  shortCode: string;
  trigger: string;
  recommendation: string;
  daysElapsed: number;
  remainingDays: number;
  remainingVisits: number;
}

export interface PatientSummaryRow {
  no: number;
  patientId: number;
  norm: string;
  name: string;
  gender: 'L' | 'P';
  insuranceType: string;
  primaryDiagnosis: string;
  kunjunganKe: number;
  periodeKe: number;
  tglAwal: string;
  tglAkhir: string;
  periodStatus: PeriodStatus;
  totalVisitsRecorded: number;
  flag: FlagEvaluation;
}

export interface VisitItem {
  id: number;
  visitDate: string;
  registrationNo: string;
  sepNo: string | null;
  attendanceStatus: AttendanceStatus;
  visitSequenceInPeriod: number | null;
  therapySummary: string;
  therapistName: string;
}

export interface PeriodDetail {
  id: number;
  periodNumber: number;
  startDate: string;
  endDate: string;
  status: PeriodStatus;
  notes: string | null;
  presentCount: number;
  nonPresentCount: number;
  flag: FlagEvaluation;
  visits: VisitItem[];
}

export interface PatientDetailResponse {
  patient: {
    id: number;
    norm: string;
    name: string;
    birthDate: string | null;
    gender: 'L' | 'P';
    insuranceType: string;
    primaryDiagnosis: string;
  };
  summary: {
    totalPeriods: number;
    totalPresentVisits: number;
    activePeriodNumber: number;
    activeFlag: FlagEvaluation;
  };
  periods: PeriodDetail[];
}

export interface FlagSummaryCounts {
  totalPatients: number;
  overdue: number;
  cycle_limit: number;
  mid_eval: number;
  safe: number;
  totalVisitsToday: number;
  referenceDate: string;
  availablePeriods: number[];
}

export interface PatientsListResponse {
  rows: PatientSummaryRow[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  summary: FlagSummaryCounts;
}

export interface RuleDefinition {
  code: string;
  title: string;
  formula: string;
  description: string;
  level: FlagLevel;
}

export const PERIOD_MAX_VISITS = 8;
export const PERIOD_MAX_DAYS = 30;

export const FLAG_META: Record<
  FlagLevel,
  {
    label: string;
    ruleBadge: string;
    order: number;
    description: string;
  }
> = {
  overdue: {
    label: 'Overdue',
    ruleBadge: '> 8 K atau > 30 Hari',
    order: 1,
    description: 'Melebihi batas maksimal 8 kunjungan atau lewat 30 hari kalender.',
  },
  cycle_limit: {
    label: 'Batas Siklus',
    ruleBadge: 'K8 atau Hari ke-30',
    order: 2,
    description: 'Mencapai kunjungan ke-8 atau hari kalender ke-30. Wajib tutup siklus.',
  },
  mid_eval: {
    label: 'Evaluasi Tengah',
    ruleBadge: 'K4-K7 atau H25-H29',
    order: 3,
    description: 'Memasuki evaluasi pertengahan siklus atau mendekati batas 30 hari.',
  },
  safe: {
    label: 'Aman',
    ruleBadge: 'K1-K3 & < 25 Hari',
    order: 4,
    description: 'Siklus berjalan normal di bawah ambang evaluasi dan batas waktu.',
  },
};

export const FLAG_RULES_MATRIX: RuleDefinition[] = [
  {
    code: 'R-01',
    title: 'Overdue / Pelanggaran Batas',
    formula: 'K > 8 dalam 1 P, atau Hari berjalan > 30 (P aktif)',
    description: 'Siklus melewati kuota klaim 8 kunjungan atau masa berlaku 30 hari kalender.',
    level: 'overdue',
  },
  {
    code: 'R-02',
    title: 'Batas Akhir Siklus',
    formula: 'K = 8, atau Hari berjalan = 30 (P aktif)',
    description: 'Kuota periode penuh. Dokter Sp.KFR perlu evaluasi akhir sebelum membuka P berikutnya.',
    level: 'cycle_limit',
  },
  {
    code: 'R-03',
    title: 'Evaluasi Tengah & Pengingat Waktu',
    formula: 'K4 s/d K7, atau Hari berjalan 25 s/d 29',
    description: 'Pengingat reasesmen tengah siklus atau sisa waktu <= 5 hari kalender.',
    level: 'mid_eval',
  },
  {
    code: 'R-04',
    title: 'Siklus Normal (Aman)',
    formula: 'K1 s/d K3 dan Hari berjalan < 25',
    description: 'Kunjungan berjalan sesuai jadwal siklus periode aktif.',
    level: 'safe',
  },
];

export function diffDaysInclusive(startDateIso: string, referenceDateIso: string): number {
  const start = new Date(`${startDateIso}T00:00:00Z`).getTime();
  const ref = new Date(`${referenceDateIso}T00:00:00Z`).getTime();
  if (Number.isNaN(start) || Number.isNaN(ref) || ref < start) {
    return 0;
  }
  return Math.floor((ref - start) / 86_400_000) + 1;
}

export function evaluatePeriodFlag(params: {
  kunjunganKe: number;
  periodeKe: number;
  startDate: string;
  endDate: string;
  status: PeriodStatus;
  referenceDate: string;
}): FlagEvaluation {
  const { kunjunganKe, periodeKe, startDate, endDate, status, referenceDate } = params;
  const daysElapsed = diffDaysInclusive(startDate, referenceDate);
  const remainingDays = Math.max(0, PERIOD_MAX_DAYS - daysElapsed);
  const remainingVisits = Math.max(0, PERIOD_MAX_VISITS - kunjunganKe);

  if (kunjunganKe > PERIOD_MAX_VISITS) {
    return {
      level: 'overdue',
      label: FLAG_META.overdue.label,
      shortCode: `P${periodeKe} · K${kunjunganKe}`,
      trigger: `Melebihi batas 8 kunjungan (tercatat ${kunjunganKe} K pada P${periodeKe})`,
      recommendation: 'Segera pisahkan kelebihan kunjungan ke periode baru atau verifikasi ulang klaim.',
      daysElapsed,
      remainingDays,
      remainingVisits,
    };
  }

  if (status === 'active' && daysElapsed > PERIOD_MAX_DAYS) {
    return {
      level: 'overdue',
      label: FLAG_META.overdue.label,
      shortCode: `P${periodeKe} · H${daysElapsed}`,
      trigger: `Lewat batas 30 hari kalender (hari ke-${daysElapsed}, akhir ${endDate})`,
      recommendation: 'Tutup periode aktif ini dan lakukan evaluasi sebelum menerbitkan periode berikutnya.',
      daysElapsed,
      remainingDays: 0,
      remainingVisits,
    };
  }

  if (kunjunganKe === PERIOD_MAX_VISITS) {
    return {
      level: 'cycle_limit',
      label: FLAG_META.cycle_limit.label,
      shortCode: `P${periodeKe} · K8`,
      trigger:
        status === 'completed'
          ? `Siklus P${periodeKe} selesai penuh 8 kunjungan`
          : `Mencapai kuota penuh 8 kunjungan (K8) pada P${periodeKe}`,
      recommendation:
        status === 'completed'
          ? 'Siklus ditutup sesuai kuota 8 kunjungan.'
          : 'Jadwalkan evaluasi akhir Sp.KFR dan tutup siklus P ini sebelum K berikutnya.',
      daysElapsed,
      remainingDays,
      remainingVisits: 0,
    };
  }

  if (status === 'active' && daysElapsed === PERIOD_MAX_DAYS) {
    return {
      level: 'cycle_limit',
      label: FLAG_META.cycle_limit.label,
      shortCode: `P${periodeKe} · H30`,
      trigger: `Tepat hari ke-30 kalender (batas akhir periode ${endDate})`,
      recommendation: 'Hari terakhir siklus 30 hari. Evaluasi penutupan atau kelanjutan periode hari ini.',
      daysElapsed,
      remainingDays: 0,
      remainingVisits,
    };
  }

  if (status === 'active' && daysElapsed >= 25) {
    return {
      level: 'mid_eval',
      label: FLAG_META.mid_eval.label,
      shortCode: `P${periodeKe} · K${kunjunganKe} · H${daysElapsed}`,
      trigger: `Mendekati batas 30 hari (hari ke-${daysElapsed}/30, sisa ${remainingDays} hari)`,
      recommendation: 'Siapkan jadwal evaluasi akhir periode sebelum batas 30 hari terlewati.',
      daysElapsed,
      remainingDays,
      remainingVisits,
    };
  }

  if (kunjunganKe >= 4) {
    return {
      level: 'mid_eval',
      label: FLAG_META.mid_eval.label,
      shortCode: `P${periodeKe} · K${kunjunganKe}`,
      trigger: `Evaluasi tengah periode (${kunjunganKe}/8 kunjungan pada P${periodeKe})`,
      recommendation: 'Pantau asesmen tengah periode dan pastikan sisa kunjungan cukup sebelum hari ke-30.',
      daysElapsed,
      remainingDays,
      remainingVisits,
    };
  }

  return {
    level: 'safe',
    label: FLAG_META.safe.label,
    shortCode: `P${periodeKe} · K${kunjunganKe}`,
    trigger:
      status === 'completed'
        ? `Siklus P${periodeKe} selesai dengan ${kunjunganKe} kunjungan`
        : `Siklus berjalan normal (${kunjunganKe}/8 K, hari ke-${daysElapsed}/30)`,
    recommendation: 'Lanjutkan jadwal terapi sesuai protokol periode berjalan.',
    daysElapsed,
    remainingDays,
    remainingVisits,
  };
}
