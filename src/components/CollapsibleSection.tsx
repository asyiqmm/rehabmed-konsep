import { useState, type ReactNode } from 'react';
import { Box, ButtonBase, Collapse, Paper, Typography } from '@mui/material';
import { ChevronDown } from 'lucide-react';

interface CollapsibleSectionProps {
  id: string;
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  actions?: ReactNode;
  defaultOpen?: boolean;
  children: ReactNode;
}

export function CollapsibleSection({
  id,
  title,
  subtitle,
  icon,
  actions,
  defaultOpen = false,
  children,
}: CollapsibleSectionProps) {
  const [open, setOpen] = useState(defaultOpen);
  const contentId = `${id}-content`;
  const headingId = `${id}-heading`;

  return (
    <Paper sx={{ overflow: 'hidden' }}>
      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          alignItems: { xs: 'stretch', sm: 'center' },
          justifyContent: 'space-between',
          backgroundColor: open ? '#f1f6f8' : '#ffffff',
          borderBottom: open ? '1px solid #d5e1e6' : 'none',
          transition: 'background-color 150ms ease',
        }}
      >
        <ButtonBase
          id={headingId}
          aria-expanded={open}
          aria-controls={contentId}
          onClick={() => setOpen((prev) => !prev)}
          sx={{
            flex: 1,
            textAlign: 'left',
            px: { xs: 2, sm: 2.5 },
            py: 1.5,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 1.5,
            minHeight: 54,
            '&:hover': {
              backgroundColor: '#f1f6f8',
            },
            '&:focus-visible': {
              outline: '3px solid #05668d',
              outlineOffset: '-3px',
            },
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, minWidth: 0 }}>
            {icon}
            <Box sx={{ minWidth: 0 }}>
              <Typography component="h2" sx={{ fontSize: '1rem', fontWeight: 750, color: '#0f2936', lineHeight: 1.3 }}>
                {title}
              </Typography>
              {subtitle && (
                <Typography variant="body2" sx={{ color: '#47626f', mt: 0.2 }}>
                  {subtitle}
                </Typography>
              )}
            </Box>
          </Box>

          <Box
            aria-hidden="true"
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 30,
              height: 30,
              borderRadius: '8px',
              border: '1px solid #d5e1e6',
              backgroundColor: '#ffffff',
              color: '#05668d',
              flexShrink: 0,
              transform: open ? 'rotate(180deg)' : 'rotate(0deg)',
              transition: 'transform 180ms ease',
            }}
          >
            <ChevronDown size={17} />
          </Box>
        </ButtonBase>

        {actions && (
          <Box
            sx={{
              px: { xs: 2, sm: 2.5 },
              pb: { xs: 1.5, sm: 0 },
              pt: { xs: 0, sm: 0 },
              display: 'flex',
              alignItems: 'center',
              gap: 1.25,
              flexWrap: 'wrap',
              flexShrink: 0,
            }}
          >
            {actions}
          </Box>
        )}
      </Box>

      <Collapse in={open} timeout="auto">
        <Box id={contentId} role="region" aria-labelledby={headingId}>
          {children}
        </Box>
      </Collapse>
    </Paper>
  );
}
