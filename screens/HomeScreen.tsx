import { useState } from "react";
import {
    ActivityIndicator,
    FlatList,
    Pressable,
    SafeAreaView,
    StyleSheet,
    Text,
    View,
} from "react-native";
import type { Artwork } from "../api/museum";
import { ArtworkSlide } from "../components/ArtworkSlide";
import { useArtworks } from "../hooks/useArtworks";
import { useFavorites } from "../hooks/useFavorites";
import { useSettings } from "../hooks/useSettings";
import { getTheme } from "../theme/colors";

export default function HomeScreen() {
  const { artworks, loading, error, reload } = useArtworks(10);
  const { isFavorite, toggleFavorite } = useFavorites();
  const { highContrast, dataSaver } = useSettings();

  const [menuOpen, setMenuOpen] = useState(false);
  const [fullscreenArtwork, setFullscreenArtwork] = useState<Artwork | null>(null);

  const theme = getTheme(highContrast);

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <View
        style={[
          styles.header,
          {
            borderBottomColor: theme.border,
            borderBottomWidth: theme.borderWidth,
          },
        ]}
      >
        <Text
          style={[
            styles.headerTitle,
            { color: theme.textPrimary, fontSize: theme.titleSize },
          ]}
        >
          Museum Gallery
        </Text>

        <Pressable
          onPress={() => setMenuOpen(true)}
          accessibilityRole="button"
          accessibilityLabel="Open menu"
          style={[
            styles.menuButton,
            {
              borderColor: theme.border,
              borderWidth: theme.borderWidth,
              backgroundColor: theme.surface,
            },
          ]}
        >
          <Text
            style={[
              styles.menuButtonText,
              { color: theme.textPrimary, fontSize: theme.bodySize },
            ]}
          >
            MENU
          </Text>
        </Pressable>
      </View>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={theme.textPrimary} />
          <Text
            style={[
              styles.statusText,
              { color: theme.textSecondary, fontSize: theme.bodySize },
            ]}
          >
            Loading artworks...
          </Text>
        </View>
      ) : error ? (
        <View style={styles.centered}>
          <Text
            style={[
              styles.statusText,
              { color: theme.statusOff, fontSize: theme.bodySize },
            ]}
          >
            {error}
          </Text>
          <Pressable
            onPress={reload}
            accessibilityRole="button"
            style={[
              styles.retryButton,
              {
                backgroundColor: theme.accent,
                borderColor: theme.border,
                borderWidth: theme.borderWidth,
              },
            ]}
          >
            <Text style={{ color: theme.accentText, fontWeight: "700" }}>
              Try Again
            </Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={artworks}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <ArtworkSlide
              artwork={item}
              isSaved={isFavorite(item.id)}
              dataSaver={dataSaver}
              theme={theme}
              onToggleSave={toggleFavorite}
              onOpenFullscreen={setFullscreenArtwork}
            />
          )}
          ListFooterComponent={
            <Pressable
              onPress={reload}
              accessibilityRole="button"
              style={[
                styles.reloadFooter,
                {
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                  borderWidth: theme.borderWidth,
                },
              ]}
            >
              <Text
                style={{
                  color: theme.textPrimary,
                  fontWeight: "700",
                  fontSize: theme.bodySize,
                }}
              >
                Load New Random Set
              </Text>
            </Pressable>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  headerTitle: {
    fontWeight: "800",
  },
  menuButton: {
    minHeight: 44,
    minWidth: 72,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 12,
  },
  menuButtonText: {
    fontWeight: "700",
  },
  listContent: {
    padding: 16,
    paddingBottom: 32,
  },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
    gap: 12,
  },
  statusText: {
    textAlign: "center",
  },
  retryButton: {
    minHeight: 48,
    paddingHorizontal: 20,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  reloadFooter: {
    minHeight: 48,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 4,
  },
});