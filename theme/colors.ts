export interface AppTheme {
  background: string;
  surface: string;
  textPrimary: string;
  textSecondary: string;
  border: string;
  borderWidth: number;
  accent: string;
  accentText: string;
  statusOn: string;
  statusOnText: string;
  statusOff: string;
  titleSize: number;
  bodySize: number;
}

export function getTheme(highContrast: boolean): AppTheme {
  if (highContrast) {
    return {
      background: "#000000",
      surface: "#121212",
      textPrimary: "#FFFFFF",
      textSecondary: "#E0E0E0",
      border: "#FFFFFF",
      borderWidth: 2,
      accent: "#FFE600",
      accentText: "#000000",
      statusOn: "#00E676",
      statusOnText: "#000000",
      statusOff: "#FF5252",
      titleSize: 20,
      bodySize: 16,
    };
  }

  return {
    background: "#F5F5F5",
    surface: "#FFFFFF",
    textPrimary: "#111111",
    textSecondary: "#4A4A4A",
    border: "#222222",
    borderWidth: 2,
    accent: "#111111",
    accentText: "#FFFFFF",
    statusOn: "#1B7F3B",
    statusOnText: "#FFFFFF",
    statusOff: "#B71C1C",
    titleSize: 20,
    bodySize: 16,
  };
}