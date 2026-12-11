// components/UndoRemoveOverlay.tsx – lies over a saved-work card after "remove":
// the card keeps its size (text grows up to 2x, like other fixed-size areas) and shows "Removed from Saved Works", an Undo button and a countdown.
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { AppTheme } from "../theme/colors";
import { MAX_FONT_SCALE_SLIDE } from "./accessibility";

interface UndoRemoveOverlayProps {
  title: string;
  seconds: number;
  fraction: number; // 1 = full time left, 0 = time is over
  theme: AppTheme;
  onUndo: () => void;
}

export function UndoRemoveOverlay({
  title,
  seconds,
  fraction,
  theme,
  onUndo,
}: UndoRemoveOverlayProps) {
  return (
    <View
      style={[
        StyleSheet.absoluteFill,
        styles.overlay,
        { backgroundColor: theme.surface },
      ]}
    >
      <Text
        accessibilityRole="header"
        maxFontSizeMultiplier={MAX_FONT_SCALE_SLIDE}
        style={[
          styles.message,
          { color: theme.textPrimary, fontSize: theme.titleSize },
        ]}
      >
        Removed from Saved Works
      </Text>

      <Pressable
        onPress={onUndo}
        accessibilityRole="button"
        accessibilityLabel={`Undo, save ${title} again`}
        style={[
          styles.undoButton,
          {
            backgroundColor: theme.buttonBg,
            borderColor: theme.border,
            borderWidth: theme.borderWidth,
          },
        ]}
      >
        <Text
          maxFontSizeMultiplier={MAX_FONT_SCALE_SLIDE}
          style={[
            styles.undoText,
            { color: theme.buttonText, fontSize: theme.titleSize },
          ]}
        >
          Undo
        </Text>
      </Pressable>

      <View style={styles.countdown}>
        <View
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
          style={[styles.track, { backgroundColor: theme.scroll }]}
        >
          <View
            style={[
              styles.bar,
              { width: `${fraction * 100}%`, backgroundColor: theme.bar },
            ]}
          />
        </View>
        <Text
          maxFontSizeMultiplier={MAX_FONT_SCALE_SLIDE}
          accessibilityLabel={`${seconds} seconds left to undo`}
          style={[
            styles.secondsText,
            { color: theme.textSecondary, fontSize: theme.bodySize },
          ]}
        >
          {seconds} s
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    justifyContent: "center",
    alignItems: "center",
    padding: 16,
    gap: 16,
  },
  message: {
    fontWeight: "700",
    textAlign: "center",
  },
  undoButton: {
    minHeight: 54,
    minWidth: 150,
    paddingHorizontal: 24,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  undoText: {
    fontWeight: "700",
    textAlign: "center",
  },
  countdown: {
    width: "70%",
    alignItems: "center",
    gap: 6,
  },
  track: {
    width: "100%",
    height: 6,
    borderRadius: 3,
    overflow: "hidden",
  },
  bar: {
    height: 6,
    borderRadius: 3,
  },
  secondsText: {
    fontWeight: "700",
  },
});
