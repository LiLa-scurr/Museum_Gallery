import { useState } from "react";
import {
    ActivityIndicator,
    FlatList,
    type NativeScrollEvent,
    type NativeSyntheticEvent,
    Pressable,
    SafeAreaView,
    StyleSheet,
    Text,
    View,
} from "react-native";
import type { Artwork } from "../api/museum";
import { ArtworkSlide } from "../components/ArtworkSlide";
import { FullscreenModal } from "../components/FullscreenModal";
import { MenuOverlay } from "../components/MenuOverlay";
import { SearchOverlay } from "../components/SearchOverlay";
import { useArtworks } from "../hooks/useArtworks";
import { useFavorites } from "../hooks/useFavorites";
import { useSettings } from "../hooks/useSettings";
import { getTheme } from "../theme/colors";

export default function HomeScreen() {
  const { artworks, loading, error, reload } = useArtworks(10);
  const { favorites, isFavorite, toggleFavorite } = useFavorites();
  const {
    highContrast,
    dataSaver,
    setHighContrast,
    setDataSaver,
  } = useSettings();

  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [fullscreenArtwork, setFullscreenArtwork] = useState<Artwork | null>(
    null
  );
  const [listHeight, setListHeight] = useState<number>(520);

  const [scrollOffset, setScrollOffset] = useState<number>(0);
  const [contentHeight, setContentHeight] = useState<number>(1);

  const theme = getTheme(highContrast);

  const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    setScrollOffset(e.nativeEvent.contentOffset.y);
    setContentHeight(Math.max(1, e.nativeEvent.contentSize.height));
  };

  const scrollableHeight = Math.max(1, contentHeight - listHeight);
  const progress = Math.min(1, Math.max(0, scrollOffset / scrollableHeight));
  const thumbHeight = Math.max(
    36,
    Math.min(listHeight, (listHeight / Math.max(1, contentHeight)) * listHeight)
  );
  const thumbTop = progress * Math.max(0, listHeight - thumbHeight);

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <View style={styles.topBar}>
        <Pressable
          onPress={() => setMenuOpen(true)}
          accessibilityRole="button"
          accessibilityLabel="Open menu"
          style={[
            styles.fullWidthButton,
            {
              borderColor: theme.border,
              borderWidth: theme.borderWidth,
              backgroundColor: theme.surface,
            },
          ]}
        >
          <Text
            style={[
              styles.actionButtonText,
              { color: theme.textPrimary, fontSize: theme.titleSize },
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
        <View
          style={styles.listWrapper}
          onLayout={(e) => {
            const h = e.nativeEvent.layout.height;
            if (h > 0) setListHeight(h);
          }}
        >
          <FlatList
            data={artworks}
            keyExtractor={(item) => String(item.id)}
            snapToInterval={listHeight}
            snapToAlignment="start"
            decelerationRate="fast"
            disableIntervalMomentum
            showsVerticalScrollIndicator={true}
            scrollEventThrottle={16}
            onScroll={handleScroll}
            onContentSizeChange={(_, h) => setContentHeight(Math.max(1, h))}
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => (
              <ArtworkSlide
                artwork={item}
                isSaved={isFavorite(item.id)}
                dataSaver={dataSaver}
                theme={theme}
                slideHeight={listHeight}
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

          {contentHeight > listHeight && (
            <View
              pointerEvents="none"
              style={[
                styles.scrollbarTrack,
                {
                  height: listHeight,
                  backgroundColor: theme.border,
                },
              ]}
            >
              <View
                style={[
                  styles.scrollbarThumb,
                  {
                    height: thumbHeight,
                    transform: [{ translateY: thumbTop }],
                    backgroundColor: theme.accent,
                  },
                ]}
              />
            </View>
          )}
        </View>
      )}

      <View style={styles.bottomBar}>
        <Pressable
          onPress={() => setSearchOpen(true)}
          accessibilityRole="button"
          accessibilityLabel="Open search"
          style={[
            styles.fullWidthButton,
            {
              borderColor: theme.border,
              borderWidth: theme.borderWidth,
              backgroundColor: theme.surface,
            },
          ]}
        >
          <Text
            style={[
              styles.actionButtonText,
              { color: theme.textPrimary, fontSize: theme.titleSize },
            ]}
          >
            SEARCH
          </Text>
        </Pressable>
      </View>

      <MenuOverlay
        visible={menuOpen}
        theme={theme}
        highContrast={highContrast}
        dataSaver={dataSaver}
        favorites={favorites}
        onToggleHighContrast={() => setHighContrast(!highContrast)}
        onToggleDataSaver={() => setDataSaver(!dataSaver)}
        onRemoveFavorite={toggleFavorite}
        onClose={() => setMenuOpen(false)}
      />

      <SearchOverlay
        visible={searchOpen}
        theme={theme}
        dataSaver={dataSaver}
        isFavorite={isFavorite}
        onToggleFavorite={toggleFavorite}
        onClose={() => setSearchOpen(false)}
      />

      <FullscreenModal
        artwork={fullscreenArtwork}
        theme={theme}
        onClose={() => setFullscreenArtwork(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  topBar: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 6,
  },
  bottomBar: {
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 12,
  },
  fullWidthButton: {
    minHeight: 54,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 16,
  },
  actionButtonText: {
    fontWeight: "700",
  },
  listWrapper: {
    flex: 1,
    position: "relative",
  },
  listContent: {
    paddingLeft: 16,
    paddingRight: 20,
  },
  scrollbarTrack: {
    position: "absolute",
    right: 6,
    top: 0,
    width: 6,
    borderRadius: 3,
    opacity: 0.35,
  },
  scrollbarThumb: {
    width: 6,
    borderRadius: 3,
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
    marginVertical: 12,
  },
});