export interface ThemeColors {
  canvas: string;
  surface: string;
  surfaceSubtle: string;
  surfaceGlass: string;
  ink: string;
  inkSecondary: string;
  inkMuted: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  white: string;
  border: string;
  borderStrong: string;
  brand: string;
  brandStrong: string;
  brandSoft: string;
  aqua: string;
  violet: string;
  success: string;
  successSoft: string;
  successBg: string;
  warning: string;
  warningSoft: string;
  warningBg: string;
  danger: string;
  dangerSoft: string;
  dangerBg: string;
  info: string;
  infoSoft: string;
}

export const lightColors: ThemeColors = {
  canvas: '#F5F7FA',
  surface: '#FFFFFF',
  surfaceSubtle: '#F8FAFC',
  surfaceGlass: 'rgba(255, 255, 255, 0.85)',

  ink: '#17212B',
  inkSecondary: '#526170',
  inkMuted: '#7C8996',
  textPrimary: '#17212B',
  textSecondary: '#526170',
  textMuted: '#7C8996',
  white: '#FFFFFF',

  border: '#E4EAF0',
  borderStrong: '#D5DEE7',

  brand: '#3457D5',
  brandStrong: '#2646B8',
  brandSoft: '#EAF0FF',

  aqua: '#62C9C2',
  violet: '#9A8CF2',

  success: '#16845B',
  successSoft: '#E8F6EF',
  successBg: '#E8F6EF',
  warning: '#A96812',
  warningSoft: '#FFF4E3',
  warningBg: '#FFF4E3',
  danger: '#C3444D',
  dangerSoft: '#FCECEE',
  dangerBg: '#FCECEE',
  info: '#3567A8',
  infoSoft: '#EAF2FC',
};

export const darkColors: ThemeColors = {
  canvas: '#0D131A',
  surface: '#161F2A',
  surfaceSubtle: '#1E2936',
  surfaceGlass: 'rgba(22, 31, 42, 0.88)',

  ink: '#EEF3F8',
  inkSecondary: '#B3C0CD',
  inkMuted: '#7F8E9E',
  textPrimary: '#EEF3F8',
  textSecondary: '#B3C0CD',
  textMuted: '#7F8E9E',
  white: '#FFFFFF',

  border: '#273444',
  borderStrong: '#344457',

  brand: '#5B7CFA',
  brandStrong: '#4364E6',
  brandSoft: '#1D2B4F',

  aqua: '#62C9C2',
  violet: '#9A8CF2',

  success: '#2FB37F',
  successSoft: '#133327',
  successBg: '#133327',
  warning: '#E5A13B',
  warningSoft: '#382811',
  warningBg: '#382811',
  danger: '#EB6A73',
  dangerSoft: '#3A191D',
  dangerBg: '#3A191D',
  info: '#6299DF',
  infoSoft: '#182A42',
};

export const colors = lightColors;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  8: 32,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  pill: 999,
} as const;
