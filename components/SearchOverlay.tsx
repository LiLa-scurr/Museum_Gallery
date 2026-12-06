import { useState } from "react";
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
import { type Artwork, searchArtworks } from "../api/museum";
import type { AppTheme } from "../theme/colors";
import { FullscreenModal } from "./FullscreenModal";

const PAGE_SIZE = 10;

interface SearchOverlayProps {
  visible: boolean;
  theme: AppTheme;
  dataSaver?: boolean;
  isFavorite?: (id: number) => boolean;
  onToggleFavorite?: (artwork: Artwork) => void;
  onClose: () => void;
}

export function SearchOverlay({
  visible,
  theme,
  dataSaver = false,
  isFavorite,
  onToggleFavorite,
  onClose,
}: SearchOverlayProps) {
  const { width, height } = useWindowDimensions();

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Artwork[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [activeQuery, setActiveQuery] = useState<string>("");

  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedArtwork, setSelectedArtwork] = useState<Artwork | null>(null);

  const cardImageHeight = Math.max(135, Math.min(210, Math.floor(height * 0.2)));
  const cardImageWidth = Math.max(160, width - 32);

  const runSearch = async () => {
    const trimmed = query.trim();
    if (!trimmed) {
      setError("Please enter a search word.");
      return;
    }

    setError(null);
    setHasSearched(true);
    setLoading(true);
    setActiveQuery(trimmed);

    try {
      const response = await searchArtworks(trimmed, 0, PAGE_SIZE);
      setResults(response.items);
      setTotal(response.total);
    } catch (err) {
      setResults([]);
      setTotal(0);
      setError(err instanceof Error ? err.message : "Search failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleLoadMore = async () => {
    if (loading || loadingMore || !activeQuery) return;
    if (results.length >= total) return;

    setLoadingMore(true);
    setError(null);

    try {
      const response = await searchArtworks(
        activeQuery,
        results.length,
        PAGE_SIZE
      );
      setResults((prev) => {
        const seen = new Set(prev.map((item) => item.id));
        const nextItems = response.items.filter((item) => !seen.has(item.id));
        return [...prev, ...nextItems];
      });
      setTotal(response.total);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load more results."
      );
    } finally {
      setLoadingMore(false);
    }
  };

  const canLoadMore = results.length > 0 && results.length < total;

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
          onPress={handleLoadMore}
          disabled={loadingMore}
          accessibilityRole="button"
          accessibilityLabel="Load more search results"
          style={[
            styles.loadMoreButton,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
              borderWidth: theme.borderWidth,
              opacity: loadingMore ? 0.65 : 1,
            },
          ]}
        >
          {loadingMore ? (
            <ActivityIndicator size="small" color={theme.textPrimary} />
          ) : (
            <Text
              style={[
                styles.buttonText,
                { color: theme.textPrimary, fontSize: theme.titleSize },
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
        <View style={styles.header}>
          <View style={styles.topRow}>
            <Text
              style={[
                styles.heading,
                { color: theme.textPrimary, fontSize: theme.titleSize * 1.15 },
              ]}
            >
              Search
            </Text>

            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Close search"
              style={[
                styles.closeButton,
                {
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                  borderWidth: theme.borderWidth,
                },
              ]}
            >
              <Text
                style={[
                  styles.buttonText,
                  { color: theme.textPrimary, fontSize: theme.bodySize },
                ]}
              >
                Close
              </Text>
            </Pressable>
          </View>

          <TextInput
            value={query}
            onChangeText={(text) => {
              setQuery(text);
              if (error) setError(null);
            }}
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
                backgroundColor: theme.accent,
                borderColor: theme.border,
                borderWidth: theme.borderWidth,
                opacity: loading ? 0.6 : 1,
              },
            ]}
          >
            <Text
              style={[
                styles.buttonText,
                { color: theme.accentText, fontSize: theme.titleSize },
              ]}
            >
              Search
            </Text>
          </Pressable>

          {hasSearched && !loading && !error ? (
            <Text
              style={[
                styles.summaryText,
                { color: theme.textSecondary, fontSize: theme.bodySize },
              ]}
            >
              Showing {results.length} of {total} for "{activeQuery}"
            </Text>
          ) : null}

          {error ? (
            <Text
              style={[
                styles.errorText,
                { color: theme.statusOff, fontSize: theme.bodySize },
              ]}
            >
              {error}
            </Text>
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
          <FlatList
            data={results}
            keyExtractor={(item) => String(item.id)}
            contentContainerStyle={styles.listContent}
            ItemSeparatorComponent={() => <View style={{ height: 14 }} />}
            ListEmptyComponent={renderEmptyComponent()}
            ListFooterComponent={renderFooterComponent()}
            renderItem={({ item }) => {
              const saved = isFavorite ? isFavorite(item.id) : false;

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
                      {
                        width: cardImageWidth,
                        height: cardImageHeight,
                        backgroundColor: theme.background,
                      },
                    ]}
                  >
                    {dataSaver ? (
                      <Text
                        style={{
                          color: theme.textSecondary,
                          fontSize: theme.bodySize,
                          fontWeight: "700",
                        }}
                      >
                        Image hidden (Data Saver)
                      </Text>
                    ) : item.imageUrl ? (
                      <Image
                        source={{ uri: item.imageUrl }}
                        style={{
                          width: cardImageWidth,
                          height: cardImageHeight,
                        }}
                        resizeMode="cover"
                      />
                    ) : (
                      <Text
                        style={{
                          color: theme.textSecondary,
                          fontSize: theme.bodySize,
                          fontWeight: "700",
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
                        {
                          backgroundColor: theme.surface,
                          borderColor: theme.border,
                          borderWidth: theme.borderWidth,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.fullscreenBadgeText,
                          {
                            color: theme.textPrimary,
                            fontSize: theme.bodySize,
                          },
                        ]}
                      >
                        Fullscreen
                      </Text>
                    </Pressable>
                  </View>

                  <View style={styles.metaRow}>
                    <View style={styles.cardMetaText}>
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
                            : theme.background,
                          borderColor: theme.border,
                          borderWidth: theme.borderWidth,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.saveButtonText,
                          {
                            color: saved
                              ? theme.statusOnText
                              : theme.textPrimary,
                            fontSize: theme.bodySize,
                          },
                        ]}
                      >
                        {saved ? "SAVED" : "SAVE"}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              );
            }}
          />
        )}

        <FullscreenModal
          artwork={selectedArtwork}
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
  header: {
    paddingHorizontal: 16,
    paddingTop: 44,
    paddingBottom: 10,
    gap: 10,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  heading: {
    fontWeight: "700",
  },
  closeButton: {
    minHeight: 46,
    paddingHorizontal: 16,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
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
  errorText: {
    fontWeight: "600",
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
  fullscreenBadgeText: {
    fontWeight: "700",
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