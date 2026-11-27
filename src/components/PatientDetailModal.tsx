import { useEffect, useRef } from 'react';
import {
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
import { CalendarDays, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import type { AttendanceStatus, PatientDetailResponse } from '../../shared/rules';
import { formatDateId, formatLongDateId, prefersReducedMotion } from '../utils/format';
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
  return { label: 'Tidak hadir', bg: '#fef2f2', color: '#991b1b', border: '#fca5a5' };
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
      maxWidth="lg"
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
          py: 2,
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
                  label={detail.summary.activeFlag.label}
                />
              </Box>
              <Typography variant="body2" sx={{ color: '#47626f', mt: 0.5 }}>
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
            <Skeleton variant="rounded" height={88} />
            <Skeleton variant="rounded" height={220} />
          </Box>
        ) : (
          <Box ref={bodyRef} sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, pt: 1 }}>
            {/* Ringkasan status siklus aktif */}
            <Paper
              data-modal-block
              sx={{
                p: 2,
                backgroundColor: '#f8fafb',
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', md: '1.3fr 1fr' },
                gap: 2,
                alignItems: 'center',
              }}
            >
              <Box>
                <Typography sx={{ fontSize: '0.8rem', fontWeight: 700, color: '#05668d' }}>
                  Evaluasi aturan Periode {detail.summary.activePeriodNumber} (1P = 8K atau 30 Hari Kalender)
                </Typography>
                <Typography sx={{ fontWeight: 700, color: '#0f2936', mt: 0.35 }}>
                  {detail.summary.activeFlag.trigger}
                </Typography>
                <Typography variant="body2" sx={{ color: '#47626f', mt: 0.4 }}>
                  {detail.summary.activeFlag.recommendation}
                </Typography>
              </Box>

              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                  gap: 1.25,
                }}
              >
                <Box sx={{ p: 1.25, borderRadius: '8px', backgroundColor: '#ffffff', border: '1px solid #d5e1e6' }}>
                  <Typography sx={{ fontSize: '0.72rem', color: '#47626f' }}>Total periode</Typography>
                  <Typography className="tabular-nums" sx={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f2936' }}>
                    P{detail.summary.totalPeriods}
                  </Typography>
                </Box>
                <Box sx={{ p: 1.25, borderRadius: '8px', backgroundColor: '#ffffff', border: '1px solid #d5e1e6' }}>
                  <Typography sx={{ fontSize: '0.72rem', color: '#47626f' }}>Total hadir</Typography>
                  <Typography className="tabular-nums" sx={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f2936' }}>
                    {detail.summary.totalPresentVisits} K
                  </Typography>
                </Box>
                <Box sx={{ p: 1.25, borderRadius: '8px', backgroundColor: '#ffffff', border: '1px solid #d5e1e6' }}>
                  <Typography sx={{ fontSize: '0.72rem', color: '#47626f' }}>Umur siklus</Typography>
                  <Typography className="tabular-nums" sx={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f2936' }}>
                    {detail.summary.activeFlag.daysElapsed} H
                  </Typography>
                </Box>
              </Box>
            </Paper>

            {/* Detail setiap siklus periode & jadwal kunjungannya */}
            {detail.periods.map((period) => {
              const visitPct = Math.min(100, Math.round((period.presentCount / 8) * 100));
              return (
                <Paper key={period.id} data-modal-block sx={{ overflow: 'hidden' }}>
                  <Box
                    sx={{
                      p: 2,
                      backgroundColor: '#f1f6f8',
                      borderBottom: '1px solid #d5e1e6',
                      display: 'flex',
                      flexDirection: { xs: 'column', sm: 'row' },
                      justifyContent: 'space-between',
                      alignItems: { xs: 'flex-start', sm: 'center' },
                      gap: 1.5,
                    }}
                  >
                    <Box>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                        <Typography sx={{ fontWeight: 750, fontSize: '1rem', color: '#0f2936' }}>
                          Periode ke-{period.periodNumber} (P{period.periodNumber})
                        </Typography>
                        <Chip
                          size="small"
                          label={period.status === 'active' ? 'Siklus aktif' : 'Siklus selesai'}
                          sx={{
                            backgroundColor: period.status === 'active' ? '#05668d' : '#ffffff',
                            color: period.status === 'active' ? '#ffffff' : '#0f2936',
                            border: '1px solid #d5e1e6',
                            fontWeight: 650,
                          }}
                        />
                        <FlagBadge level={period.flag.level} label={period.flag.label} compact />
                      </Box>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mt: 0.6, color: '#47626f' }}>
                        <CalendarDays size={14} aria-hidden="true" />
                        <Typography variant="body2" className="tabular-nums">
                          Siklus {formatLongDateId(period.startDate)} s/d {formatLongDateId(period.endDate)} (30 hari kalender)
                        </Typography>
                      </Box>
                    </Box>

                    <Box sx={{ minWidth: { xs: '100%', sm: 220 } }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', mb: 0.5 }}>
                        <span className="tabular-nums" style={{ fontWeight: 700 }}>
                          {period.presentCount} / 8 Kunjungan hadir
                        </span>
                        <span className="tabular-nums" style={{ color: '#47626f' }}>
                          Hari ke-{period.flag.daysElapsed}/30
                        </span>
                      </Box>
                      <LinearProgress
                        variant="determinate"
                        value={visitPct}
                        sx={{
                          height: 7,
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

                  {period.notes && (
                    <Box
                      sx={{
                        px: 2,
                        py: 1.25,
                        borderBottom: '1px solid #d5e1e6',
                        backgroundColor: '#ffffff',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 1,
                      }}
                    >
                      <Info size={15} color="#05668d" aria-hidden="true" />
                      <Typography variant="body2" sx={{ color: '#47626f' }}>
                        {period.notes}
                      </Typography>
                    </Box>
                  )}

                  <TableContainer>
                    <Table size="small" aria-label={`Detail kunjungan Periode ${period.periodNumber}`}>
                      <TableHead>
                        <TableRow>
                          <TableCell sx={{ width: 52 }}>No</TableCell>
                          <TableCell>Tgl Kunjungan</TableCell>
                          <TableCell>Kunjungan ke</TableCell>
                          <TableCell>No. Pendaftaran</TableCell>
                          <TableCell>Status Hadir</TableCell>
                          <TableCell>Tindakan / Terapi</TableCell>
                          <TableCell>Terapis</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {period.visits.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={7} sx={{ py: 3, textAlign: 'center', color: '#47626f' }}>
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
                                <TableCell sx={{ minWidth: 200 }}>{visit.therapySummary}</TableCell>
                                <TableCell sx={{ whiteSpace: 'nowrap' }}>{visit.therapistName}</TableCell>
                              </TableRow>
                            );
                          })
                        )}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </Paper>
              );
            })}
          </Box>
        )}
      </DialogContent>

      <DialogActions
        sx={{
          px: { xs: 2, sm: 3 },
          py: 1.75,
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
