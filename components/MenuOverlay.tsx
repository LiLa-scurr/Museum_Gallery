import { useState } from "react";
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
import type { AppTheme } from "../theme/colors";
import { FullscreenModal } from "./FullscreenModal";

interface MenuOverlayProps {
  visible: boolean;
  theme: AppTheme;
  highContrast: boolean;
  dataSaver: boolean;
  favorites: Artwork[];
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
  const { width, height } = useWindowDimensions();
  const [selectedArtwork, setSelectedArtwork] = useState<Artwork | null>(null);

  const cardImageHeight = Math.max(130, Math.min(200, Math.floor(height * 0.19)));
  const cardImageWidth = Math.max(160, width - 32);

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
        <FlatList
          data={favorites}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          ItemSeparatorComponent={() => <View style={{ height: 14 }} />}
          ListHeaderComponent={
            <View style={styles.headerBlock}>
              <View style={styles.topRow}>
                <Text
                  style={[
                    styles.heading,
                    { color: theme.textPrimary, fontSize: theme.titleSize * 1.15 },
                  ]}
                >
                  Menu
                </Text>

                <Pressable
                  onPress={onClose}
                  accessibilityRole="button"
                  accessibilityLabel="Close menu"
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
                      { color: theme.textPrimary, fontSize: theme.titleSize },
                    ]}
                  >
                    Close
                  </Text>
                </Pressable>
              </View>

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
                          color: dataSaver
                            ? theme.statusOnText
                            : theme.textPrimary,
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
          renderItem={({ item }) => (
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
                  onPress={() => onRemoveFavorite(item)}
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
            </View>
          )}
        />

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
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 44,
    paddingBottom: 0,
  },
  headerBlock: {
    gap: 14,
    marginBottom: 14,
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
    minHeight: 54,
    minWidth: 112,
    paddingHorizontal: 22,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  buttonText: {
    fontWeight: "700",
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