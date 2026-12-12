import { useEffect, useState } from "react";
import {
    FlatList,
    Image,
    Modal,
    Pressable,
    StyleSheet,
    Text,
    useWindowDimensions,
    View,
} from "react-native";
import type { Artwork } from "../api/museum";
import type { SavedArtwork } from "../db/favorites";
import {
    hydrateLoadedUris,
    isImageUriLoaded,
    markImageUriLoaded,
    subscribeImageCache,
} from "../db/imageCache";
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
import { UndoRemoveOverlay } from "./UndoRemoveOverlay";
import { useUndoRemove } from "../hooks/useUndoRemove";

interface MenuOverlayProps {
  visible: boolean;
  theme: AppTheme;
  highContrast: boolean;
  dataSaver: boolean;
  favorites: SavedArtwork[];
  onToggleHighContrast: () => void;
  onToggleDataSaver: () => void;
  onRemoveFavorite: (artwork: Artwork) => void;
  onClose: () => void;
}

export function MenuOverlay({
  visible,
  theme,
  highContrast,
  dataSaver,
  favorites,
  onToggleHighContrast,
  onToggleDataSaver,
  onRemoveFavorite,
  onClose,
}: MenuOverlayProps) {
  const { width, height, fontScale } = useWindowDimensions();
  // Large font (Raili): put the button under the title so both get the full width
  const largeText = fontScale >= 1.35;
  const topPadding = useOverlayTopPadding();
  const scrollBar = useScrollBar();
  // Remove with Undo: the card stays for a few seconds before it is really removed
  const undoRemove = useUndoRemove(onRemoveFavorite);
  // Menu opened again: the list starts at the top
  const resetScrollBar = scrollBar.reset;
  useEffect(() => {
    resetScrollBar();
  }, [visible, resetScrollBar]);
  const [selectedArtwork, setSelectedArtwork] = useState<SavedArtwork | null>(
    null
  );
  const [manuallyLoadedIds, setManuallyLoadedIds] = useState<
    Record<number, boolean>
  >({});
  const [failedIds, setFailedIds] = useState<Record<number, boolean>>({});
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

  const cardImageHeight = Math.max(130, Math.min(200, Math.floor(height * 0.19)));
  const cardImageWidth = Math.max(160, width - 32);

  const handleManualLoad = (id: number) => {
    setFailedIds((prev) => ({ ...prev, [id]: false }));
    setManuallyLoadedIds((prev) => ({ ...prev, [id]: true }));
  };

  const handleImageLoaded = async (id: number, uri: string) => {
    setFailedIds((prev) => ({ ...prev, [id]: false }));
    await markImageUriLoaded(uri);
    setCacheTick((t) => t + 1);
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
        <View style={styles.listArea} onLayout={scrollBar.onLayout}>
          <FlatList
            showsVerticalScrollIndicator={false}
            scrollEventThrottle={16}
            onScroll={scrollBar.onScroll}
            onContentSizeChange={scrollBar.onContentSizeChange}
            data={favorites}
            extraData={{
              dataSaver,
              manuallyLoadedIds,
              failedIds,
              cacheTick,
              getRemaining: undoRemove.getRemaining,
            }}
            // When a card disappears above, the visible cards do not jump
            maintainVisibleContentPosition={{ minIndexForVisible: 0 }}
            keyExtractor={(item) => String(item.id)}
            contentContainerStyle={[styles.listContent, { paddingTop: topPadding }]}
            ItemSeparatorComponent={() => <View style={{ height: 14 }} />}
            ListHeaderComponent={
              <View style={styles.headerBlock}>
                <OverlayHeader
                  title="Menu"
                  closeLabel="Close menu"
                  theme={theme}
                  onClose={onClose}
                />

                <OfflineBanner theme={theme} />

                <View
                  style={[
                    styles.settingsCard,
                    {
                      backgroundColor: theme.surface,
                      borderColor: theme.border,
                      borderWidth: theme.borderWidth,
                    },
                  ]}
                >
                  <Text
                    accessibilityRole="header"
                    style={[
                      styles.sectionTitle,
                      { color: theme.textPrimary, fontSize: theme.titleSize },
                    ]}
                  >
                    Settings
                  </Text>

                  <Pressable
                    onPress={onToggleHighContrast}
                    accessibilityRole="switch"
                    accessibilityState={{ checked: highContrast }}
                    accessibilityLabel="Toggle high contrast"
                    style={[
                      styles.settingRow,
                      {
                        backgroundColor: theme.background,
                        borderColor: theme.border,
                        borderWidth: theme.borderWidth,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.settingLabel,
                        { color: theme.textPrimary, fontSize: theme.bodySize },
                      ]}
                    >
                      High Contrast
                    </Text>
                    <View
                      style={[
                        styles.statusBadge,
                        {
                          backgroundColor: highContrast
                            ? theme.statusOn
                            : theme.surface,
                          borderColor: theme.border,
                          borderWidth: theme.borderWidth,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.statusBadgeText,
                          {
                            color: highContrast
                              ? theme.statusOnText
                              : theme.textPrimary,
                            fontSize: theme.bodySize,
                          },
                        ]}
                      >
                        {highContrast ? "ON" : "OFF"}
                      </Text>
                    </View>
                  </Pressable>

                  <Pressable
                    onPress={onToggleDataSaver}
                    accessibilityRole="switch"
                    accessibilityState={{ checked: dataSaver }}
                    accessibilityLabel="Toggle data saver"
                    style={[
                      styles.settingRow,
                      {
                        backgroundColor: theme.background,
                        borderColor: theme.border,
                        borderWidth: theme.borderWidth,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.settingLabel,
                        { color: theme.textPrimary, fontSize: theme.bodySize },
                      ]}
                    >
                      Data Saver
                    </Text>
                    <View
                      style={[
                        styles.statusBadge,
                        {
                          backgroundColor: dataSaver
                            ? theme.statusOn
                            : theme.buttonBg,
                          borderColor: theme.border,
                          borderWidth: theme.borderWidth,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.statusBadgeText,
                          {
                            color: dataSaver
                              ? theme.statusOnText
                              : theme.buttonText,
                            fontSize: theme.bodySize,
                          },
                        ]}
                      >
                        {dataSaver ? "ON" : "OFF"}
                      </Text>
                    </View>
                  </Pressable>
                </View>

                <Text
                  accessibilityRole="header"
                  style={[
                    styles.sectionTitle,
                    { color: theme.textPrimary, fontSize: theme.titleSize },
                  ]}
                >
                  Saved works ({favorites.length})
                </Text>
              </View>
            }
            ListEmptyComponent={
              <View
                style={[
                  styles.emptyBox,
                  {
                    backgroundColor: theme.surface,
                    borderColor: theme.border,
                    borderWidth: theme.borderWidth,
                  },
                ]}
              >
                <Text
                  style={{
                    color: theme.textSecondary,
                    fontSize: theme.bodySize,
                    textAlign: "center",
                  }}
                >
                  No saved artworks yet.
                </Text>
              </View>
            }
            ListFooterComponent={<View style={{ height: 28 }} />}
            renderItem={({ item }) => {
              const effectiveUri = item.localImageUri ?? item.imageUrl;
              const alreadyKnown =
                Boolean(item.localImageUri) || isImageUriLoaded(effectiveUri);
              const isLoadedManually = Boolean(manuallyLoadedIds[item.id]);
              const hasFailed = Boolean(failedIds[item.id]);
              const shouldHideForDataSaver =
                dataSaver && !alreadyKnown && !isLoadedManually;
              const remaining = undoRemove.getRemaining(item.id);
              const isPending = remaining !== null;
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
                    importantForAccessibility={isPending ? "no-hide-descendants" : "auto"}
                    accessibilityElementsHidden={isPending}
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
                      <View style={styles.dataSaverBox}>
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
                            onPress={() => handleManualLoad(item.id)}
                            accessibilityRole="button"
                            accessibilityLabel={`Tap to load image for ${item.title}`}
                            style={[
                              styles.tapToLoadButton,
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
                      <View style={styles.dataSaverBox}>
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
                          onPress={() => handleManualLoad(item.id)}
                          accessibilityRole="button"
                          accessibilityLabel={`Retry image for ${item.title}`}
                          style={[
                            styles.tapToLoadButton,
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
                          setFailedIds((prev) => ({ ...prev, [item.id]: true }))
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

                  <View
                    importantForAccessibility={isPending ? "no-hide-descendants" : "auto"}
                    accessibilityElementsHidden={isPending}
                    style={[styles.metaRow, largeText && styles.metaColumn]}
                  >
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
                      onPress={() => undoRemove.startRemove(item)}
                      accessibilityRole="button"
                      accessibilityLabel={`Remove ${item.title} from saved works`}
                      style={[
                        styles.removeButton,
                        {
                          backgroundColor: theme.statusOn,
                          borderColor: theme.border,
                          borderWidth: theme.borderWidth,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.removeButtonText,
                          {
                            color: theme.statusOnText,
                            fontSize: theme.bodySize,
                          },
                        ]}
                      >
                        SAVED
                      </Text>
                    </Pressable>
                  </View>

                  {remaining ? (
                    <UndoRemoveOverlay
                      title={item.title}
                      seconds={remaining.seconds}
                      fraction={remaining.fraction}
                      theme={theme}
                      onUndo={() => undoRemove.undo(item)}
                    />
                  ) : null}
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

        <FullscreenModal
          artwork={selectedArtwork}
          savedImageUri={selectedArtwork?.localImageUri ?? null}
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
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 0,
  },
  headerBlock: {
    gap: 14,
    marginBottom: 14,
  },
  settingsCard: {
    borderRadius: 12,
    padding: 14,
    gap: 10,
  },
  sectionTitle: {
    fontWeight: "700",
  },
  settingRow: {
    minHeight: 50,
    borderRadius: 10,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  settingLabel: {
    fontWeight: "600",
    flex: 1,
  },
  statusBadge: {
    minHeight: 38,
    minWidth: 74,
    paddingHorizontal: 12,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  statusBadgeText: {
    fontWeight: "700",
  },
  emptyBox: {
    borderRadius: 12,
    padding: 20,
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
  dataSaverBox: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    padding: 12,
  },
  tapToLoadButton: {
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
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
  removeButton: {
    minHeight: 44,
    minWidth: 86,
    paddingHorizontal: 14,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    alignSelf: "flex-end",
  },
  removeButtonText: {
    fontWeight: "700",
  },
});