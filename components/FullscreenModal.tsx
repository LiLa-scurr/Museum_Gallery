import { useEffect, useRef, useState } from "react";
import {
    ActivityIndicator,
    Image,
    type NativeScrollEvent,
    type NativeSyntheticEvent,
    Pressable,
    ScrollView,
    type ScrollViewInstance,
    StyleSheet,
    Text,
    useWindowDimensions,
    View,
} from "react-native";
import {
    type Artwork,
    type ArtworkDetail,
    DATA_SOURCE_TEXT,
    getArtworkDetail,
} from "../api/museum";
import {
    getCachedArtworkDetail,
    saveArtworkDetailToCache,
} from "../db/artworkDetails";
import {
    hydrateLoadedUris,
    isImageUriLoaded,
    markImageUriLoaded,
} from "../db/imageCache";
import type { AppTheme } from "../theme/colors";
import { artworkLabel, MAX_FONT_SCALE_BADGE } from "./accessibility";

interface FullscreenModalProps {
  artwork: Artwork | null;
  savedImageUri?: string | null;
  dataSaver?: boolean;
  theme: AppTheme;
  onClose: () => void;
}

function hasDetailFields(d: ArtworkDetail | null): boolean {
  if (!d) return false;
  return Boolean(
    d.creationDate ||
      d.technique ||
      d.measurements ||
      d.department ||
      d.culture ||
      d.collection ||
      d.creditline ||
      d.description
  );
}

export function FullscreenModal({
  artwork,
  savedImageUri = null,
  dataSaver = false,
  theme,
  onClose,
}: FullscreenModalProps) {
  const { width, height } = useWindowDimensions();

  const [detail, setDetail] = useState<ArtworkDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState<boolean>(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [detailRetryToken, setDetailRetryToken] = useState<number>(0);

  const [isZooming, setIsZooming] = useState<boolean>(false);
  const zoomScrollRef = useRef<ScrollViewInstance>(null);
  const zoomResetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [loadedManually, setLoadedManually] = useState<boolean>(false);
  const [imageFailed, setImageFailed] = useState<boolean>(false);
  const [retryToken, setRetryToken] = useState<number>(0);

  const imageUri = savedImageUri ?? detail?.uri ?? artwork?.imageUrl ?? null;

  const [alreadyLoaded, setAlreadyLoaded] = useState<boolean>(() =>
    Boolean(savedImageUri) || isImageUriLoaded(imageUri)
  );

  const [scrollHeight, setScrollHeight] = useState<number>(1);
  const [scrollOffset, setScrollOffset] = useState<number>(0);
  const [contentHeight, setContentHeight] = useState<number>(1);

  useEffect(() => {
    setDetailRetryToken(0);
  }, [artwork]);

  useEffect(() => {
    let active = true;
    // Cancels the detail request when another artwork opens or the view closes (C8)
    const controller = new AbortController();
    setScrollOffset(0);
    setIsZooming(false);
    setLoadedManually(false);
    setImageFailed(false);
    setRetryToken(0);
    setDetailError(null);

    if (!artwork) {
      setDetail(null);
      setAlreadyLoaded(false);
      return;
    }

    const initialUri = savedImageUri ?? artwork.imageUrl ?? null;
    setAlreadyLoaded(Boolean(savedImageUri) || isImageUriLoaded(initialUri));

    hydrateLoadedUris().then(() => {
      if (!active) return;
      setDetail((currentDetail) => {
        const currentUri =
          savedImageUri ?? currentDetail?.uri ?? artwork.imageUrl ?? null;
        if (Boolean(savedImageUri) || isImageUriLoaded(currentUri)) {
          setAlreadyLoaded(true);
        }
        return currentDetail;
      });
    });

    const fallbackDetail: ArtworkDetail = {
      uri: initialUri,
      aspectRatio: 1,
      title: artwork.title,
      creator: artwork.creator,
      creationDate: null,
      technique: null,
      measurements: null,
      department: null,
      culture: null,
      collection: null,
      creditline: null,
      description: null,
    };

    setDetail(fallbackDetail);
    setLoadingDetail(true);

    async function loadDetailWithOfflineCache() {
      let cached: ArtworkDetail | null = null;

      try {
        cached = await getCachedArtworkDetail(artwork!.id);
        if (!active) return;

        if (cached) {
          const cachedUri =
            savedImageUri ?? cached.uri ?? artwork!.imageUrl ?? null;
          setDetail({
            ...cached,
            uri: cachedUri,
          });
          if (Boolean(savedImageUri) || isImageUriLoaded(cachedUri)) {
            setAlreadyLoaded(true);
          }
        }
      } catch {
        // Ignore cache read errors and load from the API as usual
      }

      try {
        const full = await getArtworkDetail(artwork!.id, controller.signal);
        if (!active) return;

        const resolvedUri =
          savedImageUri ?? full.uri ?? artwork!.imageUrl ?? null;
        const resolvedDetail: ArtworkDetail = {
          ...full,
          uri: resolvedUri,
        };

        setDetail(resolvedDetail);
        setDetailError(null);

        if (Boolean(savedImageUri) || isImageUriLoaded(resolvedUri)) {
          setAlreadyLoaded(true);
        }

        await saveArtworkDetailToCache(artwork!.id, {
          ...full,
          uri: full.uri ?? artwork!.imageUrl ?? null,
        });
      } catch {
        if (!active) return;
        const hasCachedDetails = hasDetailFields(cached);
        setDetailError(
          hasCachedDetails
            ? "Offline mode: showing locally saved details."
            : "Offline or server unreachable — additional details unavailable."
        );
      } finally {
        if (active) setLoadingDetail(false);
      }
    }

    loadDetailWithOfflineCache();

    return () => {
      active = false;
      controller.abort();
    };
  }, [artwork, savedImageUri, detailRetryToken]);

  useEffect(() => {
    if (Boolean(savedImageUri) || isImageUriLoaded(imageUri)) {
      setAlreadyLoaded(true);
    }
  }, [imageUri, savedImageUri]);

  // Also put it back when the zoom ends without a last scroll event
  useEffect(() => {
    if (isZooming) return;
    const timer = setTimeout(() => {
      zoomScrollRef.current?.scrollTo({ x: 0, y: 0, animated: true });
    }, 50);
    return () => clearTimeout(timer);
  }, [isZooming]);

  useEffect(() => {
    return () => {
      if (zoomResetTimer.current) clearTimeout(zoomResetTimer.current);
    };
  }, []);

  if (!artwork) return null;

  const shouldBlockForDataSaver =
    dataSaver && !alreadyLoaded && !loadedManually;

  const handleImageLoad = async () => {
    setImageFailed(false);
    setAlreadyLoaded(true);
    if (imageUri) {
      await markImageUriLoaded(imageUri);
    }
  };

  const handleTapToLoad = async () => {
    setLoadedManually(true);
    if (imageUri) {
      await markImageUriLoaded(imageUri);
    }
  };

  const handleRetry = () => {
    setImageFailed(false);
    setLoadedManually(true);
    setRetryToken((n) => n + 1);
  };

  const handleRetryDetail = () => {
    setDetailError(null);
    setDetailRetryToken((n) => n + 1);
  };

  const ratio =
    detail?.aspectRatio && detail.aspectRatio > 0 ? detail.aspectRatio : 4 / 3;

  const maxFrameWidth = Math.max(180, width - 32);
  const maxFrameHeight = Math.max(180, height * 0.55);

  let frameWidth = maxFrameWidth;
  let frameHeight = frameWidth / ratio;

  if (frameHeight > maxFrameHeight) {
    frameHeight = maxFrameHeight;
    frameWidth = frameHeight * ratio;
  }

  const facts: { label: string; value: string | null }[] = [
    { label: "Date", value: detail?.creationDate ?? null },
    { label: "Culture", value: detail?.culture ?? null },
    { label: "Medium", value: detail?.technique ?? null },
    { label: "Dimensions", value: detail?.measurements ?? null },
    { label: "Department", value: detail?.department ?? null },
    { label: "Collection", value: detail?.collection ?? null },
    { label: "Credit", value: detail?.creditline ?? null },
  ];

  const visibleFacts = facts.filter(
    (fact): fact is { label: string; value: string } => Boolean(fact.value)
  );

  const handlePageScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    setScrollOffset(e.nativeEvent.contentOffset.y);
    setContentHeight(Math.max(1, e.nativeEvent.contentSize.height));
  };

  // After zooming out, the picture goes back to the middle at normal size,
  // exactly like before the zoom (BT-4: fast zoom in and out left it half off screen).
  const resetZoom = () => {
    const view = zoomScrollRef.current;
    if (!view) return;
    view.scrollResponderZoomTo({ x: 0, y: 0, width, height: frameHeight, animated: true });
    view.scrollTo({ x: 0, y: 0, animated: true });
  };

  const handleZoomScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const scale = e.nativeEvent.zoomScale ?? 1;
    const zooming = scale > 1.02;
    setIsZooming(zooming);

    if (zoomResetTimer.current) clearTimeout(zoomResetTimer.current);
    zoomResetTimer.current = null;
    if (zooming) return;

    const { x, y } = e.nativeEvent.contentOffset;
    if (Math.abs(x) > 0.5 || Math.abs(y) > 0.5 || Math.abs(scale - 1) > 0.001) {
      // Wait until the fingers are off and the bounce is over, then put it back
      zoomResetTimer.current = setTimeout(resetZoom, 150);
    }
  };

  const scrollableRange = Math.max(1, contentHeight - scrollHeight);
  const progress = Math.min(1, Math.max(0, scrollOffset / scrollableRange));
  const thumbHeight = Math.max(
    36,
    Math.min(
      scrollHeight,
      (scrollHeight / Math.max(1, contentHeight)) * scrollHeight
    )
  );
  const thumbTop = progress * Math.max(0, scrollHeight - thumbHeight);

  return (
    <View
      style={[styles.outerFill, { backgroundColor: theme.background }]}
      accessibilityViewIsModal
    >
      <View
        style={styles.scrollArea}
        onLayout={(e) => {
          const h = e.nativeEvent.layout.height;
          if (h > 0) setScrollHeight(h);
        }}
      >
        <ScrollView
          style={styles.pageScroll}
          contentContainerStyle={styles.pageContent}
          scrollEnabled={!isZooming}
          showsVerticalScrollIndicator={false}
          scrollEventThrottle={16}
          onScroll={handlePageScroll}
          onContentSizeChange={(_, h) => setContentHeight(Math.max(1, h))}
        >
          <View style={{ height: 32 }} />

          <View
            style={[
              styles.zoomOuter,
              {
                width,
                height: frameHeight,
                zIndex: isZooming ? 30 : 1,
              },
            ]}
          >
            {shouldBlockForDataSaver ? (
              <View
                style={[
                  styles.artBorderBox,
                  {
                    width: frameWidth,
                    height: frameHeight,
                    backgroundColor: theme.surface,
                    borderColor: theme.border,
                    borderWidth: theme.borderWidth,
                    gap: 12,
                    padding: 16,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.artPlaceholder,
                    {
                      color: theme.textSecondary,
                      fontSize: theme.bodySize,
                    },
                  ]}
                >
                  Data Saver active
                </Text>
                {imageUri ? (
                  <Pressable
                    onPress={handleTapToLoad}
                    accessibilityRole="button"
                    accessibilityLabel="Tap to load image"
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
            ) : imageFailed ? (
              <View
                style={[
                  styles.artBorderBox,
                  {
                    width: frameWidth,
                    height: frameHeight,
                    backgroundColor: theme.surface,
                    borderColor: theme.border,
                    borderWidth: theme.borderWidth,
                    gap: 12,
                    padding: 16,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.artPlaceholder,
                    {
                      color: theme.textPrimary,
                      fontSize: theme.bodySize,
                    },
                  ]}
                >
                  Image server unreachable or timed out.
                </Text>
                <Pressable
                  onPress={handleRetry}
                  accessibilityRole="button"
                  accessibilityLabel="Retry loading image"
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
            ) : loadingDetail && !imageUri ? (
              <View
                style={[
                  styles.artBorderBox,
                  {
                    width: frameWidth,
                    height: frameHeight,
                    backgroundColor: theme.surface,
                    borderColor: theme.border,
                    borderWidth: theme.borderWidth,
                  },
                ]}
              >
                <ActivityIndicator size="large" color={theme.textPrimary} />
              </View>
            ) : imageUri ? (
              <ScrollView
                ref={zoomScrollRef}
                style={[
                  styles.zoomScroll,
                  {
                    width,
                    height: isZooming
                      ? Math.max(frameHeight, height - 40)
                      : frameHeight,
                  },
                ]}
                contentContainerStyle={[
                  styles.zoomContent,
                  {
                    minWidth: width,
                    minHeight: isZooming
                      ? Math.max(frameHeight, height - 40)
                      : frameHeight,
                  },
                ]}
                maximumZoomScale={5}
                minimumZoomScale={1}
                bouncesZoom
                nestedScrollEnabled
                scrollEventThrottle={16}
                onScroll={handleZoomScroll}
                onScrollEndDrag={handleZoomScroll}
                onMomentumScrollEnd={handleZoomScroll}
                showsHorizontalScrollIndicator={false}
                showsVerticalScrollIndicator={false}
                centerContent
              >
                <View
                  style={[
                    styles.artBorderBox,
                    {
                      width: frameWidth,
                      height: frameHeight,
                      backgroundColor: theme.surface,
                      borderColor: theme.border,
                      borderWidth: theme.borderWidth,
                    },
                  ]}
                >
                  <Image
                    key={`${imageUri}-${retryToken}`}
                    source={{ uri: imageUri }}
                    style={{
                      width: frameWidth,
                      height: frameHeight,
                    }}
                    resizeMode="cover"
                    onLoad={handleImageLoad}
                    onError={() => setImageFailed(true)}
                    accessible
                    accessibilityRole="image"
                    accessibilityLabel={`Artwork: ${artworkLabel(
                      detail?.title ?? artwork.title,
                      detail?.creator ?? artwork.creator
                    )}`}
                  />
                </View>
              </ScrollView>
            ) : (
              <View
                style={[
                  styles.artBorderBox,
                  {
                    width: frameWidth,
                    height: frameHeight,
                    backgroundColor: theme.surface,
                    borderColor: theme.border,
                    borderWidth: theme.borderWidth,
                  },
                ]}
                accessible
                accessibilityLabel="No picture available for this artwork"
              >
                <Text
                  maxFontSizeMultiplier={MAX_FONT_SCALE_BADGE}
                  style={[
                    styles.artPlaceholder,
                    {
                      color: theme.textPrimary,
                      fontSize: theme.titleSize * 1.4,
                    },
                  ]}
                >
                  ART
                </Text>
              </View>
            )}
          </View>

          <Pressable
            onPress={onClose}
            disabled={isZooming}
            accessibilityRole="button"
            accessibilityLabel="Exit fullscreen"
            style={[
              styles.exitButton,
              {
                backgroundColor: theme.buttonBg,
                borderColor: theme.border,
                borderWidth: theme.borderWidth,
                opacity: isZooming ? 0.25 : 1,
              },
            ]}
          >
            <Text
              style={[
                styles.exitText,
                { color: theme.buttonText, fontSize: theme.titleSize },
              ]}
            >
              Exit Fullscreen
            </Text>
          </Pressable>

          <View style={styles.metaBlock}>
            <Text
              accessibilityRole="header"
              style={[
                styles.title,
                { color: theme.textPrimary, fontSize: theme.titleSize * 1.15 },
              ]}
            >
              {detail?.title ?? artwork.title}
            </Text>

            {(detail?.creator ?? artwork.creator) ? (
              <Text
                style={[
                  styles.artist,
                  { color: theme.textSecondary, fontSize: theme.titleSize },
                ]}
              >
                {detail?.creator ?? artwork.creator}
              </Text>
            ) : null}
          </View>

          {loadingDetail &&
          visibleFacts.length === 0 &&
          !detail?.description ? (
            <ActivityIndicator size="small" color={theme.textSecondary} />
          ) : null}

          {detailError && !loadingDetail ? (
            <View
              style={[
                styles.noticeCard,
                {
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                  borderWidth: theme.borderWidth,
                },
              ]}
            >
              <Text
                accessibilityRole="alert"
                style={[
                  styles.noticeText,
                  { color: theme.textSecondary, fontSize: theme.bodySize },
                ]}
              >
                {detailError}
              </Text>
              {visibleFacts.length === 0 && !detail?.description ? (
                <Pressable
                  onPress={handleRetryDetail}
                  accessibilityRole="button"
                  accessibilityLabel="Retry loading artwork details"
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

          {visibleFacts.length > 0 ? (
            <View
              style={[
                styles.factsCard,
                {
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                  borderWidth: theme.borderWidth,
                },
              ]}
            >
              {visibleFacts.map((fact) => (
                <View key={fact.label} style={styles.factRow}>
                  <Text
                    style={[
                      styles.factLabel,
                      { color: theme.textSecondary, fontSize: theme.bodySize },
                    ]}
                  >
                    {fact.label}
                  </Text>
                  <Text
                    style={[
                      styles.factValue,
                      { color: theme.textPrimary, fontSize: theme.bodySize },
                    ]}
                  >
                    {fact.value}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}

          {detail?.description ? (
            <View
              style={[
                styles.descriptionCard,
                {
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                  borderWidth: theme.borderWidth,
                },
              ]}
            >
              <Text
                style={[
                  styles.descriptionText,
                  { color: theme.textPrimary, fontSize: theme.bodySize },
                ]}
              >
                {detail.description}
              </Text>
            </View>
          ) : null}

          <Text
            style={[
              styles.sourceText,
              { color: theme.textSecondary, fontSize: theme.bodySize * 0.875 },
            ]}
          >
            {DATA_SOURCE_TEXT}
          </Text>

          <View style={{ height: 32 }} />
        </ScrollView>

        {contentHeight > scrollHeight && (
          <View
            pointerEvents="none"
            style={[
              styles.scrollbarTrack,
              {
                height: scrollHeight,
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
    </View>
  );
}

const styles = StyleSheet.create({
  outerFill: {
    ...StyleSheet.absoluteFill,
    zIndex: 100,
    elevation: 100,
  },
  scrollArea: {
    flex: 1,
    position: "relative",
  },
  pageScroll: {
    flex: 1,
  },
  pageContent: {
    paddingHorizontal: 16,
    paddingTop: 0,
    paddingBottom: 0,
    gap: 12,
    alignItems: "center",
  },
  zoomOuter: {
    overflow: "visible",
    justifyContent: "center",
    alignItems: "center",
  },
  zoomScroll: {
    overflow: "visible",
  },
  zoomContent: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  artBorderBox: {
    borderRadius: 12,
    overflow: "visible",
    justifyContent: "center",
    alignItems: "center",
  },
  artPlaceholder: {
    fontWeight: "700",
    textAlign: "center",
  },
  tapToLoadButton: {
    minHeight: 42,
    paddingHorizontal: 16,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  exitButton: {
    alignSelf: "center",
    minHeight: 52,
    paddingHorizontal: 26,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  exitText: {
    fontWeight: "700",
  },
  metaBlock: {
    width: "100%",
    alignItems: "center",
    paddingHorizontal: 8,
    gap: 6,
  },
  title: {
    fontWeight: "700",
    textAlign: "center",
  },
  artist: {
    fontWeight: "500",
    textAlign: "center",
  },
  noticeCard: {
    width: "100%",
    borderRadius: 12,
    padding: 12,
    gap: 10,
    alignItems: "center",
  },
  noticeText: {
    textAlign: "center",
    fontWeight: "500",
  },
  factsCard: {
    width: "100%",
    borderRadius: 12,
    padding: 14,
    gap: 10,
  },
  factRow: {
    gap: 2,
  },
  factLabel: {
    fontWeight: "700",
  },
  factValue: {
    fontWeight: "400",
  },
  descriptionCard: {
    width: "100%",
    borderRadius: 12,
    padding: 14,
  },
  descriptionText: {
    lineHeight: 22,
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
  sourceText: {
    textAlign: "center",
    paddingHorizontal: 16,
    marginTop: 8,
  },
});