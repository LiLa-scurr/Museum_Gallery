export interface AppTheme {
  background: string;
  bar: string;
  surface: string;
  buttonBg: string;
  buttonText: string;
  textPrimary: string;
  textSecondary: string;
  border: string;
  borderWidth: number;
  accent: string;
  accentText: string;
  scroll: string;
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
      bar: "#FFE600",
      surface: "#121212",
      buttonBg: "#FFE600",
      buttonText: "#000000",
      textPrimary: "#FFFFFF",
      textSecondary: "#E0E0E0",
      border: "#FFFFFF",
      borderWidth: 2,
      accent: "#FFE600",
      accentText: "#000000",
      scroll: "#b3b3b3",
      statusOn: "#00E676",
      statusOnText: "#000000",
      statusOff: "#FF5252",
      titleSize: 20,
      bodySize: 16,
    };
  }

  return {
    background: "#F5F5F5",
    bar: "#4A4A4A",
    surface: "#FFFFFF",
    buttonBg: "#ffffff",
    buttonText: "#000000",
    textPrimary: "#111111",
    textSecondary: "#4A4A4A",
    border: "#222222",
    borderWidth: 2,
    accent: "#9e9e9e",
    accentText: "#FFFFFF",
    scroll: "#b3b3b3",
    statusOn: "#1B7F3B",
    statusOnText: "#FFFFFF",
    statusOff: "#B71C1C",
    titleSize: 20,
    bodySize: 16,
  };
}