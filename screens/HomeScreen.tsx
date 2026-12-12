import { useEffect, useState } from "react";
import {
    ActivityIndicator,
    Alert,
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
import { OfflineBanner, useIsOffline } from "../components/OfflineBanner";
import { SearchOverlay } from "../components/SearchOverlay";
import { hydrateLoadedUris } from "../db/imageCache";
import { useArtworks } from "../hooks/useArtworks";
import { useFavorites } from "../hooks/useFavorites";
import { useSearch } from "../hooks/useSearch";
import { useSettings } from "../hooks/useSettings";
import { getTheme } from "../theme/colors";

export default function HomeScreen() {
  const {
    artworks,
    loading,
    error,
    serverError,
    isOfflineCache,
    reload,
    loadingMore,
    loadMoreError,
    loadMore,
  } = useArtworks(10);
  const isOffline = useIsOffline();
  const {
    favorites,
    isFavorite,
    isSaving,
    getSavedImageUri,
    toggleFavorite,
    saveError,
    clearSaveError,
  } = useFavorites();
  const { highContrast, dataSaver, setHighContrast, setDataSaver } =
    useSettings();
  const search = useSearch();

  const [menuOpen, setMenuOpen] = useState(false);
  const [fullscreenArtwork, setFullscreenArtwork] = useState<Artwork | null>(
    null
  );
  const [cacheSyncVersion, setCacheSyncVersion] = useState(0);
  const [listHeight, setListHeight] = useState<number>(520);

  const [scrollOffset, setScrollOffset] = useState<number>(0);
  const [contentHeight, setContentHeight] = useState<number>(1);

  const theme = getTheme(highContrast);

  // Saving failed: show it, also above the Search and Menu screens (C4)
  useEffect(() => {
    if (!saveError) return;
    Alert.alert(
      "Not saved",
      saveError,
      [{ text: "OK", onPress: clearSaveError }],
      { cancelable: true, onDismiss: clearSaveError }
    );
  }, [saveError, clearSaveError]);

  const handleCloseFullscreen = async () => {
    setFullscreenArtwork(null);
    await hydrateLoadedUris(true);
    setCacheSyncVersion((v) => v + 1);
  };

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

  const fullscreenSavedUri = fullscreenArtwork
    ? getSavedImageUri(fullscreenArtwork.id)
    : null;

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.background }]}
    >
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
              backgroundColor: theme.buttonBg,
            },
          ]}
        >
          <Text
            style={[
              styles.actionButtonText,
              { color: theme.buttonText, fontSize: theme.titleSize },
            ]}
          >
            MENU
          </Text>
        </Pressable>
      </View>

      {/* The general offline notice, unless the feed banner below already says it */}
      {isOffline && !(serverError || isOfflineCache) ? (
        <View style={styles.bannerWrap}>
          <OfflineBanner theme={theme} />
        </View>
      ) : null}

      {serverError || isOfflineCache ? (
        <View style={styles.bannerWrap}>
          <View
            style={[
              styles.noticeBanner,
              {
                backgroundColor: theme.surface,
                borderColor: theme.border,
                borderWidth: theme.borderWidth,
              },
            ]}
          >
            <Text
              style={[
                styles.noticeText,
                { color: theme.textPrimary, fontSize: theme.bodySize },
              ]}
            >
              {serverError ?? "Showing last saved artworks (offline cache)."}
            </Text>
            <Pressable
              onPress={reload}
              accessibilityRole="button"
              accessibilityLabel="Retry loading artworks from server"
              style={[
                styles.smallRetryButton,
                {
                  backgroundColor: theme.buttonBg,
                  borderColor: theme.border,
                  borderWidth: theme.borderWidth,
                },
              ]}
            >
              <Text
                style={{
                  color: theme.buttonText,
                  fontWeight: "700",
                  fontSize: theme.bodySize,
                }}
              >
                Retry
              </Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      {/* While trying again, the cached artworks stay on screen */}
      {loading && artworks.length === 0 ? (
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
            accessibilityRole="alert"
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
            accessibilityLabel="Try loading artworks again"
            style={[
              styles.retryButton,
              {
                backgroundColor: theme.buttonBg,
                borderColor: theme.border,
                borderWidth: theme.borderWidth,
              },
            ]}
          >
            <Text style={{ color: theme.buttonText, fontWeight: "700" }}>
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
            showsVerticalScrollIndicator={false}
            scrollEventThrottle={16}
            onScroll={handleScroll}
            onContentSizeChange={(_, h) => setContentHeight(Math.max(1, h))}
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => (
              <ArtworkSlide
                artwork={item}
                isSaved={isFavorite(item.id)}
                isSaving={isSaving(item.id)}
                savedImageUri={getSavedImageUri(item.id)}
                dataSaver={dataSaver}
                cacheSyncVersion={cacheSyncVersion}
                theme={theme}
                slideHeight={listHeight}
                onToggleSave={toggleFavorite}
                onOpenFullscreen={setFullscreenArtwork}
              />
            )}
            ListFooterComponent={
              <View style={styles.footerBlock}>
                {loadMoreError ? (
                  <Text
                    accessibilityRole="alert"
                    style={[
                      styles.statusText,
                      { color: theme.textPrimary, fontSize: theme.bodySize },
                    ]}
                  >
                    {loadMoreError}
                  </Text>
                ) : null}
                <Pressable
                  onPress={loadMore}
                  disabled={loadingMore}
                  accessibilityRole="button"
                  accessibilityLabel="Load more random artworks"
                  accessibilityState={{ busy: loadingMore, disabled: loadingMore }}
                  style={[
                    styles.reloadFooter,
                    {
                      backgroundColor: theme.buttonBg,
                      borderColor: theme.border,
                      borderWidth: theme.borderWidth,
                      opacity: loadingMore ? 0.65 : 1,
                    },
                  ]}
                >
                  {loadingMore ? (
                    <ActivityIndicator size="small" color={theme.buttonText} />
                  ) : (
                    <Text
                      style={{
                        color: theme.buttonText,
                        fontWeight: "700",
                        fontSize: theme.bodySize,
                      }}
                    >
                      {loadMoreError ? "Try Again" : "Load More"}
                    </Text>
                  )}
                </Pressable>
              </View>
            }
          />

          {contentHeight > listHeight && (
            <View
              pointerEvents="none"
              style={[
                styles.scrollbarTrack,
                {
                  height: listHeight,
                  backgroundColor: theme.scroll,
                },
              ]}
            >
              <View
                style={[
                  styles.scrollbarThumb,
                  {
                    height: thumbHeight,
                    transform: [{ translateY: thumbTop }],
                    backgroundColor: theme.bar,
                  },
                ]}
              />
            </View>
          )}
        </View>
      )}

      <View style={styles.bottomBar}>
        <Pressable
          onPress={search.openSearch}
          accessibilityRole="button"
          accessibilityLabel="Open search"
          style={[
            styles.fullWidthButton,
            {
              borderColor: theme.border,
              borderWidth: theme.borderWidth,
              backgroundColor: theme.buttonBg,
            },
          ]}
        >
          <Text
            style={[
              styles.actionButtonText,
              { color: theme.buttonText, fontSize: theme.titleSize },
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
        visible={search.searchOpen}
        search={search}
        theme={theme}
        dataSaver={dataSaver}
        isFavorite={isFavorite}
        isSaving={isSaving}
        getSavedImageUri={getSavedImageUri}
        onToggleFavorite={toggleFavorite}
        onClose={search.closeSearch}
      />

      <FullscreenModal
        artwork={fullscreenArtwork}
        savedImageUri={fullscreenSavedUri}
        dataSaver={dataSaver}
        theme={theme}
        onClose={handleCloseFullscreen}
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
  bannerWrap: {
    paddingHorizontal: 16,
    paddingBottom: 6,
  },
  noticeBanner: {
    borderRadius: 10,
    padding: 10,
    gap: 8,
  },
  noticeText: {
    fontWeight: "600",
  },
  smallRetryButton: {
    alignSelf: "flex-start",
    minHeight: 38,
    paddingHorizontal: 14,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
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
    opacity: 1,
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
  footerBlock: {
    marginVertical: 12,
    gap: 8,
  },
  reloadFooter: {
    minHeight: 48,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 16,
  },
});