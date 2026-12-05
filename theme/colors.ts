export interface AppTheme {
  background: string;
  surface: string;
  textPrimary: string;
  textSecondary: string;
  border: string;
  accent: string;
  accentText: string;
  statusOn: string;
  statusOff: string;
  borderWidth: number;
  titleSize: number;
  bodySize: number;
}

export const STANDARD_THEME: AppTheme = {
  background: "#F7F6F2",
  surface: "#FFFFFF",
  textPrimary: "#18181B",
  textSecondary: "#52525B",
  border: "#D4D4D8",
  accent: "#18181B",
  accentText: "#FFFFFF",
  statusOn: "#15803D",
  statusOff: "#B91C1C",
  borderWidth: 1,
  titleSize: 20,
  bodySize: 15,
};

export const HIGH_CONTRAST_THEME: AppTheme = {
  background: "#000000",
  surface: "#000000",
  textPrimary: "#FFFFFF",
  textSecondary: "#FACC15",
  border: "#FFFFFF",
  accent: "#FACC15",
  accentText: "#000000",
  statusOn: "#22C55E",
  statusOff: "#EF4444",
  borderWidth: 2,
  titleSize: 24,
  bodySize: 18,
};

export function getTheme(highContrast: boolean): AppTheme {
  return highContrast ? HIGH_CONTRAST_THEME : STANDARD_THEME;
}