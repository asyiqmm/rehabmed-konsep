export type FlagLevel = 'overdue' | 'cycle_limit' | 'mid_eval' | 'safe';

export type OverdueReason = 'visits' | 'days' | 'both' | null;

export type AttendanceStatus = 'present' | 'absent' | 'rescheduled' | 'non_session';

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
  overdueReason?: OverdueReason;
}

export interface PatientSummaryRow {
  no: number;
  patientId: number;
  periodId?: number;
  periodCode?: string;
  cycleNumber: number;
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
  hasReassessment1: boolean;
  hasReassessment2: boolean;
  weeklyLimitWarnings: string[];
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
  assessmentTags: string[];
  doctorName: string;
  therapistName: string;
}

export interface PeriodDetail {
  id: number;
  periodCode?: string;
  cycleNumber: number;
  periodNumber: number;
  startDate: string;
  endDate: string;
  status: PeriodStatus;
  hasReassessment1: boolean;
  hasReassessment2: boolean;
  weeklyLimitWarnings: string[];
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
    totalCycles: number;
    totalPresentVisits: number;
    activeCycleNumber: number;
    activePeriodNumber: number;
    activeFlag: FlagEvaluation;
  };
  periods: PeriodDetail[];
}

export interface FlagSummaryCounts {
  totalPatients: number;
  overdue: number;
  overdueVisits: number;
  overdueDays: number;
  cycle_limit: number;
  mid_eval: number;
  safe: number;
  weeklyWarningCount: number;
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
export const WEEKLY_MAX_VISITS = 2;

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
    ruleBadge: '> 8x kunjungan atau > 30 hari',
    order: 1,
    description: 'Melebihi batas 8x kunjungan atau melewati batas waktu 30 hari kalender dalam 1 periode.',
  },
  cycle_limit: {
    label: 'Perlu Re-Assessment 2',
    ruleBadge: 'K8 / Hari ke-30 belum RA 2',
    order: 2,
    description: 'Mencapai 8x kunjungan atau hari ke-30 dan belum dilakukan Re-Assessment 2 untuk menutup periode.',
  },
  mid_eval: {
    label: 'Perlu Re-Assessment 1',
    ruleBadge: 'K4–K7 belum RA 1 / H25–H29',
    order: 3,
    description: 'Kunjungan ke-4 s/d ke-7 belum Re-Assessment 1, atau hari ke-25 s/d ke-29 mendekati batas 30 hari.',
  },
  safe: {
    label: 'Aman',
    ruleBadge: 'K4+ RA 1 / 8K+RA 2 <= 30H',
    order: 4,
    description: 'K1–K3 normal (< 25 hari), atau K4–K7 sudah Re-Assessment 1, atau selesai 8x kunjungan dengan Re-Assessment 2 <= 30 hari.',
  },
};

export const FLAG_RULES_MATRIX: RuleDefinition[] = [
  {
    code: 'R-01',
    title: 'Overdue (Kunjungan / Waktu)',
    formula: 'K > 8x kunjungan atau Durasi > 30 hari',
    description: 'Menjelaskan apakah pasien overdue kuota 8x kunjungan, overdue waktu 30 hari kalender, atau keduanya.',
    level: 'overdue',
  },
  {
    code: 'R-02',
    title: 'Perlu Re-Assessment 2',
    formula: 'K = 8 atau Hari ke-30 (belum Re-Assessment 2)',
    description: 'Kuota 8x kunjungan atau hari ke-30 tercapai. Wajib Re-Assessment 2 sebelum membuka periode berikutnya dalam siklus.',
    level: 'cycle_limit',
  },
  {
    code: 'R-03',
    title: 'Perlu Re-Assessment 1',
    formula: 'K4–K7 belum Re-Assessment 1, atau Hari ke-25 s/d 29',
    description: 'Setiap periode wajib dilakukan Re-Assessment 1 pada kunjungan ke-4 (dan pantau sisa waktu <= 5 hari menuju batas 30 hari).',
    level: 'mid_eval',
  },
  {
    code: 'R-04',
    title: 'Aman',
    formula: 'K1–K3 (<25H), K4+ sudah RA 1, atau selesai 8K + RA 2 <= 30H',
    description: 'Kunjungan berjalan sesuai batas maks. 2x/minggu, Re-Assessment 1 di K4 sudah terpenuhi, atau 8K + Re-Assessment 2 selesai <= 30 hari.',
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
  maxVisits?: number;
  hasReassessment1?: boolean;
  hasReassessment2?: boolean;
}): FlagEvaluation {
  const {
    kunjunganKe,
    periodeKe,
    startDate,
    endDate,
    status,
    referenceDate,
    maxVisits = PERIOD_MAX_VISITS,
    hasReassessment1 = false,
    hasReassessment2 = false,
  } = params;
  const effectiveMaxVisits = maxVisits > 0 ? maxVisits : PERIOD_MAX_VISITS;
  const elapsedTarget = status === 'completed' ? endDate : referenceDate;
  const daysElapsed = diffDaysInclusive(startDate, elapsedTarget);
  const remainingDays = Math.max(0, PERIOD_MAX_DAYS - daysElapsed);
  const remainingVisits = Math.max(0, effectiveMaxVisits - kunjunganKe);

  const overVisits = kunjunganKe > effectiveMaxVisits;
  const overDays = daysElapsed > PERIOD_MAX_DAYS;

  if (overVisits || overDays) {
    const overdueReason: OverdueReason = overVisits && overDays ? 'both' : overVisits ? 'visits' : 'days';
    let shortCode = `Overdue >${PERIOD_MAX_DAYS} Hari`;
    let trigger = '';
    let recommendation = '';

    if (overdueReason === 'both') {
      shortCode = `Overdue >${effectiveMaxVisits}K & >${PERIOD_MAX_DAYS}H`;
      trigger = `Overdue 8x kunjungan (${kunjunganKe}/${effectiveMaxVisits} K) & Overdue waktu 30 hari (hari ke-${daysElapsed}/30)`;
      recommendation = 'Segera lakukan Re-Assessment 2 / tutup periode ini dan pisahkan kelebihan kunjungan ke periode baru.';
    } else if (overdueReason === 'visits') {
      shortCode = `Overdue >${effectiveMaxVisits}x Kunjungan`;
      trigger = `Overdue 8x kunjungan: tercatat ${kunjunganKe} kunjungan (maks. ${effectiveMaxVisits}x pada Periode ${periodeKe})`;
      recommendation = 'Kuota 8x kunjungan terlewati. Segera tutup periode dan buka periode baru bila terapi berlanjut.';
    } else {
      shortCode = `Overdue >${PERIOD_MAX_DAYS} Hari`;
      trigger = `Overdue waktu 30 hari: berjalan ${daysElapsed} hari kalender (maks. 30 hari, batas ${endDate})`;
      recommendation = 'Batas waktu 30 hari terlewati. Segera evaluasi penutupan periode sebelum membuka periode berikutnya.';
    }

    return {
      level: 'overdue',
      label: FLAG_META.overdue.label,
      shortCode,
      trigger,
      recommendation,
      daysElapsed,
      remainingDays: overDays ? 0 : remainingDays,
      remainingVisits: overVisits ? 0 : remainingVisits,
      overdueReason,
    };
  }

  if (status === 'completed') {
    return {
      level: 'safe',
      label: FLAG_META.safe.label,
      shortCode: hasReassessment2 ? `P${periodeKe} · K${kunjunganKe} · RA2` : `P${periodeKe} · Selesai`,
      trigger: hasReassessment2
        ? `Selesai ${kunjunganKe}x kunjungan dan sudah Re-Assessment 2 (${daysElapsed}/30 hari)`
        : `Periode ${periodeKe} selesai (${kunjunganKe}/${effectiveMaxVisits} K dalam ${daysElapsed}/30 hari)`,
      recommendation: 'Periode selesai dan ditutup sesuai batas waktu <= 30 hari.',
      daysElapsed,
      remainingDays,
      remainingVisits,
      overdueReason: null,
    };
  }

  if (kunjunganKe === effectiveMaxVisits) {
    if (hasReassessment2) {
      return {
        level: 'safe',
        label: FLAG_META.safe.label,
        shortCode: `P${periodeKe} · K${effectiveMaxVisits} · RA2`,
        trigger: `Selesai ${effectiveMaxVisits}x kunjungan dan sudah Re-Assessment 2 (${daysElapsed}/30 hari)`,
        recommendation: 'Kuota 8x kunjungan dan Re-Assessment 2 terpenuhi sebelum batas 30 hari.',
        daysElapsed,
        remainingDays,
        remainingVisits: 0,
        overdueReason: null,
      };
    }

    return {
      level: 'cycle_limit',
      label: FLAG_META.cycle_limit.label,
      shortCode: `P${periodeKe} · K${effectiveMaxVisits} · Belum RA2`,
      trigger: `Mencapai ${effectiveMaxVisits}x kunjungan (K${effectiveMaxVisits}) pada Periode ${periodeKe}, belum Re-Assessment 2`,
      recommendation: 'Jadwalkan Re-Assessment 2 oleh dokter Sp.KFR dan tutup periode ini sebelum periode berikutnya.',
      daysElapsed,
      remainingDays,
      remainingVisits: 0,
      overdueReason: null,
    };
  }

  if (daysElapsed === PERIOD_MAX_DAYS) {
    return {
      level: 'cycle_limit',
      label: FLAG_META.cycle_limit.label,
      shortCode: `P${periodeKe} · H30 · Belum RA2`,
      trigger: `Tepat hari ke-30 kalender (batas akhir ${endDate}), belum Re-Assessment 2`,
      recommendation: 'Hari ke-30 periode. Lakukan Re-Assessment 2 dan tutup periode hari ini.',
      daysElapsed,
      remainingDays: 0,
      remainingVisits,
      overdueReason: null,
    };
  }

  if (kunjunganKe >= 4) {
    if (!hasReassessment1) {
      return {
        level: 'mid_eval',
        label: FLAG_META.mid_eval.label,
        shortCode: `P${periodeKe} · K${kunjunganKe} · Belum RA1`,
        trigger: `Kunjungan ke-${kunjunganKe} belum dilakukan Re-Assessment 1 (wajib di K4 tiap periode)`,
        recommendation: 'Lakukan Re-Assessment 1 segera pada kunjungan berjalan sesuai protokol K4.',
        daysElapsed,
        remainingDays,
        remainingVisits,
        overdueReason: null,
      };
    }

    return {
      level: 'safe',
      label: FLAG_META.safe.label,
      shortCode: `P${periodeKe} · K${kunjunganKe} · RA1`,
      trigger: `Sudah Re-Assessment 1 pada K4+ (${kunjunganKe}/${effectiveMaxVisits} K, hari ke-${daysElapsed}/30)`,
      recommendation: 'Aman. Lanjutkan terapi maks. 2x/minggu hingga 8x kunjungan dan Re-Assessment 2 <= 30 hari.',
      daysElapsed,
      remainingDays,
      remainingVisits,
      overdueReason: null,
    };
  }

  if (daysElapsed >= 25) {
    return {
      level: 'mid_eval',
      label: FLAG_META.mid_eval.label,
      shortCode: `P${periodeKe} · H${daysElapsed}/30`,
      trigger: `Mendekati batas 30 hari (hari ke-${daysElapsed}/30, baru ${kunjunganKe}x kunjungan, sisa ${remainingDays} hari)`,
      recommendation: 'Pantau kehadiran pasien agar Re-Assessment 1 di K4 dan target periode tidak melewati 30 hari.',
      daysElapsed,
      remainingDays,
      remainingVisits,
      overdueReason: null,
    };
  }

  return {
    level: 'safe',
    label: FLAG_META.safe.label,
    shortCode: `P${periodeKe} · K${kunjunganKe}`,
    trigger: `Periode berjalan normal (${kunjunganKe}/${effectiveMaxVisits} K, hari ke-${daysElapsed}/30)`,
    recommendation: 'Lanjutkan terapi sesuai aturan maks. 2 kunjungan per minggu hingga Re-Assessment 1 di K4.',
    daysElapsed,
    remainingDays,
    remainingVisits,
    overdueReason: null,
  };
}
