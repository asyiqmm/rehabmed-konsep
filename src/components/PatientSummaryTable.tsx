import {
  Box,
  Button,
  FormControl,
  InputLabel,
  LinearProgress,
  MenuItem,
  Paper,
  Select,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TableSortLabel,
  TextField,
  Typography,
} from '@mui/material';
import { Eye, RotateCcw, Search } from 'lucide-react';
import type { FlagLevel, PatientSummaryRow } from '../../shared/rules';
import { formatDateId } from '../utils/format';
import { FlagBadge } from './FlagBadge';

export type SortColumn =
  | 'priority'
  | 'norm'
  | 'name'
  | 'kunjunganKe'
  | 'periodeKe'
  | 'tglAwal'
  | 'tglAkhir';

interface PatientSummaryTableProps {
  rows: PatientSummaryRow[];
  total: number;
  page: number;
  pageSize: number;
  loading: boolean;
  searchQuery: string;
  flagFilter: FlagLevel | 'all';
  periodFilter: number | 'all';
  availablePeriods: number[];
  hasDateFilter: boolean;
  sortBy: SortColumn;
  sortDir: 'asc' | 'desc';
  onSearchChange: (val: string) => void;
  onFlagFilterChange: (val: FlagLevel | 'all') => void;
  onPeriodFilterChange: (val: number | 'all') => void;
  onSortChange: (col: SortColumn) => void;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  onResetFilters: () => void;
  onOpenDetail: (norm: string) => void;
}

export function PatientSummaryTable({
  rows,
  total,
  page,
  pageSize,
  loading,
  searchQuery,
  flagFilter,
  periodFilter,
  availablePeriods,
  hasDateFilter,
  sortBy,
  sortDir,
  onSearchChange,
  onFlagFilterChange,
  onPeriodFilterChange,
  onSortChange,
  onPageChange,
  onPageSizeChange,
  onResetFilters,
  onOpenDetail,
}: PatientSummaryTableProps) {
  const hasFilter =
    searchQuery.trim() !== '' ||
    flagFilter !== 'all' ||
    periodFilter !== 'all' ||
    hasDateFilter;

  return (
    <Paper sx={{ overflow: 'hidden' }}>
      <Box
        sx={{
          p: { xs: 2, sm: 2.5 },
          borderBottom: '1px solid #d5e1e6',
          display: 'flex',
          flexDirection: 'column',
          gap: 2,
        }}
      >
        <Box
          sx={{
            display: 'flex',
            flexDirection: { xs: 'column', sm: 'row' },
            justifyContent: 'space-between',
            alignItems: { xs: 'flex-start', sm: 'center' },
            gap: 1.5,
          }}
        >
          <Box>
            <Typography variant="h2" component="h2">
              Ringkasan pasien (NORM)
            </Typography>
            <Typography variant="body2" sx={{ color: '#47626f', mt: 0.4 }}>
              Menampilkan periode aktif atau terakhir per pasien. Pilih baris untuk melihat riwayat siklus, status Re-Assessment, dan jadwal kunjungan.
            </Typography>
          </Box>

          {hasFilter && (
            <Button
              variant="outlined"
              onClick={onResetFilters}
              startIcon={<RotateCcw size={15} aria-hidden="true" />}
              sx={{
                borderColor: '#d5e1e6',
                color: '#0f2936',
                whiteSpace: 'nowrap',
                alignSelf: { xs: 'flex-start', sm: 'center' },
              }}
            >
              Reset filter
            </Button>
          )}
        </Box>

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: '1fr',
              sm: 'repeat(3, minmax(0, 1fr))',
            },
            gap: 1.25,
            alignItems: 'center',
          }}
        >
          <TextField
            id="patient-search-input"
            label="Cari NORM atau nama pasien"
            placeholder="00-41-82-01 atau Budi"
            size="small"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            fullWidth
            slotProps={{
              input: {
                startAdornment: <Search size={16} color="#47626f" style={{ marginRight: 8 }} aria-hidden="true" />,
              },
            }}
          />

          <FormControl size="small" fullWidth>
            <InputLabel id="period-filter-label">Filter periode</InputLabel>
            <Select
              labelId="period-filter-label"
              id="period-filter-select"
              label="Filter periode"
              value={periodFilter}
              onChange={(e) => {
                const v = e.target.value;
                onPeriodFilterChange(v === 'all' ? 'all' : Number(v));
              }}
            >
              <MenuItem value="all">Semua periode (aktif/terakhir)</MenuItem>
              {availablePeriods.map((p) => (
                <MenuItem key={p} value={p}>
                  Periode ke-{p} (P{p})
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl size="small" fullWidth>
            <InputLabel id="flag-filter-label">Status flagging</InputLabel>
            <Select
              labelId="flag-filter-label"
              id="flag-filter-select"
              label="Status flagging"
              value={flagFilter}
              onChange={(e) => onFlagFilterChange(e.target.value as FlagLevel | 'all')}
            >
              <MenuItem value="all">Semua status</MenuItem>
              <MenuItem value="overdue">Overdue (&gt; 8x K / &gt; 30 hari)</MenuItem>
              <MenuItem value="cycle_limit">Perlu Re-Assessment 2 (K8 / H30 belum RA 2)</MenuItem>
              <MenuItem value="mid_eval">Perlu Re-Assessment 1 (K4–K7 belum RA 1 / H25–H29)</MenuItem>
              <MenuItem value="safe">Aman (K1–K3 normal, K4+ RA 1, 8K+RA 2 &le; 30H)</MenuItem>
            </Select>
          </FormControl>
        </Box>
      </Box>

      <TableContainer sx={{ width: '100%', overflowX: 'auto' }}>
        <Table aria-label="Tabel ringkasan periode dan kunjungan pasien" size="small">
          <TableHead>
            <TableRow>
              <TableCell sx={{ width: 56 }}>No</TableCell>
              <TableCell sortDirection={sortBy === 'norm' ? sortDir : false}>
                <TableSortLabel
                  active={sortBy === 'norm'}
                  direction={sortBy === 'norm' ? sortDir : 'asc'}
                  onClick={() => onSortChange('norm')}
                >
                  NORM
                </TableSortLabel>
              </TableCell>
              <TableCell sortDirection={sortBy === 'name' ? sortDir : false}>
                <TableSortLabel
                  active={sortBy === 'name'}
                  direction={sortBy === 'name' ? sortDir : 'asc'}
                  onClick={() => onSortChange('name')}
                >
                  Nama
                </TableSortLabel>
              </TableCell>
              <TableCell sortDirection={sortBy === 'kunjunganKe' ? sortDir : false}>
                <TableSortLabel
                  active={sortBy === 'kunjunganKe'}
                  direction={sortBy === 'kunjunganKe' ? sortDir : 'asc'}
                  onClick={() => onSortChange('kunjunganKe')}
                >
                  Kunjungan ke
                </TableSortLabel>
              </TableCell>
              <TableCell sortDirection={sortBy === 'periodeKe' ? sortDir : false}>
                <TableSortLabel
                  active={sortBy === 'periodeKe'}
                  direction={sortBy === 'periodeKe' ? sortDir : 'asc'}
                  onClick={() => onSortChange('periodeKe')}
                >
                  Periode ke
                </TableSortLabel>
              </TableCell>
              <TableCell sortDirection={sortBy === 'tglAwal' ? sortDir : false}>
                <TableSortLabel
                  active={sortBy === 'tglAwal'}
                  direction={sortBy === 'tglAwal' ? sortDir : 'asc'}
                  onClick={() => onSortChange('tglAwal')}
                >
                  Tgl Awal
                </TableSortLabel>
              </TableCell>
              <TableCell sortDirection={sortBy === 'tglAkhir' ? sortDir : false}>
                <TableSortLabel
                  active={sortBy === 'tglAkhir'}
                  direction={sortBy === 'tglAkhir' ? sortDir : 'asc'}
                  onClick={() => onSortChange('tglAkhir')}
                >
                  Tgl Akhir
                </TableSortLabel>
              </TableCell>
              <TableCell>Status flagging</TableCell>
              <TableCell align="right" className="no-print">
                Detail
              </TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {loading ? (
              Array.from({ length: 6 }).map((_, idx) => (
                <TableRow key={`skeleton-${idx}`}>
                  {Array.from({ length: 9 }).map((__, colIdx) => (
                    <TableCell key={colIdx}>
                      <Skeleton variant="text" height={24} />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} sx={{ py: 5, textAlign: 'center' }}>
                  <Typography sx={{ fontWeight: 700, mb: 0.5, color: '#0f2936' }}>
                    Tidak ada pasien yang cocok dengan pencarian Anda
                  </Typography>
                  <Typography variant="body2" sx={{ color: '#47626f', mb: 2 }}>
                    Coba ubah nomor NORM, nama pasien, atau bersihkan filter status flagging yang aktif.
                  </Typography>
                  {hasFilter && (
                    <Button
                      variant="contained"
                      onClick={onResetFilters}
                      startIcon={<RotateCcw size={15} aria-hidden="true" />}
                    >
                      Tampilkan semua pasien
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ) : (
              rows.map((row) => {
                const progressPct = Math.min(100, Math.round((row.kunjunganKe / 8) * 100));
                const barColor =
                  row.flag.level === 'overdue'
                    ? '#b91c1c'
                    : row.flag.level === 'cycle_limit'
                      ? '#d97706'
                      : row.flag.level === 'mid_eval'
                        ? '#028090'
                        : '#02c39a';

                return (
                  <TableRow
                    key={row.periodId ?? `${row.patientId}-${row.periodeKe}-${row.tglAwal}`}
                    hover
                    onClick={() => onOpenDetail(row.norm)}
                    sx={{
                      cursor: 'pointer',
                      '&:hover': {
                        backgroundColor: '#f1f6f8',
                      },
                    }}
                  >
                    <TableCell className="tabular-nums" sx={{ color: '#47626f', fontWeight: 600 }}>
                      {row.no}
                    </TableCell>
                    <TableCell className="tabular-nums" sx={{ fontWeight: 700, color: '#05668d', whiteSpace: 'nowrap' }}>
                      {row.norm}
                    </TableCell>
                    <TableCell sx={{ minWidth: 200, maxWidth: 280 }}>
                      <Typography
                        sx={{
                          fontWeight: 650,
                          fontSize: '0.88rem',
                          color: '#0f2936',
                          lineHeight: 1.35,
                        }}
                      >
                        {row.name}
                      </Typography>
                      <Typography variant="body2" sx={{ color: '#47626f', fontSize: '0.76rem' }}>
                        {row.insuranceType} · {row.primaryDiagnosis}
                      </Typography>
                    </TableCell>
                    <TableCell sx={{ minWidth: 120 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
                        <Typography className="tabular-nums" sx={{ fontWeight: 750, fontSize: '0.88rem' }}>
                          K{row.kunjunganKe} / 8
                        </Typography>
                      </Box>
                      <LinearProgress
                        variant="determinate"
                        value={progressPct}
                        aria-label={`Progres ${row.kunjunganKe} dari 8 kunjungan`}
                        sx={{
                          mt: 0.6,
                          height: 6,
                          borderRadius: 99,
                          backgroundColor: '#e2ebef',
                          '& .MuiLinearProgress-bar': {
                            backgroundColor: barColor,
                            borderRadius: 99,
                          },
                        }}
                      />
                    </TableCell>
                    <TableCell className="tabular-nums" sx={{ whiteSpace: 'nowrap' }}>
                      <Box sx={{ fontWeight: 700 }}>Periode {row.periodeKe}</Box>
                      <Typography sx={{ fontSize: '0.73rem', color: '#47626f' }}>
                        Siklus {row.cycleNumber}
                        {row.periodCode ? ` · ${row.periodCode}` : ''}
                      </Typography>
                    </TableCell>
                    <TableCell className="tabular-nums" sx={{ whiteSpace: 'nowrap' }}>
                      {formatDateId(row.tglAwal)}
                    </TableCell>
                    <TableCell className="tabular-nums" sx={{ whiteSpace: 'nowrap' }}>
                      <Box>{formatDateId(row.tglAkhir)}</Box>
                      <Typography sx={{ fontSize: '0.74rem', color: '#47626f' }}>
                        Hari ke-{row.flag.daysElapsed}/30
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <FlagBadge
                        level={row.flag.level}
                        label={row.flag.level === 'overdue' ? row.flag.shortCode : row.flag.label}
                        compact
                      />
                      {row.weeklyLimitWarnings.length > 0 && (
                        <Typography sx={{ fontSize: '0.72rem', color: '#92400e', fontWeight: 650, mt: 0.4 }}>
                          Peringatan: melebihi 2x/minggu
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell align="right" className="no-print">
                      <Button
                        size="small"
                        variant="outlined"
                        startIcon={<Eye size={14} aria-hidden="true" />}
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenDetail(row.norm);
                        }}
                        aria-label={`Lihat detail pasien ${row.name}`}
                        sx={{
                          borderColor: '#d5e1e6',
                          color: '#05668d',
                          minHeight: 36,
                          whiteSpace: 'nowrap',
                          '&:hover': {
                            borderColor: '#05668d',
                            backgroundColor: '#f1f6f8',
                          },
                        }}
                      >
                        Lihat detail
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <TablePagination
        component="div"
        count={total}
        page={Math.max(0, page - 1)}
        onPageChange={(_e, nextZeroPage) => onPageChange(nextZeroPage + 1)}
        rowsPerPage={pageSize}
        onRowsPerPageChange={(e) => onPageSizeChange(Number.parseInt(e.target.value, 10))}
        rowsPerPageOptions={[15, 25, 50, 100]}
        labelRowsPerPage="Baris per halaman"
        labelDisplayedRows={({ from, to, count }) => `${from} s/d ${to} dari ${count} pasien`}
      />
    </Paper>
  );
}
