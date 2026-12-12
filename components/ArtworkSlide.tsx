import { useCallback, useEffect, useState } from "react";
import {
    Image,
    Pressable,
    StyleSheet,
    Text,
    useWindowDimensions,
    View,
} from "react-native";
import type { Artwork } from "../api/museum";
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

interface ArtworkSlideProps {
  artwork: Artwork;
  isSaved: boolean;
  isSaving?: boolean;
  savedImageUri?: string | null;
  dataSaver: boolean;
  cacheSyncVersion?: number;
  theme: AppTheme;
  slideHeight: number;
  onToggleSave: (artwork: Artwork) => void;
  onOpenFullscreen: (artwork: Artwork) => void;
}

export function ArtworkSlide({
  artwork,
  isSaved,
  isSaving = false,
  savedImageUri,
  dataSaver,
  cacheSyncVersion = 0,
  theme,
  slideHeight,
  onToggleSave,
  onOpenFullscreen,
}: ArtworkSlideProps) {
  // Large font (Raili): put SAVE under the title so both get the full width
  const { fontScale } = useWindowDimensions();
  const largeText = fontScale >= 1.35;
  const label = artworkLabel(artwork.title, artwork.creator);

  const effectiveUri = isSaved
    ? savedImageUri ?? artwork.imageUrl
    : artwork.imageUrl;

  const [loadedManually, setLoadedManually] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const [alreadyLoaded, setAlreadyLoaded] = useState<boolean>(() =>
    Boolean(savedImageUri) || isImageUriLoaded(effectiveUri)
  );
  const [retryToken, setRetryToken] = useState(0);

  const syncLoadedState = useCallback(async () => {
    if (savedImageUri || isImageUriLoaded(effectiveUri)) {
      setAlreadyLoaded(true);
      return;
    }
    await hydrateLoadedUris(true);
    if (savedImageUri || isImageUriLoaded(effectiveUri)) {
      setAlreadyLoaded(true);
    }
  }, [effectiveUri, savedImageUri]);

  useEffect(() => {
    let active = true;
    setLoadedManually(false);
    setImageFailed(false);
    setRetryToken(0);

    if (savedImageUri || isImageUriLoaded(effectiveUri)) {
      setAlreadyLoaded(true);
    } else {
      setAlreadyLoaded(false);
    }

    hydrateLoadedUris().then(() => {
      if (active && (savedImageUri || isImageUriLoaded(effectiveUri))) {
        setAlreadyLoaded(true);
      }
    });

    const unsubscribe = subscribeImageCache(() => {
      if (!active) return;
      if (savedImageUri || isImageUriLoaded(effectiveUri)) {
        setAlreadyLoaded(true);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [artwork.id, effectiveUri, savedImageUri]);

  useEffect(() => {
    syncLoadedState();
  }, [cacheSyncVersion, syncLoadedState]);

  const shouldBlockForDataSaver =
    dataSaver && !alreadyLoaded && !loadedManually;

  const handleImageLoad = async () => {
    setImageFailed(false);
    setAlreadyLoaded(true);
    if (effectiveUri) {
      await markImageUriLoaded(effectiveUri);
    }
  };

  const handleRetry = () => {
    setImageFailed(false);
    setLoadedManually(true);
    setRetryToken((n) => n + 1);
  };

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
        {shouldBlockForDataSaver ? (
          <View style={styles.centerBox}>
            <Text
              maxFontSizeMultiplier={MAX_FONT_SCALE_SLIDE}
              style={[
                styles.placeholderText,
                { color: theme.textSecondary, fontSize: theme.bodySize },
              ]}
            >
              Data Saver active
            </Text>
            {effectiveUri ? (
              <Pressable
                onPress={() => setLoadedManually(true)}
                accessibilityRole="button"
                accessibilityLabel="Tap to load image"
                style={[
                  styles.actionButton,
                  {
                    backgroundColor: theme.buttonBg,
                    borderColor: theme.border,
                    borderWidth: theme.borderWidth,
                  },
                ]}
              >
                <Text
                  maxFontSizeMultiplier={MAX_FONT_SCALE_SLIDE}
                  style={[
                    styles.actionButtonText,
                    { color: theme.buttonText, fontSize: theme.bodySize },
                  ]}
                >
                  Tap to load image
                </Text>
              </Pressable>
            ) : null}
          </View>
        ) : imageFailed ? (
          <View style={styles.centerBox}>
            <Text
              maxFontSizeMultiplier={MAX_FONT_SCALE_SLIDE}
              style={[
                styles.errorText,
                { color: theme.textPrimary, fontSize: theme.bodySize },
              ]}
            >
              Image server unreachable or timed out.
            </Text>
            <Pressable
              onPress={handleRetry}
              accessibilityRole="button"
              accessibilityLabel="Retry loading image"
              style={[
                styles.actionButton,
                {
                  backgroundColor: theme.buttonBg,
                  borderColor: theme.border,
                  borderWidth: theme.borderWidth,
                },
              ]}
            >
              <Text
                maxFontSizeMultiplier={MAX_FONT_SCALE_SLIDE}
                style={[
                  styles.actionButtonText,
                  { color: theme.buttonText, fontSize: theme.bodySize },
                ]}
              >
                Retry
              </Text>
            </Pressable>
          </View>
        ) : effectiveUri ? (
          <Image
            key={`${effectiveUri}-${retryToken}`}
            source={{ uri: effectiveUri }}
            style={styles.image}
            resizeMode="cover"
            onLoad={handleImageLoad}
            onError={() => setImageFailed(true)}
            accessible
            accessibilityRole="image"
            accessibilityLabel={`Artwork: ${label}`}
          />
        ) : (
          <View
            style={styles.centerBox}
            accessible
            accessibilityLabel={`No picture available for ${artwork.title}`}
          >
            <Text
              maxFontSizeMultiplier={MAX_FONT_SCALE_SLIDE}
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
          accessibilityLabel={`Open ${artwork.title} in fullscreen`}
          style={[
            styles.fullscreenButton,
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
              styles.fullscreenText,
              { color: theme.buttonText, fontSize: theme.bodySize },
            ]}
          >
            Fullscreen
          </Text>
        </Pressable>
      </View>

      <View style={[styles.bottomRow, largeText && styles.bottomColumn]}>
        <View style={[styles.meta, largeText && styles.metaFullWidth]}>
          <Text
            maxFontSizeMultiplier={MAX_FONT_SCALE_SLIDE}
            style={[
              styles.title,
              { color: theme.textPrimary, fontSize: theme.titleSize },
            ]}
            numberOfLines={2}
          >
            {artwork.title}
          </Text>
          {artwork.creator ? (
            <Text
              maxFontSizeMultiplier={MAX_FONT_SCALE_SLIDE}
              style={[
                styles.creator,
                { color: theme.textPrimary, fontSize: theme.bodySize },
              ]}
              numberOfLines={1}
            >
              {artwork.creator}
            </Text>
          ) : null}
        </View>

        <Pressable
          onPress={() => onToggleSave(artwork)}
          disabled={isSaving}
          accessibilityState={{ busy: isSaving, disabled: isSaving }}
          accessibilityRole="button"
          accessibilityLabel={
            isSaved
              ? `Remove ${artwork.title} from favorites`
              : `Save ${artwork.title} to favorites`
          }
          style={[
            styles.saveButton,
            {
              backgroundColor: isSaved ? theme.statusOn : theme.buttonBg,
              borderColor: theme.border,
              borderWidth: theme.borderWidth,
              opacity: isSaving ? 0.65 : 1,
            },
          ]}
        >
          <Text
            maxFontSizeMultiplier={MAX_FONT_SCALE_SLIDE}
            style={[
              styles.saveText,
              {
                color: isSaved ? theme.statusOnText : theme.buttonText,
                fontSize: theme.bodySize,
              },
            ]}
          >
            {isSaving && !isSaved ? "Saving…" : isSaved ? "SAVED" : "SAVE"}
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
    gap: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  placeholderText: {
    fontWeight: "700",
    textAlign: "center",
  },
  errorText: {
    fontWeight: "700",
    textAlign: "center",
  },
  actionButton: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  actionButtonText: {
    fontWeight: "700",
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
  bottomColumn: {
    flexDirection: "column",
    alignItems: "stretch",
  },
  metaFullWidth: {
    flex: 0,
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