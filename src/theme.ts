import { createTheme } from '@mui/material/styles';

export const CLINICAL_COLORS = {
  balticBlue: '#05668d',
  teal: '#028090',
  verdigris: '#00a896',
  mintLeaf: '#02c39a',
  cream: '#f0f3bd',
  ink: '#0f2936',
  inkMuted: '#47626f',
  bg: '#f8fafb',
  surface: '#ffffff',
  surfaceMuted: '#f1f6f8',
  border: '#d5e1e6',
} as const;

export const rehabTheme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: CLINICAL_COLORS.balticBlue,
      dark: '#045272',
      contrastText: '#ffffff',
    },
    secondary: {
      main: CLINICAL_COLORS.teal,
      contrastText: '#ffffff',
    },
    background: {
      default: CLINICAL_COLORS.bg,
      paper: CLINICAL_COLORS.surface,
    },
    text: {
      primary: CLINICAL_COLORS.ink,
      secondary: CLINICAL_COLORS.inkMuted,
    },
    divider: CLINICAL_COLORS.border,
  },
  shape: {
    borderRadius: 10,
  },
  typography: {
    fontFamily: "'Segoe UI', system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
    h1: {
      fontSize: '1.75rem',
      fontWeight: 750,
      letterSpacing: '-0.02em',
      lineHeight: 1.2,
    },
    h2: {
      fontSize: '1.2rem',
      fontWeight: 700,
      letterSpacing: '-0.01em',
      lineHeight: 1.3,
    },
    body1: {
      fontSize: '0.9375rem',
      lineHeight: 1.5,
    },
    body2: {
      fontSize: '0.84375rem',
      lineHeight: 1.45,
    },
  },
  components: {
    MuiPaper: {
      defaultProps: {
        elevation: 0,
      },
      styleOverrides: {
        root: {
          border: `1px solid ${CLINICAL_COLORS.border}`,
          backgroundImage: 'none',
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          fontWeight: 600,
          borderRadius: 8,
          minHeight: 40,
          boxShadow: 'none',
          '&:hover': {
            boxShadow: 'none',
          },
          '&:focus-visible': {
            outline: `3px solid ${CLINICAL_COLORS.balticBlue}`,
            outlineOffset: 2,
          },
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        root: {
          borderBottom: `1px solid ${CLINICAL_COLORS.border}`,
          padding: '12px 14px',
        },
        head: {
          backgroundColor: CLINICAL_COLORS.surfaceMuted,
          color: CLINICAL_COLORS.ink,
          fontWeight: 700,
          fontSize: '0.78rem',
          letterSpacing: '0.02em',
          whiteSpace: 'nowrap',
        },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          borderRadius: 14,
          border: `1px solid ${CLINICAL_COLORS.border}`,
          boxShadow: '0 20px 50px rgba(15, 41, 54, 0.16)',
        },
      },
    },
  },
});
