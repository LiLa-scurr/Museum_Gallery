import { useEffect, useState } from "react";
import {
    ActivityIndicator,
    FlatList,
    Image,
    Modal,
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    useWindowDimensions,
    View,
} from "react-native";
import { type Artwork, DATA_SOURCE_TEXT } from "../api/museum";
import {
    hydrateLoadedUris,
    isImageUriLoaded,
    markImageUriLoaded,
    subscribeImageCache,
} from "../db/imageCache";
import type { SearchState } from "../hooks/useSearch";
import type { AppTheme } from "../theme/colors";
import {
    artworkLabel,
    MAX_FONT_SCALE_BADGE,
    MAX_FONT_SCALE_SLIDE,
} from "./accessibility";
import { OverlayHeader, useOverlayTopPadding } from "./OverlayHeader";
import { FullscreenModal } from "./FullscreenModal";
import { OfflineBanner } from "./OfflineBanner";
import { ScrollBar, useScrollBar } from "./ScrollBar";

interface SearchOverlayProps {
  visible: boolean;
  search: SearchState;
  theme: AppTheme;
  dataSaver?: boolean;
  isFavorite?: (id: number) => boolean;
  isSaving?: (id: number) => boolean;
  getSavedImageUri?: (id: number) => string | null;
  onToggleFavorite?: (artwork: Artwork) => void;
  onClose: () => void;
}

export function SearchOverlay({
  visible,
  search,
  theme,
  dataSaver = false,
  isFavorite,
  isSaving,
  getSavedImageUri,
  onToggleFavorite,
  onClose,
}: SearchOverlayProps) {
  const { width, height, fontScale } = useWindowDimensions();
  // Large font (Raili): put the button under the title so both get the full width
  const largeText = fontScale >= 1.35;
  const topPadding = useOverlayTopPadding();
  const scrollBar = useScrollBar();

  const {
    query,
    results,
    total,
    activeQuery,
    loading,
    loadingMore,
    hasSearched,
    error,
    canLoadMore,
  } = search;

  // New search or screen opened again: the list starts at the top
  const resetScrollBar = scrollBar.reset;
  useEffect(() => {
    resetScrollBar();
  }, [visible, loading, resetScrollBar]);

  const [selectedArtwork, setSelectedArtwork] = useState<Artwork | null>(null);

  const [manuallyLoadedIds, setManuallyLoadedIds] = useState<
    Record<number, boolean>
  >({});
  const [failedImageIds, setFailedImageIds] = useState<Record<number, boolean>>(
    {}
  );
  const [cacheTick, setCacheTick] = useState<number>(0);

  // A picture loaded anywhere (e.g. in Fullscreen) counts as loaded here too:
  // redraw the cards, so the Data Saver shows it instead of "Tap to load" (BT-4)
  useEffect(() => {
    return subscribeImageCache(() => setCacheTick((t) => t + 1));
  }, []);

  useEffect(() => {
    if (!visible) return;
    hydrateLoadedUris().then(() => {
      setCacheTick((t) => t + 1);
    });
  }, [visible]);

  const cardImageHeight = Math.max(135, Math.min(210, Math.floor(height * 0.2)));
  const cardImageWidth = Math.max(160, width - 32);

  const handleManualLoadImage = (id: number) => {
    setFailedImageIds((prev) => ({ ...prev, [id]: false }));
    setManuallyLoadedIds((prev) => ({ ...prev, [id]: true }));
  };

  const handleImageLoaded = async (id: number, uri: string) => {
    setFailedImageIds((prev) => ({ ...prev, [id]: false }));
    await markImageUriLoaded(uri);
    setCacheTick((t) => t + 1);
  };

  const runSearch = () => {
    setFailedImageIds({});
    search.runSearch();
  };

  const renderEmptyComponent = () => {
    if (!hasSearched || error) return undefined;
    return (
      <View style={styles.centered}>
        <Text
          style={{
            color: theme.textSecondary,
            fontSize: theme.bodySize,
            textAlign: "center",
          }}
        >
          No artworks found for "{activeQuery}".
        </Text>
      </View>
    );
  };

  const renderFooterComponent = () => {
    if (!canLoadMore) {
      return <View style={{ height: 28 }} />;
    }
    return (
      <View style={styles.footerBlock}>
        <Pressable
          onPress={search.loadMore}
          disabled={loadingMore}
          accessibilityRole="button"
          accessibilityLabel="Load more search results"
          style={[
            styles.loadMoreButton,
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
              style={[
                styles.buttonText,
                { color: theme.buttonText, fontSize: theme.titleSize },
              ]}
            >
              Load More
            </Text>
          )}
        </Pressable>
        <View style={{ height: 28 }} />
      </View>
    );
  };

  const selectedSavedUri = selectedArtwork
    ? getSavedImageUri?.(selectedArtwork.id) ?? null
    : null;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={() => {
        if (selectedArtwork) {
          setSelectedArtwork(null);
        } else {
          onClose();
        }
      }}
    >
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={[styles.header, { paddingTop: topPadding }]}>
          <OverlayHeader
            title="Search"
            closeLabel="Close search"
            theme={theme}
            onClose={onClose}
            titleMaxFontScale={MAX_FONT_SCALE_SLIDE}
          />

          <OfflineBanner theme={theme} />

          <TextInput
            maxFontSizeMultiplier={MAX_FONT_SCALE_SLIDE}
            value={query}
            onChangeText={search.changeQuery}
            onSubmitEditing={runSearch}
            placeholder="Type a word (e.g. landscape, mask)..."
            placeholderTextColor={theme.textSecondary}
            returnKeyType="search"
            autoCapitalize="none"
            autoCorrect={false}
            accessibilityLabel="Search artworks input"
            style={[
              styles.input,
              {
                backgroundColor: theme.surface,
                borderColor: theme.border,
                borderWidth: theme.borderWidth,
                color: theme.textPrimary,
                fontSize: theme.bodySize,
              },
            ]}
          />

          <Pressable
            onPress={runSearch}
            disabled={loading}
            accessibilityRole="button"
            accessibilityLabel="Run search"
            style={[
              styles.searchButton,
              {
                backgroundColor: theme.buttonBg,
                borderColor: theme.border,
                borderWidth: theme.borderWidth,
                opacity: loading ? 0.6 : 1,
              },
            ]}
          >
            <Text
              maxFontSizeMultiplier={MAX_FONT_SCALE_SLIDE}
              style={[
                styles.buttonText,
                { color: theme.buttonText, fontSize: theme.titleSize },
              ]}
            >
              Search
            </Text>
          </Pressable>

          {hasSearched && !loading && !error ? (
            <Text
              maxFontSizeMultiplier={MAX_FONT_SCALE_SLIDE}
              style={[
                styles.summaryText,
                { color: theme.textSecondary, fontSize: theme.bodySize },
              ]}
            >
              Showing {results.length} of {total} for "{activeQuery}"
            </Text>
          ) : null}

          {hasSearched && !loading && !error ? (
            <Text
              maxFontSizeMultiplier={MAX_FONT_SCALE_SLIDE}
              style={{
                color: theme.textSecondary,
                fontSize: theme.bodySize * 0.875,
              }}
            >
              {DATA_SOURCE_TEXT}
            </Text>
          ) : null}

          {error ? (
            <View
              style={[
                styles.errorBox,
                {
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                  borderWidth: theme.borderWidth,
                },
              ]}
            >
              <Text
                accessibilityRole="alert"
                maxFontSizeMultiplier={MAX_FONT_SCALE_SLIDE}
                style={[
                  styles.errorText,
                  { color: theme.textPrimary, fontSize: theme.bodySize },
                ]}
              >
                {error}
              </Text>
              {query.trim() ? (
                <Pressable
                  onPress={runSearch}
                  accessibilityRole="button"
                  accessibilityLabel="Retry search"
                  style={[
                    styles.smallActionButton,
                    {
                      backgroundColor: theme.buttonBg,
                      borderColor: theme.border,
                      borderWidth: theme.borderWidth,
                    },
                  ]}
                >
                  <Text
                    maxFontSizeMultiplier={MAX_FONT_SCALE_SLIDE}
                    style={{
                      color: theme.buttonText,
                      fontSize: theme.bodySize,
                      fontWeight: "700",
                    }}
                  >
                    Retry
                  </Text>
                </Pressable>
              ) : null}
            </View>
          ) : null}
        </View>

        {loading ? (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color={theme.textPrimary} />
            <Text
              style={{ color: theme.textSecondary, fontSize: theme.bodySize }}
            >
              Searching artworks...
            </Text>
          </View>
        ) : (
          <View style={styles.listArea} onLayout={scrollBar.onLayout}>
            <FlatList
              showsVerticalScrollIndicator={false}
              scrollEventThrottle={16}
              onScroll={scrollBar.onScroll}
              onContentSizeChange={scrollBar.onContentSizeChange}
              data={results}
              extraData={{
                dataSaver,
                manuallyLoadedIds,
                failedImageIds,
                cacheTick,
              }}
              keyExtractor={(item) => String(item.id)}
              contentContainerStyle={styles.listContent}
              ItemSeparatorComponent={() => <View style={{ height: 14 }} />}
              ListEmptyComponent={renderEmptyComponent()}
              ListFooterComponent={renderFooterComponent()}
              renderItem={({ item }) => {
                const saved = isFavorite ? isFavorite(item.id) : false;
                const saving = isSaving ? isSaving(item.id) : false;
                const savedUri = getSavedImageUri?.(item.id) ?? null;
                const effectiveUri = savedUri ?? item.imageUrl;

                const alreadyKnown =
                  Boolean(savedUri) || isImageUriLoaded(effectiveUri);
                const isLoadedManually = Boolean(manuallyLoadedIds[item.id]);
                const hasFailed = Boolean(failedImageIds[item.id]);
                const shouldHideForDataSaver =
                  dataSaver && !alreadyKnown && !isLoadedManually;
                // No picture shown (Data Saver, error, no image): the Fullscreen button goes
                // under the message instead of on top of it, so nothing overlaps at large text (BT-3)
                const showsPlaceholder = shouldHideForDataSaver || hasFailed || !effectiveUri;

                return (
                  <View
                    style={[
                      styles.resultCard,
                      {
                        backgroundColor: theme.surface,
                        borderColor: theme.border,
                        borderWidth: theme.borderWidth,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.imageBox,
                        showsPlaceholder && styles.imageBoxPlaceholder,
                        {
                          width: cardImageWidth,
                          height: showsPlaceholder ? undefined : cardImageHeight,
                          minHeight: cardImageHeight,
                          backgroundColor: theme.background,
                        },
                      ]}
                    >
                      {shouldHideForDataSaver ? (
                        <View style={styles.imageStateBox}>
                          <Text
                            maxFontSizeMultiplier={MAX_FONT_SCALE_SLIDE}
                            style={{
                              color: theme.textSecondary,
                              fontSize: theme.bodySize,
                              fontWeight: "700",
                            }}
                          >
                            Image hidden (Data Saver)
                          </Text>
                          {effectiveUri ? (
                            <Pressable
                              onPress={() => handleManualLoadImage(item.id)}
                              accessibilityRole="button"
                              accessibilityLabel={`Tap to load image for ${item.title}`}
                              style={[
                                styles.smallActionButton,
                                {
                                  backgroundColor: theme.buttonBg,
                                  borderColor: theme.border,
                                  borderWidth: theme.borderWidth,
                                },
                              ]}
                            >
                              <Text
                                maxFontSizeMultiplier={MAX_FONT_SCALE_SLIDE}
                                style={{
                                  color: theme.buttonText,
                                  fontSize: theme.bodySize,
                                  fontWeight: "700",
                                }}
                              >
                                Tap to load image
                              </Text>
                            </Pressable>
                          ) : null}
                        </View>
                      ) : hasFailed ? (
                        <View style={styles.imageStateBox}>
                          <Text
                            maxFontSizeMultiplier={MAX_FONT_SCALE_SLIDE}
                            style={{
                              color: theme.textPrimary,
                              fontSize: theme.bodySize,
                              fontWeight: "700",
                              textAlign: "center",
                            }}
                          >
                            Image server unreachable or timed out.
                          </Text>
                          <Pressable
                            onPress={() => handleManualLoadImage(item.id)}
                            accessibilityRole="button"
                            accessibilityLabel={`Retry image for ${item.title}`}
                            style={[
                              styles.smallActionButton,
                              {
                                backgroundColor: theme.buttonBg,
                                borderColor: theme.border,
                                borderWidth: theme.borderWidth,
                              },
                            ]}
                          >
                            <Text
                              maxFontSizeMultiplier={MAX_FONT_SCALE_SLIDE}
                              style={{
                                color: theme.buttonText,
                                fontSize: theme.bodySize,
                                fontWeight: "700",
                              }}
                            >
                              Retry
                            </Text>
                          </Pressable>
                        </View>
                      ) : effectiveUri ? (
                        <Image
                          source={{ uri: effectiveUri }}
                          style={{
                            width: cardImageWidth,
                            height: cardImageHeight,
                          }}
                          resizeMode="cover"
                          accessible
                          accessibilityRole="image"
                          accessibilityLabel={`Artwork: ${artworkLabel(item.title, item.creator)}`}
                          onLoad={() => handleImageLoaded(item.id, effectiveUri)}
                          onError={() =>
                            setFailedImageIds((prev) => ({
                              ...prev,
                              [item.id]: true,
                            }))
                          }
                        />
                      ) : (
                        <Text
                          maxFontSizeMultiplier={MAX_FONT_SCALE_SLIDE}
                          style={{
                            color: theme.textSecondary,
                            fontSize: theme.bodySize,
                            fontWeight: "700",
                            textAlign: "center",
                          }}
                        >
                          No Image
                        </Text>
                      )}

                      <Pressable
                        onPress={() => setSelectedArtwork(item)}
                        accessibilityRole="button"
                        accessibilityLabel={`Open ${item.title} in fullscreen`}
                        style={[
                          styles.fullscreenBadge,
                          showsPlaceholder && styles.fullscreenBadgeInline,
                          {
                            backgroundColor: theme.buttonBg,
                            borderColor: theme.border,
                            borderWidth: theme.borderWidth,
                          },
                        ]}
                      >
                        <Text
                          maxFontSizeMultiplier={MAX_FONT_SCALE_BADGE}
                          style={[
                            styles.fullscreenBadgeText,
                            {
                              color: theme.buttonText,
                              fontSize: theme.bodySize,
                            },
                          ]}
                        >
                          Fullscreen
                        </Text>
                      </Pressable>
                    </View>

                    <View style={[styles.metaRow, largeText && styles.metaColumn]}>
                      <View style={[styles.cardMetaText, largeText && styles.metaFullWidth]}>
                        <Text
                          style={[
                            styles.resultTitle,
                            {
                              color: theme.textPrimary,
                              fontSize: theme.titleSize,
                            },
                          ]}
                        >
                          {item.title}
                        </Text>
                        {item.creator ? (
                          <Text
                            style={[
                              styles.resultCreator,
                              {
                                color: theme.textSecondary,
                                fontSize: theme.bodySize,
                              },
                            ]}
                          >
                            {item.creator}
                          </Text>
                        ) : null}
                      </View>

                      <Pressable
                        onPress={() => onToggleFavorite?.(item)}
                        disabled={saving}
                        accessibilityState={{ busy: saving, disabled: saving }}
                        accessibilityRole="button"
                        accessibilityLabel={
                          saved
                            ? `Remove ${item.title} from favorites`
                            : `Save ${item.title} to favorites`
                        }
                        style={[
                          styles.saveButton,
                          {
                            backgroundColor: saved
                              ? theme.statusOn
                              : theme.buttonBg,
                            borderColor: theme.border,
                            borderWidth: theme.borderWidth,
                            opacity: saving ? 0.65 : 1,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.saveButtonText,
                            {
                              color: saved
                                ? theme.statusOnText
                                : theme.buttonText,
                              fontSize: theme.bodySize,
                            },
                          ]}
                        >
                          {saving && !saved ? "Saving…" : saved ? "SAVED" : "SAVE"}
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                );
              }}
            />
            <ScrollBar
              theme={theme}
              viewHeight={scrollBar.viewHeight}
              contentHeight={scrollBar.contentHeight}
              offset={scrollBar.offset}
            />
          </View>
        )}

        <FullscreenModal
          artwork={selectedArtwork}
          savedImageUri={selectedSavedUri}
          dataSaver={dataSaver}
          theme={theme}
          onClose={() => setSelectedArtwork(null)}
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  listArea: {
    flex: 1,
    position: "relative",
  },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 10,
    gap: 10,
  },
  input: {
    minHeight: 50,
    borderRadius: 12,
    paddingHorizontal: 14,
  },
  searchButton: {
    minHeight: 50,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 18,
  },
  buttonText: {
    fontWeight: "700",
  },
  summaryText: {
    fontWeight: "600",
  },
  errorBox: {
    borderRadius: 10,
    padding: 12,
    gap: 8,
  },
  errorText: {
    fontWeight: "600",
  },
  imageStateBox: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    padding: 12,
  },
  smallActionButton: {
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 0,
  },
  resultCard: {
    borderRadius: 12,
    overflow: "hidden",
  },
  imageBox: {
    position: "relative",
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  fullscreenBadge: {
    position: "absolute",
    right: 10,
    bottom: 10,
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  // Picture area while no picture is shown: message on top, Fullscreen below it
  imageBoxPlaceholder: {
    alignItems: "stretch",
    padding: 10,
    gap: 8,
  },
  fullscreenBadgeInline: {
    position: "relative",
    right: 0,
    bottom: 0,
    alignSelf: "flex-end",
  },
  fullscreenBadgeText: {
    fontWeight: "700",
  },
  metaColumn: {
    flexDirection: "column",
    alignItems: "stretch",
  },
  metaFullWidth: {
    flex: 0,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 12,
    gap: 12,
  },
  cardMetaText: {
    flex: 1,
    gap: 4,
  },
  resultTitle: {
    fontWeight: "700",
  },
  resultCreator: {
    fontWeight: "500",
  },
  footerBlock: {
    marginTop: 14,
  },
  loadMoreButton: {
    minHeight: 52,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 18,
  },
  saveButton: {
    minHeight: 44,
    minWidth: 86,
    paddingHorizontal: 14,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    alignSelf: "flex-end",
  },
  saveButtonText: {
    fontWeight: "700",
  },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
    gap: 10,
  },
});