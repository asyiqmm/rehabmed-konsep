import { useEffect, useRef } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  LinearProgress,
  Paper,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { AlertOctagon, AlertTriangle, CalendarDays, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import type { AttendanceStatus, PatientDetailResponse } from '../../shared/rules';
import { formatDateId, formatLongDateId, prefersReducedMotion } from '../utils/format';
import { CollapsibleSection } from './CollapsibleSection';
import { FlagBadge } from './FlagBadge';

interface PatientDetailModalProps {
  open: boolean;
  loading: boolean;
  detail: PatientDetailResponse | null;
  onClose: () => void;
}

function attendanceLabel(status: AttendanceStatus): {
  label: string;
  bg: string;
  color: string;
  border: string;
} {
  if (status === 'present') {
    return { label: 'Hadir', bg: '#e6faf5', color: '#0f2936', border: '#02c39a' };
  }
  if (status === 'rescheduled') {
    return { label: 'Jadwal ulang', bg: '#f0f3bd', color: '#0f2936', border: '#c7cd74' };
  }
  if (status === 'non_session') {
    return { label: 'Non-sesi / Konsul', bg: '#f1f6f8', color: '#0f2936', border: '#d5e1e6' };
  }
  return { label: 'Tidak hadir', bg: '#fef2f2', color: '#991b1b', border: '#fca5a5' };
}

function assessmentTagStyle(tag: string): { bg: string; color: string; border: string } {
  if (tag === 'Asesmen Awal') {
    return { bg: '#e0f2fe', color: '#075985', border: '#7dd3fc' };
  }
  if (tag === 'Re-Assessment 1') {
    return { bg: '#f0f3bd', color: '#0f2936', border: '#c7cd74' };
  }
  if (tag === 'Re-Assessment 2') {
    return { bg: '#fef3c7', color: '#92400e', border: '#fcd34d' };
  }
  return { bg: '#e6faf5', color: '#0f2936', border: '#02c39a' };
}

export function PatientDetailModal({
  open,
  loading,
  detail,
  onClose,
}: PatientDetailModalProps) {
  const bodyRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open || loading || !detail || prefersReducedMotion() || !bodyRef.current) return;
    let cancelled = false;
    void import('animejs').then((mod) => {
      if (cancelled || !bodyRef.current) return;
      const items = bodyRef.current.querySelectorAll('[data-modal-block]');
      if ('animate' in mod && typeof mod.animate === 'function' && typeof mod.stagger === 'function') {
        mod.animate(items, {
          opacity: [0, 1],
          translateY: [8, 0],
          duration: 320,
          delay: mod.stagger(60),
          ease: 'outCubic',
        });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [open, loading, detail]);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="xl"
      aria-labelledby="patient-detail-dialog-title"
    >
      <DialogTitle
        id="patient-detail-dialog-title"
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: 2,
          borderBottom: '1px solid #d5e1e6',
          backgroundColor: '#f8fafb',
          py: 1.75,
          px: { xs: 2, sm: 3 },
        }}
      >
        <Box>
          {loading || !detail ? (
            <Skeleton width={260} height={30} />
          ) : (
            <>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, flexWrap: 'wrap' }}>
                <Typography component="span" sx={{ fontWeight: 750, fontSize: '1.15rem', color: '#0f2936' }}>
                  {detail.patient.name}
                </Typography>
                <Chip
                  label={`NORM ${detail.patient.norm}`}
                  size="small"
                  className="tabular-nums"
                  sx={{
                    backgroundColor: '#05668d',
                    color: '#ffffff',
                    fontWeight: 700,
                    borderRadius: '6px',
                  }}
                />
                <FlagBadge
                  level={detail.summary.activeFlag.level}
                  label={
                    detail.summary.activeFlag.level === 'overdue'
                      ? detail.summary.activeFlag.shortCode
                      : detail.summary.activeFlag.label
                  }
                />
              </Box>
              <Typography variant="body2" sx={{ color: '#47626f', mt: 0.4 }}>
                {detail.patient.gender === 'L' ? 'Laki-laki' : 'Perempuan'} · Penjamin {detail.patient.insuranceType} ·{' '}
                {detail.patient.primaryDiagnosis}
              </Typography>
            </>
          )}
        </Box>

        <IconButton
          onClick={onClose}
          aria-label="Tutup detail pasien"
          sx={{
            color: '#0f2936',
            border: '1px solid #d5e1e6',
            borderRadius: '8px',
            minWidth: 40,
            minHeight: 40,
          }}
        >
          <X size={18} aria-hidden="true" />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ p: { xs: 2, sm: 3 }, backgroundColor: '#ffffff' }}>
        {loading || !detail ? (
          <Box sx={{ display: 'grid', gap: 2, pt: 1 }}>
            <Skeleton variant="rounded" height={64} />
            <Skeleton variant="rounded" height={240} />
          </Box>
        ) : (
          <Box ref={bodyRef} sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
            {/* Ringkasan super ringkas status aktif */}
            {detail.summary.activeFlag.level !== 'safe' ? (
              <Alert
                data-modal-block
                severity={detail.summary.activeFlag.level === 'overdue' ? 'error' : 'warning'}
                icon={
                  detail.summary.activeFlag.level === 'overdue' ? (
                    <AlertOctagon size={18} color="#991b1b" aria-hidden="true" />
                  ) : (
                    <AlertTriangle size={18} color="#92400e" aria-hidden="true" />
                  )
                }
                sx={{
                  borderRadius: '9px',
                  border: `1px solid ${detail.summary.activeFlag.level === 'overdue' ? '#fca5a5' : '#fcd34d'}`,
                  backgroundColor: detail.summary.activeFlag.level === 'overdue' ? '#fef2f2' : '#fffbeb',
                  color: '#0f2936',
                  py: 0.75,
                  '& .MuiAlert-message': { width: '100%' },
                }}
              >
                <Box
                  sx={{
                    display: 'flex',
                    flexDirection: { xs: 'column', md: 'row' },
                    justifyContent: 'space-between',
                    alignItems: { xs: 'flex-start', md: 'center' },
                    gap: 1,
                  }}
                >
                  <Box>
                    <Typography
                      sx={{
                        fontWeight: 750,
                        fontSize: '0.88rem',
                        color: detail.summary.activeFlag.level === 'overdue' ? '#991b1b' : '#92400e',
                      }}
                    >
                      {detail.summary.activeFlag.trigger}
                    </Typography>
                    <Typography variant="body2" sx={{ color: '#0f2936' }}>
                      {detail.summary.activeFlag.recommendation}
                    </Typography>
                  </Box>
                  <Box className="tabular-nums" sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap', flexShrink: 0 }}>
                    <Chip size="small" label={`${detail.summary.totalCycles}S / ${detail.summary.totalPeriods}P`} sx={{ fontWeight: 700, backgroundColor: '#ffffff', border: '1px solid #d5e1e6' }} />
                    <Chip size="small" label={`Hadir ${detail.summary.totalPresentVisits} K`} sx={{ fontWeight: 700, backgroundColor: '#ffffff', border: '1px solid #d5e1e6' }} />
                    <Chip size="small" label={`Umur ${detail.summary.activeFlag.daysElapsed}/30 H`} sx={{ fontWeight: 700, backgroundColor: '#ffffff', border: '1px solid #d5e1e6' }} />
                  </Box>
                </Box>
              </Alert>
            ) : (
              <Paper
                data-modal-block
                sx={{
                  px: 2,
                  py: 1.25,
                  backgroundColor: '#e6faf5',
                  borderColor: '#02c39a',
                  display: 'flex',
                  flexDirection: { xs: 'column', md: 'row' },
                  justifyContent: 'space-between',
                  alignItems: { xs: 'flex-start', md: 'center' },
                  gap: 1,
                }}
              >
                <Typography sx={{ fontSize: '0.88rem', fontWeight: 650, color: '#0f2936' }}>
                  {detail.summary.activeFlag.trigger}
                </Typography>
                <Box className="tabular-nums" sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap', flexShrink: 0 }}>
                  <Chip size="small" label={`${detail.summary.totalCycles}S / ${detail.summary.totalPeriods}P`} sx={{ fontWeight: 700, backgroundColor: '#ffffff', border: '1px solid #d5e1e6' }} />
                  <Chip size="small" label={`Hadir ${detail.summary.totalPresentVisits} K`} sx={{ fontWeight: 700, backgroundColor: '#ffffff', border: '1px solid #d5e1e6' }} />
                  <Chip size="small" label={`Umur ${detail.summary.activeFlag.daysElapsed}/30 H`} sx={{ fontWeight: 700, backgroundColor: '#ffffff', border: '1px solid #d5e1e6' }} />
                </Box>
              </Paper>
            )}

            {/* Detail setiap periode (dropdown untuk periode lama, terbuka otomatis untuk periode terakhir) */}
            {detail.periods.map((period, idx) => {
              const visitPct = Math.min(100, Math.round((period.presentCount / 8) * 100));
              const periodTitle = `Periode ${period.periodNumber} · Siklus ${period.cycleNumber}${period.periodCode ? ` (${period.periodCode})` : ''}`;
              const periodSubtitle = `${formatLongDateId(period.startDate)} s/d ${formatLongDateId(period.endDate)} · ${period.presentCount}/8 K · Hari ke-${period.flag.daysElapsed}/30`;

              return (
                <Box key={period.id} data-modal-block>
                  <CollapsibleSection
                    id={`detail-periode-${period.id}`}
                    title={periodTitle}
                    subtitle={periodSubtitle}
                    icon={<CalendarDays size={17} color="#028090" aria-hidden="true" />}
                    defaultOpen={idx === 0}
                    actions={
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, flexWrap: 'wrap' }}>
                        <Chip
                          size="small"
                          label={period.status === 'active' ? 'Aktif' : 'Selesai'}
                          sx={{
                            backgroundColor: period.status === 'active' ? '#05668d' : '#ffffff',
                            color: period.status === 'active' ? '#ffffff' : '#0f2936',
                            border: '1px solid #d5e1e6',
                            fontWeight: 650,
                          }}
                        />
                        <FlagBadge
                          level={period.flag.level}
                          label={period.flag.level === 'overdue' ? period.flag.shortCode : period.flag.label}
                          compact
                        />
                        <Chip
                          size="small"
                          label={period.hasReassessment1 ? 'RA 1: Sudah' : 'RA 1: Belum'}
                          sx={{
                            backgroundColor: period.hasReassessment1 ? '#e6faf5' : '#ffffff',
                            color: '#0f2936',
                            border: `1px solid ${period.hasReassessment1 ? '#02c39a' : '#d5e1e6'}`,
                            fontWeight: 600,
                          }}
                        />
                        <Chip
                          size="small"
                          label={period.hasReassessment2 ? 'RA 2: Sudah' : 'RA 2: Belum'}
                          sx={{
                            backgroundColor: period.hasReassessment2 ? '#e6faf5' : '#ffffff',
                            color: '#0f2936',
                            border: `1px solid ${period.hasReassessment2 ? '#02c39a' : '#d5e1e6'}`,
                            fontWeight: 600,
                          }}
                        />
                      </Box>
                    }
                  >
                    <Box
                      sx={{
                        px: 2,
                        py: 1.25,
                        borderBottom: '1px solid #d5e1e6',
                        backgroundColor: '#ffffff',
                        display: 'flex',
                        flexDirection: { xs: 'column', sm: 'row' },
                        justifyContent: 'space-between',
                        alignItems: { xs: 'flex-start', sm: 'center' },
                        gap: 1.5,
                      }}
                    >
                      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.35 }}>
                        {period.notes && (
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                            <Info size={14} color="#05668d" aria-hidden="true" />
                            <Typography variant="body2" sx={{ color: '#47626f' }}>
                              {period.notes}
                            </Typography>
                          </Box>
                        )}
                        {period.weeklyLimitWarnings.length > 0 && (
                          <Typography variant="body2" sx={{ color: '#92400e', fontWeight: 650 }}>
                            Peringatan frekuensi (&gt; 2x/minggu): {period.weeklyLimitWarnings.join(', ')}
                          </Typography>
                        )}
                      </Box>

                      <Box sx={{ minWidth: { xs: '100%', sm: 220 } }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', mb: 0.4 }}>
                          <span className="tabular-nums" style={{ fontWeight: 700 }}>
                            {period.presentCount} / 8 Kunjungan
                          </span>
                          <span className="tabular-nums" style={{ color: '#47626f' }}>
                            Hari ke-{period.flag.daysElapsed}/30
                          </span>
                        </Box>
                        <LinearProgress
                          variant="determinate"
                          value={visitPct}
                          sx={{
                            height: 6,
                            borderRadius: 99,
                            backgroundColor: '#d5e1e6',
                            '& .MuiLinearProgress-bar': {
                              backgroundColor:
                                period.flag.level === 'overdue'
                                  ? '#b91c1c'
                                  : period.flag.level === 'cycle_limit'
                                    ? '#d97706'
                                    : '#028090',
                              borderRadius: 99,
                            },
                          }}
                        />
                      </Box>
                    </Box>

                    <TableContainer sx={{ overflowX: 'auto' }}>
                      <Table size="small" aria-label={`Detail kunjungan Periode ${period.periodNumber}`}>
                        <TableHead>
                          <TableRow>
                            <TableCell sx={{ width: 48 }}>No</TableCell>
                            <TableCell>Tgl Kunjungan</TableCell>
                            <TableCell>Kunjungan ke</TableCell>
                            <TableCell>No. Pendaftaran</TableCell>
                            <TableCell>Status Hadir</TableCell>
                            <TableCell>Keterangan Asesmen</TableCell>
                            <TableCell>Tindakan / Terapi</TableCell>
                            <TableCell>Dokter</TableCell>
                            <TableCell>Terapis</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {period.visits.length === 0 ? (
                            <TableRow>
                              <TableCell colSpan={9} sx={{ py: 3, textAlign: 'center', color: '#47626f' }}>
                                Belum ada jadwal kunjungan tercatat pada Periode {period.periodNumber}.
                              </TableCell>
                            </TableRow>
                          ) : (
                            period.visits.map((visit, vIdx) => {
                              const att = attendanceLabel(visit.attendanceStatus);
                              return (
                                <TableRow key={visit.id}>
                                  <TableCell className="tabular-nums" sx={{ color: '#47626f' }}>
                                    {vIdx + 1}
                                  </TableCell>
                                  <TableCell className="tabular-nums" sx={{ whiteSpace: 'nowrap', fontWeight: 600 }}>
                                    {formatDateId(visit.visitDate)}
                                  </TableCell>
                                  <TableCell className="tabular-nums" sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>
                                    {visit.visitSequenceInPeriod !== null ? `K${visit.visitSequenceInPeriod}` : '-'}
                                  </TableCell>
                                  <TableCell className="tabular-nums" sx={{ whiteSpace: 'nowrap' }}>
                                    <Box sx={{ fontWeight: 600 }}>{visit.registrationNo}</Box>
                                    {visit.sepNo && (
                                      <Typography sx={{ fontSize: '0.72rem', color: '#47626f' }}>
                                        SEP {visit.sepNo}
                                      </Typography>
                                    )}
                                  </TableCell>
                                  <TableCell>
                                    <Box
                                      component="span"
                                      sx={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: 0.5,
                                        px: 1,
                                        py: 0.35,
                                        borderRadius: '999px',
                                        fontSize: '0.75rem',
                                        fontWeight: 650,
                                        backgroundColor: att.bg,
                                        color: att.color,
                                        border: `1px solid ${att.border}`,
                                        whiteSpace: 'nowrap',
                                      }}
                                    >
                                      {visit.attendanceStatus === 'present' ? (
                                        <CheckCircle2 size={13} aria-hidden="true" />
                                      ) : (
                                        <XCircle size={13} aria-hidden="true" />
                                      )}
                                      <span>{att.label}</span>
                                    </Box>
                                  </TableCell>
                                  <TableCell sx={{ minWidth: 150 }}>
                                    {visit.assessmentTags.length === 0 ? (
                                      <Typography variant="body2" sx={{ color: '#47626f' }}>
                                        -
                                      </Typography>
                                    ) : (
                                      <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                                        {visit.assessmentTags.map((tag) => {
                                          const style = assessmentTagStyle(tag);
                                          return (
                                            <Chip
                                              key={tag}
                                              size="small"
                                              label={tag}
                                              sx={{
                                                backgroundColor: style.bg,
                                                color: style.color,
                                                border: `1px solid ${style.border}`,
                                                fontWeight: 700,
                                                fontSize: '0.72rem',
                                                height: 24,
                                              }}
                                            />
                                          );
                                        })}
                                      </Box>
                                    )}
                                  </TableCell>
                                  <TableCell sx={{ minWidth: 200 }}>{visit.therapySummary}</TableCell>
                                  <TableCell sx={{ minWidth: 160 }}>{visit.doctorName}</TableCell>
                                  <TableCell sx={{ minWidth: 160 }}>{visit.therapistName}</TableCell>
                                </TableRow>
                              );
                            })
                          )}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  </CollapsibleSection>
                </Box>
              );
            })}
          </Box>
        )}
      </DialogContent>

      <DialogActions
        sx={{
          px: { xs: 2, sm: 3 },
          py: 1.5,
          borderTop: '1px solid #d5e1e6',
          backgroundColor: '#f8fafb',
        }}
      >
        <Button variant="contained" onClick={onClose}>
          Tutup detail
        </Button>
      </DialogActions>
    </Dialog>
  );
}
