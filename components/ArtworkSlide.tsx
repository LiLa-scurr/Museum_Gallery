import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import type { Artwork } from "../api/museum";
import type { AppTheme } from "../theme/colors";

interface ArtworkSlideProps {
  artwork: Artwork;
  isSaved: boolean;
  dataSaver: boolean;
  theme: AppTheme;
  slideHeight: number;
  onToggleSave: (artwork: Artwork) => void;
  onOpenFullscreen: (artwork: Artwork) => void;
}

export function ArtworkSlide({
  artwork,
  isSaved,
  dataSaver,
  theme,
  slideHeight,
  onToggleSave,
  onOpenFullscreen,
}: ArtworkSlideProps) {
  return (
    <View style={[styles.slide, { height: slideHeight }]}>
      <View
        style={[
          styles.imageBox,
          {
            backgroundColor: theme.surface,
            borderColor: theme.border,
            borderWidth: theme.borderWidth,
          },
        ]}
      >
        {dataSaver ? (
          <View style={styles.centerBox}>
            <Text
              style={[
                styles.placeholderText,
                { color: theme.textSecondary, fontSize: theme.bodySize },
              ]}
            >
              Data Saver active — tap Fullscreen to load image
            </Text>
          </View>
        ) : artwork.imageUrl ? (
          <Image
            source={{ uri: artwork.imageUrl }}
            style={styles.image}
            resizeMode="cover"
            accessibilityLabel={`Artwork: ${artwork.title}`}
          />
        ) : (
          <View style={styles.centerBox}>
            <Text
              style={[
                styles.placeholderText,
                { color: theme.textPrimary, fontSize: theme.titleSize },
              ]}
            >
              ART
            </Text>
          </View>
        )}

        <Pressable
          onPress={() => onOpenFullscreen(artwork)}
          accessibilityRole="button"
          accessibilityLabel="Open artwork in fullscreen"
          style={[
            styles.fullscreenButton,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
              borderWidth: theme.borderWidth,
            },
          ]}
        >
          <Text
            style={[
              styles.fullscreenText,
              { color: theme.textPrimary, fontSize: theme.bodySize },
            ]}
          >
            Fullscreen
          </Text>
        </Pressable>
      </View>

      <View style={styles.bottomRow}>
        <View style={styles.meta}>
          <Text
            style={[
              styles.title,
              { color: theme.textPrimary, fontSize: theme.titleSize },
            ]}
            numberOfLines={2}
          >
            {artwork.title}
          </Text>
          <Text
            style={[
              styles.creator,
              { color: theme.textPrimary, fontSize: theme.bodySize },
            ]}
            numberOfLines={1}
          >
            {artwork.creator ?? "Artist"}
          </Text>
        </View>

        <Pressable
          onPress={() => onToggleSave(artwork)}
          accessibilityRole="button"
          accessibilityLabel={
            isSaved ? "Remove from favorites" : "Save to favorites"
          }
          style={[
            styles.saveButton,
            {
              backgroundColor: isSaved ? theme.statusOn : theme.surface,
              borderColor: theme.border,
              borderWidth: theme.borderWidth,
            },
          ]}
        >
          <Text
            style={[
              styles.saveText,
              {
                color: isSaved ? theme.statusOnText : theme.textPrimary,
                fontSize: theme.bodySize,
              },
            ]}
          >
            {isSaved ? "SAVED" : "SAVE"}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  slide: {
    justifyContent: "space-between",
    paddingBottom: 12,
  },
  imageBox: {
    flex: 1,
    width: "100%",
    borderRadius: 12,
    overflow: "hidden",
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
    marginBottom: 14,
  },
  image: {
    width: "100%",
    height: "100%",
  },
  centerBox: {
    padding: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  placeholderText: {
    fontWeight: "700",
    textAlign: "center",
  },
  fullscreenButton: {
    position: "absolute",
    right: 12,
    bottom: 12,
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  fullscreenText: {
    fontWeight: "600",
  },
  bottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  meta: {
    flex: 1,
    gap: 4,
  },
  title: {
    fontWeight: "700",
  },
  creator: {
    fontWeight: "500",
  },
  saveButton: {
    minHeight: 52,
    minWidth: 108,
    paddingHorizontal: 18,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  saveText: {
    fontWeight: "700",
  },
});