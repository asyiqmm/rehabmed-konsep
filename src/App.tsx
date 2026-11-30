import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Box, Button, Container, Popover, TextField, Typography } from '@mui/material';
import { AlertOctagon, AlertTriangle, CalendarRange, RefreshCw } from 'lucide-react';
import type {
  FlagLevel,
  FlagSummaryCounts,
  PatientDetailResponse,
  PatientSummaryRow,
  PatientsListResponse,
} from '../shared/rules';
import { FlagSummaryStrip } from './components/FlagSummaryStrip';
import { PatientDetailModal } from './components/PatientDetailModal';
import { PatientSummaryTable, type SortColumn } from './components/PatientSummaryTable';
import { FlaggingReportSection } from './components/FlaggingReportSection';
import { formatDateId, formatLongDateId } from './utils/format';
import { confirmActionDialog, notifySuccessToast, showErrorDialog } from './utils/swal';

const EMPTY_SUMMARY: FlagSummaryCounts = {
  totalPatients: 0,
  overdue: 0,
  overdueVisits: 0,
  overdueDays: 0,
  cycle_limit: 0,
  mid_eval: 0,
  safe: 0,
  weeklyWarningCount: 0,
  totalVisitsToday: 0,
  referenceDate: '',
  availablePeriods: [1],
};

function addDaysIso(isoDate: string, delta: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

export default function App() {
  const [rows, setRows] = useState<PatientSummaryRow[]>([]);
  const [total, setTotal] = useState(0);
  const [summary, setSummary] = useState<FlagSummaryCounts>(EMPTY_SUMMARY);
  const [reportRows, setReportRows] = useState<PatientSummaryRow[]>([]);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [flagFilter, setFlagFilter] = useState<FlagLevel | 'all'>('all');
  const [periodFilter, setPeriodFilter] = useState<number | 'all'>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortBy, setSortBy] = useState<SortColumn>('priority');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);

  const [dateAnchorEl, setDateAnchorEl] = useState<HTMLElement | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [selectedDetail, setSelectedDetail] = useState<PatientDetailResponse | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchQuery);
      setPage(1);
    }, 200);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  const fetchMonitoringData = useCallback(async (forceRefresh = false) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        q: debouncedQuery,
        flag: flagFilter,
        period: String(periodFilter),
        dateFrom,
        dateTo,
        sortBy,
        sortDir,
        page: String(page),
        pageSize: String(pageSize),
      });
      if (forceRefresh) {
        params.set('refresh', '1');
      }

      const reportParams = new URLSearchParams({
        q: debouncedQuery,
        flag: flagFilter,
        period: String(periodFilter),
        dateFrom,
        dateTo,
      });

      const [listRes, reportRes] = forceRefresh
        ? [
            await fetch(`${import.meta.env.BASE_URL}api/patients?${params.toString()}`),
            await fetch(`${import.meta.env.BASE_URL}api/reports/flagging?${reportParams.toString()}`),
          ]
        : await Promise.all([
            fetch(`${import.meta.env.BASE_URL}api/patients?${params.toString()}`),
            fetch(`${import.meta.env.BASE_URL}api/reports/flagging?${reportParams.toString()}`),
          ]);

      if (!listRes.ok || !reportRes.ok) {
        throw new Error(`HTTP ${listRes.status}/${reportRes.status}`);
      }

      const listData = (await listRes.json()) as PatientsListResponse;
      const reportData = (await reportRes.json()) as {
        rows: PatientSummaryRow[];
        summary: FlagSummaryCounts;
      };

      setRows(listData.rows);
      setTotal(listData.total);
      setSummary(listData.summary);
      setReportRows(reportData.rows);
    } catch {
      const retry = await showErrorDialog({
        whatHappened: 'Data monitoring tidak dapat dimuat',
        why: 'Koneksi ke server database lokal terputus atau server belum merespons.',
        howToFix: 'Pastikan layanan backend berjalan, lalu muat ulang data.',
        retryLabel: 'Muat ulang data',
      });
      if (retry) {
        void fetchMonitoringData();
      }
    } finally {
      setLoading(false);
    }
  }, [debouncedQuery, flagFilter, periodFilter, dateFrom, dateTo, sortBy, sortDir, page, pageSize]);

  useEffect(() => {
    void fetchMonitoringData();
  }, [fetchMonitoringData]);

  const handleOpenDetail = useCallback(async (norm: string) => {
    setModalOpen(true);
    setDetailLoading(true);
    setSelectedDetail(null);

    try {
      const res = await fetch(`${import.meta.env.BASE_URL}api/patients/${encodeURIComponent(norm)}`);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = (await res.json()) as PatientDetailResponse;
      setSelectedDetail(data);
    } catch {
      setModalOpen(false);
      await showErrorDialog({
        whatHappened: `Detail pasien NORM ${norm} gagal dibuka`,
        why: 'Data riwayat periode pasien tidak dapat diambil dari database SQLite.',
        howToFix: 'Periksa koneksi server lokal dan coba buka baris pasien sekali lagi.',
      });
    } finally {
      setDetailLoading(false);
    }
  }, []);

  const handleSortChange = useCallback(
    (col: SortColumn) => {
      if (sortBy === col) {
        setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
      } else {
        setSortBy(col);
        setSortDir('asc');
      }
      setPage(1);
    },
    [sortBy]
  );

  const handleFlagFilterChange = useCallback((next: FlagLevel | 'all') => {
    setFlagFilter(next);
    setPage(1);
  }, []);

  const handlePeriodFilterChange = useCallback((next: number | 'all') => {
    setPeriodFilter(next);
    setPage(1);
  }, []);

  const handleDateFromChange = useCallback(
    (val: string) => {
      if (val && dateTo && val > dateTo) {
        void showErrorDialog({
          whatHappened: 'Rentang tanggal tidak valid',
          why: 'Tanggal mulai tidak boleh lebih besar dari tanggal akhir.',
          howToFix: 'Pilih tanggal mulai yang sama atau sebelum tanggal akhir.',
        });
        return;
      }
      setDateFrom(val);
      setPage(1);
    },
    [dateTo]
  );

  const handleDateToChange = useCallback(
    (val: string) => {
      if (val && dateFrom && val < dateFrom) {
        void showErrorDialog({
          whatHappened: 'Rentang tanggal tidak valid',
          why: 'Tanggal akhir tidak boleh lebih kecil dari tanggal mulai.',
          howToFix: 'Pilih tanggal akhir yang sama atau setelah tanggal mulai.',
        });
        return;
      }
      setDateTo(val);
      setPage(1);
    },
    [dateFrom]
  );

  const handleResetFilters = useCallback(() => {
    setSearchQuery('');
    setDebouncedQuery('');
    setFlagFilter('all');
    setPeriodFilter('all');
    setDateFrom('');
    setDateTo('');
    setSortBy('priority');
    setSortDir('asc');
    setPage(1);
  }, []);

  const applyPresetRange = useCallback(
    (kind: 'last30' | 'thisMonth' | 'clear') => {
      const ref = summary.referenceDate || '2026-11-27';
      if (kind === 'clear') {
        setDateFrom('');
        setDateTo('');
      } else if (kind === 'last30') {
        setDateFrom(addDaysIso(ref, -29));
        setDateTo(ref);
      } else {
        setDateFrom(`${ref.slice(0, 7)}-01`);
        setDateTo(ref);
      }
      setPage(1);
      setDateAnchorEl(null);
    },
    [summary.referenceDate]
  );

  const flaggedReportSubset = useMemo(() => {
    if (flagFilter !== 'all') {
      return reportRows;
    }
    return reportRows.filter((r) => r.flag.level !== 'safe');
  }, [reportRows, flagFilter]);

  const handleExportCsv = useCallback(async () => {
    const count = flaggedReportSubset.length;
    const confirmed = await confirmActionDialog({
      title: 'Ekspor laporan CSV?',
      text: `File CSV berisi ${count} baris data pasien sesuai filter aktif akan diunduh ke perangkat Anda.`,
      confirmLabel: 'Ekspor laporan CSV',
    });

    if (!confirmed) return;

    const params = new URLSearchParams({
      q: debouncedQuery,
      flag: flagFilter,
      period: String(periodFilter),
      dateFrom,
      dateTo,
    });
    window.location.href = `${import.meta.env.BASE_URL}api/reports/flagging.csv?${params.toString()}`;
    notifySuccessToast('Laporan CSV berhasil dibuat');
  }, [flaggedReportSubset.length, flagFilter, debouncedQuery, periodFilter, dateFrom, dateTo]);

  const handlePrintReport = useCallback(() => {
    window.print();
  }, []);

  const dateRangeButtonLabel =
    dateFrom || dateTo
      ? `Rentang ${dateFrom ? formatDateId(dateFrom) : 'awal'} s/d ${dateTo ? formatDateId(dateTo) : 'sekarang'}`
      : summary.referenceDate
        ? `Posisi per ${formatLongDateId(summary.referenceDate)}`
        : 'Pilih rentang tanggal';

  return (
    <>
      <a className="skip-link no-print" href="#main-content">
        Lewati ke konten utama
      </a>

      {/* Header bar */}
      <Box
        component="header"
        className="no-print"
        sx={{
          backgroundColor: '#ffffff',
          borderBottom: '1px solid #d5e1e6',
          position: 'sticky',
          top: 0,
          zIndex: 20,
        }}
      >
        <Container maxWidth="xl" sx={{ py: 1.5 }}>
          <Box
            sx={{
              display: 'flex',
              flexDirection: { xs: 'column', md: 'row' },
              justifyContent: 'space-between',
              alignItems: { xs: 'flex-start', md: 'center' },
              gap: 1.5,
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Box
                sx={{
                  width: 52,
                  height: 52,
                  p: 0.5,
                  borderRadius: '10px',
                  backgroundColor: '#ffffff',
                  border: '1px solid #d5e1e6',
                  display: 'grid',
                  placeItems: 'center',
                  flexShrink: 0,
                }}
              >
                <img
                  src={`${import.meta.env.BASE_URL}logo-rsud-sidoarjo-barat.png`}
                  alt="Logo RSUD Sidoarjo Barat"
                  width={42}
                  height={42}
                  style={{ objectFit: 'contain', display: 'block' }}
                />
              </Box>
              <Box>
                <Typography variant="h1" component="h1" sx={{ fontSize: { xs: '1.15rem', sm: '1.4rem' } }}>
                  Monitoring Periode &amp; Kunjungan Rehabilitasi Medik
                </Typography>
                <Typography variant="body2" sx={{ color: '#47626f' }}>
                  RSUD Sidoarjo Barat · 1 Periode maks. 8x kunjungan (maks. 2x/minggu) atau 30 hari · 1 Siklus = Asesmen Awal s/d Akhir
                </Typography>
              </Box>
            </Box>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, flexWrap: 'wrap' }}>
              <Button
                variant="outlined"
                onClick={(e) => setDateAnchorEl(e.currentTarget)}
                startIcon={<CalendarRange size={16} aria-hidden="true" />}
                aria-expanded={Boolean(dateAnchorEl)}
                sx={{
                  backgroundColor: '#f0f3bd',
                  color: '#0f2936',
                  borderColor: '#c7cd74',
                  fontWeight: 650,
                  '&:hover': {
                    backgroundColor: '#e7ebaa',
                    borderColor: '#05668d',
                  },
                }}
              >
                {dateRangeButtonLabel}
              </Button>

              <Button
                variant="outlined"
                onClick={() => {
                  void fetchMonitoringData(true);
                  notifySuccessToast('Data pemantauan diperbarui');
                }}
                startIcon={<RefreshCw size={15} aria-hidden="true" />}
                sx={{ borderColor: '#d5e1e6', color: '#05668d' }}
              >
                Segarkan data
              </Button>
            </Box>
          </Box>
        </Container>
      </Box>

      {/* Popover pemilih rentang tanggal cepat */}
      <Popover
        open={Boolean(dateAnchorEl)}
        anchorEl={dateAnchorEl}
        onClose={() => setDateAnchorEl(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{
          paper: {
            sx: {
              p: 2.25,
              width: { xs: 300, sm: 340 },
              mt: 1,
              borderRadius: '12px',
              border: '1px solid #d5e1e6',
              boxShadow: '0 16px 36px rgba(15, 41, 54, 0.14)',
            },
          },
        }}
      >
        <Typography sx={{ fontWeight: 700, color: '#0f2936', mb: 0.5 }}>
          Filter rentang tanggal periode
        </Typography>
        <Typography variant="body2" sx={{ color: '#47626f', mb: 1.75 }}>
          Menampilkan periode pasien yang berjalan pada rentang tanggal ini.
        </Typography>
        <Box sx={{ display: 'grid', gap: 1.5 }}>
          <TextField
            label="Dari tanggal"
            type="date"
            size="small"
            value={dateFrom}
            onChange={(e) => handleDateFromChange(e.target.value)}
            fullWidth
            slotProps={{
              inputLabel: { shrink: true },
              htmlInput: { max: dateTo || undefined },
            }}
          />
          <TextField
            label="Sampai tanggal"
            type="date"
            size="small"
            value={dateTo}
            onChange={(e) => handleDateToChange(e.target.value)}
            fullWidth
            slotProps={{
              inputLabel: { shrink: true },
              htmlInput: { min: dateFrom || undefined },
            }}
          />
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            <Button size="small" variant="outlined" onClick={() => applyPresetRange('thisMonth')} sx={{ borderColor: '#d5e1e6', color: '#05668d' }}>
              Bulan ini
            </Button>
            <Button size="small" variant="outlined" onClick={() => applyPresetRange('last30')} sx={{ borderColor: '#d5e1e6', color: '#05668d' }}>
              30 hari terakhir
            </Button>
            <Button size="small" variant="outlined" onClick={() => applyPresetRange('clear')} sx={{ borderColor: '#d5e1e6', color: '#0f2936' }}>
              Semua tanggal
            </Button>
          </Box>
        </Box>
      </Popover>

      {/* Print-only title */}
      <Box
        className="print-only-header"
        sx={{ p: 2, borderBottom: '1px solid #000000', mb: 2, alignItems: 'center', gap: 2 }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <img
            src={`${import.meta.env.BASE_URL}logo-rsud-sidoarjo-barat.png`}
            alt="Logo RSUD Sidoarjo Barat"
            width={52}
            height={52}
            style={{ objectFit: 'contain' }}
          />
          <Box>
            <Typography variant="h1" sx={{ fontSize: '1.2rem' }}>
              RSUD Sidoarjo Barat · Laporan Monitoring Periode &amp; Kunjungan Pasien Rehabilitasi Medik
            </Typography>
            <Typography variant="body2">
              Ketentuan: 1 Periode maks. 8x kunjungan (maks. 2x/minggu) atau 30 hari · Re-Assessment 1 wajib di K4 · 1 Siklus = Asesmen Awal s/d Akhir · {dateRangeButtonLabel}
            </Typography>
          </Box>
        </Box>
      </Box>

      <Container
        component="main"
        id="main-content"
        maxWidth="xl"
        sx={{ py: { xs: 2.5, sm: 3.5 }, display: 'flex', flexDirection: 'column', gap: 3 }}
      >
        {!loading &&
          (summary.overdue > 0 ||
            summary.cycle_limit > 0 ||
            summary.mid_eval > 0 ||
            summary.weeklyWarningCount > 0) && (
            <Alert
              severity={summary.overdue > 0 ? 'error' : 'warning'}
              icon={
                summary.overdue > 0 ? (
                  <AlertOctagon size={20} color="#991b1b" aria-hidden="true" />
                ) : (
                  <AlertTriangle size={20} color="#92400e" aria-hidden="true" />
                )
              }
              sx={{
                borderRadius: '10px',
                border: `1px solid ${summary.overdue > 0 ? '#fca5a5' : '#fcd34d'}`,
                backgroundColor: summary.overdue > 0 ? '#fef2f2' : '#fffbeb',
                color: '#0f2936',
                alignItems: { xs: 'flex-start', md: 'center' },
                '& .MuiAlert-message': { width: '100%' },
              }}
              action={
                <Box className="no-print" sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
                  {summary.overdue > 0 && (
                    <Button
                      size="small"
                      variant={flagFilter === 'overdue' ? 'contained' : 'outlined'}
                      color="error"
                      onClick={() => handleFlagFilterChange(flagFilter === 'overdue' ? 'all' : 'overdue')}
                      sx={{ whiteSpace: 'nowrap', fontWeight: 700 }}
                    >
                      {flagFilter === 'overdue' ? 'Tampilkan semua' : `Lihat Overdue (${summary.overdue})`}
                    </Button>
                  )}
                  {summary.cycle_limit > 0 && (
                    <Button
                      size="small"
                      variant={flagFilter === 'cycle_limit' ? 'contained' : 'outlined'}
                      onClick={() => handleFlagFilterChange(flagFilter === 'cycle_limit' ? 'all' : 'cycle_limit')}
                      sx={{
                        whiteSpace: 'nowrap',
                        fontWeight: 700,
                        borderColor: '#d97706',
                        color: flagFilter === 'cycle_limit' ? '#ffffff' : '#92400e',
                        backgroundColor: flagFilter === 'cycle_limit' ? '#b45309' : 'transparent',
                      }}
                    >
                      {flagFilter === 'cycle_limit' ? 'Tampilkan semua' : `Perlu RA 2 (${summary.cycle_limit})`}
                    </Button>
                  )}
                  {summary.mid_eval > 0 && (
                    <Button
                      size="small"
                      variant={flagFilter === 'mid_eval' ? 'contained' : 'outlined'}
                      onClick={() => handleFlagFilterChange(flagFilter === 'mid_eval' ? 'all' : 'mid_eval')}
                      sx={{
                        whiteSpace: 'nowrap',
                        fontWeight: 700,
                        borderColor: '#05668d',
                        color: flagFilter === 'mid_eval' ? '#ffffff' : '#05668d',
                        backgroundColor: flagFilter === 'mid_eval' ? '#05668d' : 'transparent',
                      }}
                    >
                      {flagFilter === 'mid_eval' ? 'Tampilkan semua' : `Perlu RA 1 (${summary.mid_eval})`}
                    </Button>
                  )}
                </Box>
              }
            >
              <Typography sx={{ fontWeight: 750, fontSize: '0.92rem', color: summary.overdue > 0 ? '#991b1b' : '#92400e' }}>
                Peringatan pemantauan periode aktif
              </Typography>
              <Typography variant="body2" sx={{ color: '#0f2936', mt: 0.25 }}>
                {[
                  summary.overdue > 0
                    ? `${summary.overdue} pasien Overdue (${[
                        summary.overdueVisits > 0 ? `${summary.overdueVisits} melewati 8x kunjungan` : '',
                        summary.overdueDays > 0 ? `${summary.overdueDays} melewati batas waktu 30 hari` : '',
                      ]
                        .filter(Boolean)
                        .join(' & ')})`
                    : '',
                  summary.cycle_limit > 0
                    ? `${summary.cycle_limit} pasien perlu Re-Assessment 2 (K8 / hari ke-30)`
                    : '',
                  summary.mid_eval > 0
                    ? `${summary.mid_eval} pasien perlu Re-Assessment 1 (K4+ belum RA 1 / mendekati 30 hari)`
                    : '',
                  summary.weeklyWarningCount > 0
                    ? `${summary.weeklyWarningCount} pasien melebihi batas 2x kunjungan per minggu`
                    : '',
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </Typography>
            </Alert>
          )}

        <FlagSummaryStrip
          summary={summary}
          activeFilter={flagFilter}
          onFilterChange={handleFlagFilterChange}
        />

        <PatientSummaryTable
          rows={rows}
          total={total}
          page={page}
          pageSize={pageSize}
          loading={loading}
          searchQuery={searchQuery}
          flagFilter={flagFilter}
          periodFilter={periodFilter}
          availablePeriods={summary.availablePeriods}
          hasDateFilter={Boolean(dateFrom || dateTo)}
          sortBy={sortBy}
          sortDir={sortDir}
          onSearchChange={setSearchQuery}
          onFlagFilterChange={handleFlagFilterChange}
          onPeriodFilterChange={handlePeriodFilterChange}
          onSortChange={handleSortChange}
          onPageChange={setPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setPage(1);
          }}
          onResetFilters={handleResetFilters}
          onOpenDetail={(norm) => void handleOpenDetail(norm)}
        />

        <FlaggingReportSection
          summary={summary}
          flaggedRows={flaggedReportSubset}
          activeFilter={flagFilter}
          periodFilter={periodFilter}
          dateFrom={dateFrom}
          dateTo={dateTo}
          onExportCsv={() => void handleExportCsv()}
          onPrintReport={() => void handlePrintReport()}
          onOpenDetail={(norm) => void handleOpenDetail(norm)}
        />
      </Container>

      <PatientDetailModal
        open={modalOpen}
        loading={detailLoading}
        detail={selectedDetail}
        onClose={() => setModalOpen(false)}
      />
    </>
  );
}
