import {
  Box,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { ClipboardList, Download, FileSpreadsheet, Printer } from 'lucide-react';
import {
  FLAG_META,
  FLAG_RULES_MATRIX,
  type FlagLevel,
  type FlagSummaryCounts,
  type PatientSummaryRow,
} from '../../shared/rules';
import { formatDateId } from '../utils/format';
import { CollapsibleSection } from './CollapsibleSection';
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

  const flaggedSubtitleParts = [
    activeFilter === 'all'
      ? 'Menampilkan pasien dengan flag Overdue, Perlu Re-Assessment 2, dan Perlu Re-Assessment 1.'
      : `Mengikuti filter status aktif saat ini (${flaggedRows.length} baris siap ekspor).`,
    periodFilter !== 'all' ? `Periode ke-${periodFilter} (P${periodFilter}).` : '',
    dateFrom || dateTo
      ? `Rentang ${dateFrom ? formatDateId(dateFrom) : 'awal'} s/d ${dateTo ? formatDateId(dateTo) : 'sekarang'}.`
      : '',
  ].filter(Boolean);

  return (
    <Box
      component="section"
      aria-label="Laporan aturan dan daftar pasien flagging"
      sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}
    >
      <CollapsibleSection
        id="modul-report-aturan"
        title="Modul report aturan dan flagging (P & K)"
        subtitle="Ketentuan: 1 Periode maks. 8x kunjungan (maks. 2x/minggu) atau 30 hari · Re-Assessment 1 di K4 · 1 Siklus = Asesmen Awal s/d Akhir."
        icon={<FileSpreadsheet size={18} color="#028090" aria-hidden="true" />}
        defaultOpen={false}
        actions={
          <Box className="no-print" sx={{ display: 'flex', gap: 1.25, flexWrap: 'wrap' }}>
            <Button
              variant="outlined"
              size="small"
              onClick={onPrintReport}
              startIcon={<Printer size={15} aria-hidden="true" />}
              sx={{ borderColor: '#d5e1e6', color: '#0f2936', minHeight: 36 }}
            >
              Cetak laporan
            </Button>
            <Button
              variant="contained"
              size="small"
              onClick={onExportCsv}
              startIcon={<Download size={15} aria-hidden="true" />}
              sx={{ minHeight: 36 }}
            >
              Ekspor CSV
            </Button>
          </Box>
        }
      >
        <Box sx={{ p: { xs: 2, sm: 2.5 } }}>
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
                      <FlagBadge level={rule.level} label={FLAG_META[rule.level].label} compact />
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
        </Box>
      </CollapsibleSection>

      <CollapsibleSection
        id="daftar-pasien-flagging"
        title={`Daftar pasien kena flagging & evaluasi (${flaggedRows.length} pasien)`}
        subtitle={flaggedSubtitleParts.join(' ')}
        icon={<ClipboardList size={18} color="#028090" aria-hidden="true" />}
        defaultOpen={false}
        actions={
          <Typography variant="body2" className="tabular-nums" sx={{ color: '#05668d', fontWeight: 650 }}>
            Evaluasi: {formatDateId(summary.referenceDate)}
          </Typography>
        }
      >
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
                    key={`report-${row.periodId ?? row.patientId}`}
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
                      K{row.kunjunganKe}/8
                    </TableCell>
                    <TableCell className="tabular-nums" sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>
                      S{row.cycleNumber} · P{row.periodeKe}
                    </TableCell>
                    <TableCell className="tabular-nums" sx={{ whiteSpace: 'nowrap' }}>
                      {formatDateId(row.tglAwal)}
                    </TableCell>
                    <TableCell className="tabular-nums" sx={{ whiteSpace: 'nowrap' }}>
                      {formatDateId(row.tglAkhir)}
                    </TableCell>
                    <TableCell>
                      <FlagBadge
                        level={row.flag.level}
                        label={row.flag.level === 'overdue' ? row.flag.shortCode : row.flag.label}
                        compact
                      />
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
      </CollapsibleSection>
    </Box>
  );
}
