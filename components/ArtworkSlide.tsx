import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import type { Artwork } from "../api/museum";
import type { AppTheme } from "../theme/colors";

interface ArtworkSlideProps {
  artwork: Artwork;
  isSaved: boolean;
  dataSaver: boolean;
  theme: AppTheme;
  onToggleSave: (artwork: Artwork) => void;
  onOpenFullscreen: (artwork: Artwork) => void;
}

export function ArtworkSlide({
  artwork,
  isSaved,
  dataSaver,
  theme,
  onToggleSave,
  onOpenFullscreen,
}: ArtworkSlideProps) {
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.surface,
          borderColor: theme.border,
          borderWidth: theme.borderWidth,
        },
      ]}
    >
      <View style={[styles.imageBox, { borderColor: theme.border }]}>
        {dataSaver ? (
          <View style={styles.dataSaverBox}>
            <Text
              style={[
                styles.dataSaverText,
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
            resizeMode="contain"
            accessibilityLabel={`Artwork: ${artwork.title}`}
          />
        ) : (
          <View style={styles.dataSaverBox}>
            <Text style={{ color: theme.textSecondary, fontSize: theme.bodySize }}>
              No image available
            </Text>
          </View>
        )}
      </View>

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
            { color: theme.textSecondary, fontSize: theme.bodySize },
          ]}
          numberOfLines={1}
        >
          {artwork.creator ?? "Unknown artist"}
        </Text>
      </View>

      <View style={styles.actions}>
        <Pressable
          onPress={() => onToggleSave(artwork)}
          accessibilityRole="button"
          accessibilityLabel={isSaved ? "Remove from favorites" : "Save to favorites"}
          style={[
            styles.button,
            {
              backgroundColor: isSaved ? theme.statusOn : theme.surface,
              borderColor: theme.border,
              borderWidth: theme.borderWidth,
            },
          ]}
        >
          <Text
            style={[
              styles.buttonText,
              {
                color: isSaved ? "#FFFFFF" : theme.textPrimary,
                fontSize: theme.bodySize,
              },
            ]}
          >
            {isSaved ? "SAVED" : "SAVE"}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => onOpenFullscreen(artwork)}
          accessibilityRole="button"
          accessibilityLabel="Open artwork in fullscreen"
          style={[
            styles.button,
            {
              backgroundColor: theme.accent,
              borderColor: theme.border,
              borderWidth: theme.borderWidth,
            },
          ]}
        >
          <Text
            style={[
              styles.buttonText,
              { color: theme.accentText, fontSize: theme.bodySize },
            ]}
          >
            Fullscreen
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
  },
  imageBox: {
    width: "100%",
    height: 280,
    borderRadius: 8,
    overflow: "hidden",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  image: {
    width: "100%",
    height: "100%",
  },
  dataSaverBox: {
    padding: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  dataSaverText: {
    textAlign: "center",
    fontWeight: "600",
  },
  meta: {
    marginBottom: 12,
    gap: 4,
  },
  title: {
    fontWeight: "700",
  },
  creator: {
    fontWeight: "400",
  },
  actions: {
    flexDirection: "row",
    gap: 10,
  },
  button: {
    flex: 1,
    minHeight: 48,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 12,
  },
  buttonText: {
    fontWeight: "700",
  },
});