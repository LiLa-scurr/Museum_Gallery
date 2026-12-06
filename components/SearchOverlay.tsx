import { useState } from "react";
import {
    ActivityIndicator,
    Modal,
    Pressable,
    SafeAreaView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";
import { type Artwork, searchArtworks } from "../api/museum";
import type { AppTheme } from "../theme/colors";

interface SearchOverlayProps {
  visible: boolean;
  theme: AppTheme;
  onClose: () => void;
  onResultsLoaded?: (results: Artwork[], query: string) => void;
}

export function SearchOverlay({
  visible,
  theme,
  onClose,
  onResultsLoaded,
}: SearchOverlayProps) {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const handleSearch = async () => {
    const trimmed = query.trim();
    if (!trimmed) {
      setError("Please enter a search word.");
      setStatusMessage(null);
      return;
    }

    setError(null);
    setStatusMessage(null);
    setLoading(true);

    try {
      const result = await searchArtworks(trimmed, 0, 10);
      setStatusMessage(
        `${result.items.length} result${result.items.length === 1 ? "" : "s"} found (total: ${result.total}) for "${trimmed}".`
      );
      onResultsLoaded?.(result.items, trimmed);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Search failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={styles.content}>
          <View style={styles.headerRow}>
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
            onSubmitEditing={handleSearch}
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
            onPress={handleSearch}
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

          {loading ? (
            <View style={styles.feedbackRow}>
              <ActivityIndicator size="small" color={theme.textPrimary} />
              <Text
                style={{ color: theme.textSecondary, fontSize: theme.bodySize }}
              >
                Searching...
              </Text>
            </View>
          ) : null}

          {error ? (
            <Text
              style={[
                styles.feedbackText,
                { color: theme.statusOff, fontSize: theme.bodySize },
              ]}
            >
              {error}
            </Text>
          ) : null}

          {!loading && !error && statusMessage ? (
            <Text
              style={[
                styles.feedbackText,
                { color: theme.textPrimary, fontSize: theme.bodySize },
              ]}
            >
              {statusMessage}
            </Text>
          ) : null}
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    padding: 16,
    gap: 14,
  },
  headerRow: {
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
    minHeight: 52,
    borderRadius: 12,
    paddingHorizontal: 14,
  },
  searchButton: {
    minHeight: 54,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 18,
  },
  buttonText: {
    fontWeight: "700",
  },
  feedbackRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 4,
  },
  feedbackText: {
    marginTop: 4,
  },
});