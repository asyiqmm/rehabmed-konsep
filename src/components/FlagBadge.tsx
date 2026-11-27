import { Box } from '@mui/material';
import { AlertOctagon, AlertTriangle, CheckCircle2, Clock } from 'lucide-react';
import type { FlagLevel } from '../../shared/rules';

interface FlagBadgeProps {
  level: FlagLevel;
  label: string;
  compact?: boolean;
}

const FLAG_STYLES: Record<
  FlagLevel,
  {
    bg: string;
    color: string;
    border: string;
    Icon: typeof AlertOctagon;
  }
> = {
  overdue: {
    bg: '#fef2f2',
    color: '#991b1b',
    border: '#fca5a5',
    Icon: AlertOctagon,
  },
  cycle_limit: {
    bg: '#fffbeb',
    color: '#92400e',
    border: '#fcd34d',
    Icon: AlertTriangle,
  },
  mid_eval: {
    bg: '#f0f3bd',
    color: '#0f2936',
    border: '#c7cd74',
    Icon: Clock,
  },
  safe: {
    bg: '#e6faf5',
    color: '#0f2936',
    border: '#02c39a',
    Icon: CheckCircle2,
  },
};

export function FlagBadge({ level, label, compact = false }: FlagBadgeProps) {
  const style = FLAG_STYLES[level];
  const Icon = style.Icon;

  return (
    <Box
      component="span"
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 0.75,
        px: compact ? 1 : 1.25,
        py: compact ? 0.35 : 0.5,
        borderRadius: '999px',
        backgroundColor: style.bg,
        color: style.color,
        border: `1px solid ${style.border}`,
        fontSize: compact ? '0.75rem' : '0.8rem',
        fontWeight: 650,
        lineHeight: 1.2,
        whiteSpace: 'nowrap',
      }}
    >
      <Icon size={compact ? 14 : 15} aria-hidden="true" />
      <span>{label}</span>
    </Box>
  );
}
