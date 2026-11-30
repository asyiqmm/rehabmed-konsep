import { useEffect, useRef } from 'react';
import { Box, ButtonBase, Paper, Typography } from '@mui/material';
import { Activity, AlertOctagon, AlertTriangle, CheckCircle2, Clock, Users } from 'lucide-react';
import type { FlagLevel, FlagSummaryCounts } from '../../shared/rules';
import { prefersReducedMotion } from '../utils/format';
import { CollapsibleSection } from './CollapsibleSection';

interface FlagSummaryStripProps {
  summary: FlagSummaryCounts;
  activeFilter: FlagLevel | 'all';
  onFilterChange: (next: FlagLevel | 'all') => void;
}

export function FlagSummaryStrip({
  summary,
  activeFilter,
  onFilterChange,
}: FlagSummaryStripProps) {
  const stripRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (prefersReducedMotion() || !stripRef.current) return;
    let cancelled = false;
    void import('animejs').then((mod) => {
      if (cancelled || !stripRef.current) return;
      const nodes = stripRef.current.querySelectorAll('[data-anim-card]');
      if ('animate' in mod && typeof mod.animate === 'function' && typeof mod.stagger === 'function') {
        mod.animate(nodes, {
          opacity: [0, 1],
          translateY: [10, 0],
          duration: 380,
          delay: mod.stagger(55),
          ease: 'outCubic',
        });
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const urgentCount = summary.overdue + summary.cycle_limit;
  const compactSummary = `Total ${summary.totalPatients} pasien · Overdue ${summary.overdue} · Perlu RA 2: ${summary.cycle_limit} · Perlu RA 1: ${summary.mid_eval} · Aman ${summary.safe} · ${summary.totalVisitsToday} kunjungan hari ini`;

  return (
    <CollapsibleSection
      id="ringkasan-status"
      title="Ringkasan Status"
      subtitle={compactSummary}
      icon={<Activity size={18} color="#028090" aria-hidden="true" />}
      defaultOpen={false}
    >
      <Box
        ref={stripRef}
        sx={{
          p: { xs: 2, sm: 2.5 },
          backgroundColor: '#f8fafb',
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: '1.35fr 1fr' },
          gap: 2,
        }}
      >
      {/* Lead block: Prioritas tindak lanjut siklus (memecah simetri kartu seragam) */}
      <Paper
        data-anim-card
        sx={{
          p: { xs: 2, sm: 2.5 },
          backgroundColor: '#ffffff',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: 1.75,
        }}
      >
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 2, flexWrap: 'wrap' }}>
          <Box>
            <Typography
              variant="body2"
              sx={{ color: '#05668d', fontWeight: 700, mb: 0.5 }}
            >
              Prioritas tindak lanjut periode
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1.25, flexWrap: 'wrap' }}>
              <Typography
                component="p"
                className="tabular-nums"
                sx={{ fontSize: { xs: '2rem', sm: '2.35rem' }, fontWeight: 800, lineHeight: 1.05, m: 0, color: '#0f2936' }}
              >
                {urgentCount}
              </Typography>
              <Typography variant="body2" sx={{ color: '#47626f' }}>
                pasien melewati batas 8x kunjungan / 30 hari atau perlu Re-Assessment 2
              </Typography>
            </Box>
          </Box>

          <ButtonBase
            onClick={() => onFilterChange('all')}
            aria-pressed={activeFilter === 'all'}
            sx={{
              px: 1.5,
              py: 1,
              borderRadius: '8px',
              border: `1px solid ${activeFilter === 'all' ? '#05668d' : '#d5e1e6'}`,
              backgroundColor: activeFilter === 'all' ? '#05668d' : '#f8fafb',
              color: activeFilter === 'all' ? '#ffffff' : '#0f2936',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 0.75,
              minHeight: 40,
              fontSize: '0.82rem',
              fontWeight: 650,
              transition: 'background-color 150ms ease, border-color 150ms ease',
            }}
          >
            <Users size={15} aria-hidden="true" />
            <span className="tabular-nums">Semua pasien ({summary.totalPatients})</span>
          </ButtonBase>
        </Box>

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
            gap: 1.25,
          }}
        >
          <ButtonBase
            onClick={() => onFilterChange(activeFilter === 'overdue' ? 'all' : 'overdue')}
            aria-pressed={activeFilter === 'overdue'}
            sx={{
              textAlign: 'left',
              p: 1.5,
              borderRadius: '9px',
              border: `1px solid ${activeFilter === 'overdue' ? '#991b1b' : '#fca5a5'}`,
              backgroundColor: activeFilter === 'overdue' ? '#fee2e2' : '#fef2f2',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 1.5,
              minHeight: 56,
              transition: 'transform 150ms ease, background-color 150ms ease',
              '&:hover': { transform: 'translateY(-1px)' },
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <AlertOctagon size={18} color="#991b1b" aria-hidden="true" />
              <Box>
                <Typography sx={{ fontSize: '0.85rem', fontWeight: 700, color: '#991b1b', lineHeight: 1.2 }}>
                  Overdue
                </Typography>
                <Typography sx={{ fontSize: '0.75rem', color: '#7f1d1d' }}>
                  &gt; 8x kunjungan atau &gt; 30 hari
                </Typography>
              </Box>
            </Box>
            <Typography className="tabular-nums" sx={{ fontSize: '1.35rem', fontWeight: 800, color: '#991b1b' }}>
              {summary.overdue}
            </Typography>
          </ButtonBase>

          <ButtonBase
            onClick={() => onFilterChange(activeFilter === 'cycle_limit' ? 'all' : 'cycle_limit')}
            aria-pressed={activeFilter === 'cycle_limit'}
            sx={{
              textAlign: 'left',
              p: 1.5,
              borderRadius: '9px',
              border: `1px solid ${activeFilter === 'cycle_limit' ? '#92400e' : '#fcd34d'}`,
              backgroundColor: activeFilter === 'cycle_limit' ? '#fef3c7' : '#fffbeb',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 1.5,
              minHeight: 56,
              transition: 'transform 150ms ease, background-color 150ms ease',
              '&:hover': { transform: 'translateY(-1px)' },
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <AlertTriangle size={18} color="#92400e" aria-hidden="true" />
              <Box>
                <Typography sx={{ fontSize: '0.85rem', fontWeight: 700, color: '#92400e', lineHeight: 1.2 }}>
                  Perlu Re-Assessment 2
                </Typography>
                <Typography sx={{ fontSize: '0.75rem', color: '#78350f' }}>
                  K8 atau hari ke-30 belum RA 2
                </Typography>
              </Box>
            </Box>
            <Typography className="tabular-nums" sx={{ fontSize: '1.35rem', fontWeight: 800, color: '#92400e' }}>
              {summary.cycle_limit}
            </Typography>
          </ButtonBase>
        </Box>
      </Paper>

      {/* Secondary column: Pemantauan berjalan (Evaluasi Tengah & Aman) */}
      <Paper
        data-anim-card
        sx={{
          p: { xs: 2, sm: 2.5 },
          backgroundColor: '#ffffff',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: 1.25,
        }}
      >
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1 }}>
          <Typography variant="body2" sx={{ color: '#47626f', fontWeight: 700 }}>
            Pemantauan periode berjalan
          </Typography>
          <Typography variant="body2" className="tabular-nums" sx={{ color: '#05668d', fontWeight: 650 }}>
            {summary.totalVisitsToday} kunjungan hari ini
          </Typography>
        </Box>

        <ButtonBase
          onClick={() => onFilterChange(activeFilter === 'mid_eval' ? 'all' : 'mid_eval')}
          aria-pressed={activeFilter === 'mid_eval'}
          sx={{
            textAlign: 'left',
            p: 1.4,
            borderRadius: '9px',
            border: `1px solid ${activeFilter === 'mid_eval' ? '#05668d' : '#d5da86'}`,
            backgroundColor: '#f0f3bd',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 1.5,
            minHeight: 52,
            transition: 'transform 150ms ease',
            '&:hover': { transform: 'translateY(-1px)' },
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Clock size={18} color="#0f2936" aria-hidden="true" />
            <Box>
              <Typography sx={{ fontSize: '0.85rem', fontWeight: 700, color: '#0f2936', lineHeight: 1.2 }}>
                Perlu Re-Assessment 1
              </Typography>
              <Typography sx={{ fontSize: '0.75rem', color: '#05668d', fontWeight: 600 }}>
                K4–K7 belum RA 1 atau hari ke-25 s/d 29
              </Typography>
            </Box>
          </Box>
          <Typography className="tabular-nums" sx={{ fontSize: '1.3rem', fontWeight: 800, color: '#0f2936' }}>
            {summary.mid_eval}
          </Typography>
        </ButtonBase>

        <ButtonBase
          onClick={() => onFilterChange(activeFilter === 'safe' ? 'all' : 'safe')}
          aria-pressed={activeFilter === 'safe'}
          sx={{
            textAlign: 'left',
            p: 1.4,
            borderRadius: '9px',
            border: `1px solid ${activeFilter === 'safe' ? '#05668d' : '#02c39a'}`,
            backgroundColor: '#e6faf5',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 1.5,
            minHeight: 52,
            transition: 'transform 150ms ease',
            '&:hover': { transform: 'translateY(-1px)' },
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <CheckCircle2 size={18} color="#0f2936" aria-hidden="true" />
            <Box>
              <Typography sx={{ fontSize: '0.85rem', fontWeight: 700, color: '#0f2936', lineHeight: 1.2 }}>
                Aman
              </Typography>
              <Typography sx={{ fontSize: '0.75rem', color: '#0f2936' }}>
                K1–K3 normal, K4+ sudah RA 1, atau 8K+RA 2 &le; 30 hari
              </Typography>
            </Box>
          </Box>
          <Typography className="tabular-nums" sx={{ fontSize: '1.3rem', fontWeight: 800, color: '#0f2936' }}>
            {summary.safe}
          </Typography>
        </ButtonBase>
      </Paper>
      </Box>
    </CollapsibleSection>
  );
}
