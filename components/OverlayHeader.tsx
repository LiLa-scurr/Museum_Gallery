// components/OverlayHeader.tsx – one shared title row with Close button for the Menu and Search screens.
// The Close button has the same height, text size and top position as the MENU button
// on the home screen, so it is always in the same place.
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { AppTheme } from "../theme/colors";

// Same space above the button as the MENU button on the home screen (safe area + 8).
export function useOverlayTopPadding(): number {
  const insets = useSafeAreaInsets();
  return insets.top + 8;
}

interface OverlayHeaderProps {
  title: string;
  closeLabel: string;
  theme: AppTheme;
  onClose: () => void;
  titleMaxFontScale?: number;
}

export function OverlayHeader({
  title,
  closeLabel,
  theme,
  onClose,
  titleMaxFontScale,
}: OverlayHeaderProps) {
  const { fontScale } = useWindowDimensions();
  // With very large text, the title goes under the button, so Close stays at the top right.
  const largeText = fontScale >= 1.35;

  return (
    <View style={[styles.topRow, largeText && styles.topColumn]}>
      <Text
        accessibilityRole="header"
        maxFontSizeMultiplier={titleMaxFontScale}
        style={[
          styles.heading,
          largeText && styles.headingStacked,
          { color: theme.textPrimary, fontSize: theme.titleSize * 1.15 },
        ]}
      >
        {title}
      </Text>

      <Pressable
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel={closeLabel}
        style={[
          styles.closeButton,
          largeText && styles.closeButtonStacked,
          {
            backgroundColor: theme.buttonBg,
            borderColor: theme.border,
            borderWidth: theme.borderWidth,
          },
        ]}
      >
        <Text
          style={[
            styles.buttonText,
            { color: theme.buttonText, fontSize: theme.titleSize },
          ]}
        >
          Close
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  // Button first (on top), title below it
  topColumn: {
    flexDirection: "column-reverse",
    alignItems: "stretch",
  },
  heading: {
    fontWeight: "700",
    flexShrink: 1,
  },
  headingStacked: {
    alignSelf: "flex-start",
  },
  // Same height, corner radius and text size as the MENU button (HomeScreen fullWidthButton)
  closeButton: {
    minHeight: 54,
    minWidth: 150,
    paddingHorizontal: 24,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  closeButtonStacked: {
    alignSelf: "flex-end",
  },
  buttonText: {
    fontWeight: "700",
    textAlign: "center",
  },
});
