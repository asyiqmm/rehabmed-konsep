import {
  Box,
  Button,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { Download, FileSpreadsheet, Printer } from 'lucide-react';
import {
  FLAG_RULES_MATRIX,
  type FlagLevel,
  type FlagSummaryCounts,
  type PatientSummaryRow,
} from '../../shared/rules';
import { formatDateId } from '../utils/format';
import { FlagBadge } from './FlagBadge';

interface FlaggingReportSectionProps {
  summary: FlagSummaryCounts;
  flaggedRows: PatientSummaryRow[];
  activeFilter: FlagLevel | 'all';
  periodFilter: number | 'all';
  dateFrom: string;
  dateTo: string;
  onExportCsv: () => void;
  onPrintReport: () => void;
  onOpenDetail: (norm: string) => void;
}

export function FlaggingReportSection({
  summary,
  flaggedRows,
  activeFilter,
  periodFilter,
  dateFrom,
  dateTo,
  onExportCsv,
  onPrintReport,
  onOpenDetail,
}: FlaggingReportSectionProps) {
  const countsByLevel: Record<FlagLevel, number> = {
    overdue: summary.overdue,
    cycle_limit: summary.cycle_limit,
    mid_eval: summary.mid_eval,
    safe: summary.safe,
  };

  return (
    <Box
      component="section"
      aria-labelledby="report-flagging-heading"
      sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}
    >
      {/* Header Modul Report */}
      <Paper sx={{ p: { xs: 2, sm: 2.5 } }}>
        <Box
          sx={{
            display: 'flex',
            flexDirection: { xs: 'column', sm: 'row' },
            justifyContent: 'space-between',
            alignItems: { xs: 'flex-start', sm: 'center' },
            gap: 2,
            mb: 2,
          }}
        >
          <Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <FileSpreadsheet size={18} color="#028090" aria-hidden="true" />
              <Typography id="report-flagging-heading" variant="h2" component="h2">
                Modul report aturan dan flagging (P &amp; K)
              </Typography>
            </Box>
            <Typography variant="body2" sx={{ color: '#47626f', mt: 0.4 }}>
              Aturan baku: 1 Periode (P) = 8 Kunjungan (K) atau 30 Hari Kalender; 1 Siklus = Jadwal kunjungan dari Tanggal Awal s/d Tanggal Akhir Periode.
            </Typography>
          </Box>

          <Box className="no-print" sx={{ display: 'flex', gap: 1.25, flexWrap: 'wrap' }}>
            <Button
              variant="outlined"
              onClick={onPrintReport}
              startIcon={<Printer size={16} aria-hidden="true" />}
              sx={{ borderColor: '#d5e1e6', color: '#0f2936' }}
            >
              Cetak laporan
            </Button>
            <Button
              variant="contained"
              onClick={onExportCsv}
              startIcon={<Download size={16} aria-hidden="true" />}
            >
              Ekspor CSV
            </Button>
          </Box>
        </Box>

        {/* Matriks 4 Aturan & Flagging */}
        <TableContainer sx={{ border: '1px solid #d5e1e6', borderRadius: '9px' }}>
          <Table size="small" aria-label="Matriks aturan dan flagging periode kunjungan">
            <TableHead>
              <TableRow>
                <TableCell sx={{ width: 80 }}>Kode</TableCell>
                <TableCell>Level flag</TableCell>
                <TableCell>Kondisi pemicu (P &amp; K)</TableCell>
                <TableCell>Keterangan tindak lanjut</TableCell>
                <TableCell align="right">Jumlah pasien</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {FLAG_RULES_MATRIX.map((rule) => (
                <TableRow key={rule.code}>
                  <TableCell className="tabular-nums" sx={{ fontWeight: 700, color: '#05668d' }}>
                    {rule.code}
                  </TableCell>
                  <TableCell>
                    <FlagBadge level={rule.level} label={rule.title.split(' / ')[0]} compact />
                  </TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>{rule.formula}</TableCell>
                  <TableCell sx={{ color: '#47626f' }}>{rule.description}</TableCell>
                  <TableCell align="right" className="tabular-nums" sx={{ fontWeight: 800 }}>
                    {countsByLevel[rule.level]}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      {/* Tabel Output Report Terfilter */}
      <Paper sx={{ overflow: 'hidden' }}>
        <Box
          sx={{
            px: { xs: 2, sm: 2.5 },
            py: 1.75,
            borderBottom: '1px solid #d5e1e6',
            backgroundColor: '#f1f6f8',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 1,
          }}
        >
          <Box>
            <Typography sx={{ fontWeight: 700, color: '#0f2936' }}>
              Daftar pasien kena flagging &amp; evaluasi ({flaggedRows.length} pasien)
            </Typography>
            <Typography variant="body2" sx={{ color: '#47626f' }}>
              {activeFilter === 'all'
                ? 'Menampilkan pasien dengan flag Overdue, Batas Siklus, dan Evaluasi Tengah.'
                : `Mengikuti filter status aktif saat ini (${flaggedRows.length} baris siap ekspor).`}
              {periodFilter !== 'all' ? ` Periode ke-${periodFilter} (P${periodFilter}).` : ''}
              {dateFrom || dateTo
                ? ` Rentang ${dateFrom ? formatDateId(dateFrom) : 'awal'} s/d ${dateTo ? formatDateId(dateTo) : 'sekarang'}.`
                : ''}
            </Typography>
          </Box>
          <Typography variant="body2" className="tabular-nums" sx={{ color: '#05668d', fontWeight: 650 }}>
            Tanggal evaluasi: {formatDateId(summary.referenceDate)}
          </Typography>
        </Box>

        <TableContainer>
          <Table size="small" aria-label="Daftar laporan pasien dengan flagging">
            <TableHead>
              <TableRow>
                <TableCell sx={{ width: 52 }}>No</TableCell>
                <TableCell>NORM</TableCell>
                <TableCell>Nama</TableCell>
                <TableCell>Kunjungan ke</TableCell>
                <TableCell>Periode ke</TableCell>
                <TableCell>Tgl Awal</TableCell>
                <TableCell>Tgl Akhir</TableCell>
                <TableCell>Flagging</TableCell>
                <TableCell>Pemicu aturan</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {flaggedRows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} sx={{ py: 4, textAlign: 'center', color: '#47626f' }}>
                    Tidak ada pasien pada kategori laporan ini. Ubah filter status di atas untuk melihat kelompok pasien lain.
                  </TableCell>
                </TableRow>
              ) : (
                flaggedRows.slice(0, 25).map((row, idx) => (
                  <TableRow
                    key={`report-${row.patientId}`}
                    hover
                    onClick={() => onOpenDetail(row.norm)}
                    sx={{ cursor: 'pointer' }}
                  >
                    <TableCell className="tabular-nums">{idx + 1}</TableCell>
                    <TableCell className="tabular-nums" sx={{ fontWeight: 700, color: '#05668d', whiteSpace: 'nowrap' }}>
                      {row.norm}
                    </TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>{row.name}</TableCell>
                    <TableCell className="tabular-nums" sx={{ fontWeight: 700 }}>
                      K{row.kunjunganKe}
                    </TableCell>
                    <TableCell className="tabular-nums" sx={{ fontWeight: 700 }}>
                      P{row.periodeKe}
                    </TableCell>
                    <TableCell className="tabular-nums" sx={{ whiteSpace: 'nowrap' }}>
                      {formatDateId(row.tglAwal)}
                    </TableCell>
                    <TableCell className="tabular-nums" sx={{ whiteSpace: 'nowrap' }}>
                      {formatDateId(row.tglAkhir)}
                    </TableCell>
                    <TableCell>
                      <FlagBadge level={row.flag.level} label={row.flag.label} compact />
                    </TableCell>
                    <TableCell sx={{ color: '#47626f', minWidth: 230 }}>{row.flag.trigger}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>

        {flaggedRows.length > 25 && (
          <Box sx={{ px: 2.5, py: 1.25, borderTop: '1px solid #d5e1e6', backgroundColor: '#f8fafb' }}>
            <Typography variant="body2" sx={{ color: '#47626f' }}>
              Pratinjau laporan menampilkan 25 baris teratas. Klik <strong>Ekspor CSV</strong> untuk mengunduh seluruh {flaggedRows.length} baris.
            </Typography>
          </Box>
        )}
      </Paper>
    </Box>
  );
}
