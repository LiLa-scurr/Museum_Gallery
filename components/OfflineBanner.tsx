// components/OfflineBanner.tsx – the same offline notice on every screen (Home, Search, Menu, Fullscreen).
// It uses the phone's own network state, so it also shows when nothing has failed yet.
import { useNetworkState } from "expo-network";
import { StyleSheet, Text, View } from "react-native";
import type { AppTheme } from "../theme/colors";

export const OFFLINE_TEXT =
  "You are offline. Your saved works and the artworks loaded before are still shown.";

// True when the phone has no connection or no internet
export function useIsOffline(): boolean {
  const state = useNetworkState();
  return state.isConnected === false || state.isInternetReachable === false;
}

interface OfflineBannerProps {
  theme: AppTheme;
}

export function OfflineBanner({ theme }: OfflineBannerProps) {
  const offline = useIsOffline();
  if (!offline) return null;

  return (
    <View
      accessibilityLiveRegion="polite"
      style={[
        styles.banner,
        {
          backgroundColor: theme.surface,
          borderColor: theme.border,
          borderWidth: theme.borderWidth,
        },
      ]}
    >
      <Text
        accessibilityRole="alert"
        style={[styles.text, { color: theme.textPrimary, fontSize: theme.bodySize }]}
      >
        {OFFLINE_TEXT}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    borderRadius: 10,
    padding: 10,
  },
  text: {
    fontWeight: "600",
  },
});
