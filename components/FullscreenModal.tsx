import { useEffect, useState } from "react";
import {
    ActivityIndicator,
    Image,
    Modal,
    type NativeScrollEvent,
    type NativeSyntheticEvent,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    useWindowDimensions,
    View,
} from "react-native";
import {
    type Artwork,
    type ArtworkDetail,
    getArtworkDetail,
} from "../api/museum";
import type { AppTheme } from "../theme/colors";

interface FullscreenModalProps {
  artwork: Artwork | null;
  theme: AppTheme;
  onClose: () => void;
}

export function FullscreenModal({
  artwork,
  theme,
  onClose,
}: FullscreenModalProps) {
  const { width, height } = useWindowDimensions();

  const [detail, setDetail] = useState<ArtworkDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState<boolean>(false);
  const [isZooming, setIsZooming] = useState<boolean>(false);

  const [scrollHeight, setScrollHeight] = useState<number>(1);
  const [scrollOffset, setScrollOffset] = useState<number>(0);
  const [contentHeight, setContentHeight] = useState<number>(1);

  useEffect(() => {
    let active = true;
    setScrollOffset(0);
    setIsZooming(false);

    if (!artwork) {
      setDetail(null);
      return;
    }

    setDetail({
      uri: artwork.imageUrl,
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
    });
    setLoadingDetail(true);

    getArtworkDetail(artwork.id)
      .then((full) => {
        if (active) setDetail(full);
      })
      .catch(() => {
        // Basisdaten bleiben erhalten
      })
      .finally(() => {
        if (active) setLoadingDetail(false);
      });

    return () => {
      active = false;
    };
  }, [artwork]);

  if (!artwork) return null;

  const isHighContrastDark =
    theme.textPrimary.toLowerCase() === "#ffffff" ||
    theme.textPrimary.toLowerCase() === "#fff";

  const modalBg = isHighContrastDark ? "#1C1C1C" : "#E3E3E3";
  const cardBg = isHighContrastDark ? "#2A2A2A" : "#D4D4D4";
  const modalBorder = isHighContrastDark ? "#FFFFFF" : "#222222";
  const primaryText = isHighContrastDark ? "#FFFFFF" : "#111111";
  const secondaryText = isHighContrastDark ? "#D4D4D4" : "#3A3A3A";

  const imageUri = detail?.uri ?? artwork.imageUrl;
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

  const handleZoomScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const scale = e.nativeEvent.zoomScale ?? 1;
    setIsZooming(scale > 1.02);
  };

  const scrollableRange = Math.max(1, contentHeight - scrollHeight);
  const progress = Math.min(1, Math.max(0, scrollOffset / scrollableRange));
  const thumbHeight = Math.max(
    36,
    Math.min(scrollHeight, (scrollHeight / Math.max(1, contentHeight)) * scrollHeight)
  );
  const thumbTop = progress * Math.max(0, scrollHeight - thumbHeight);

  return (
    <Modal
      visible={Boolean(artwork)}
      animationType="fade"
      presentationStyle="fullScreen"
      supportedOrientations={[
        "portrait",
        "portrait-upside-down",
        "landscape",
        "landscape-left",
        "landscape-right",
      ]}
      onRequestClose={onClose}
    >
      <View style={[styles.outerFill, { backgroundColor: modalBg }]}>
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
              {loadingDetail && !imageUri ? (
                <View
                  style={[
                    styles.artBorderBox,
                    {
                      width: frameWidth,
                      height: frameHeight,
                      backgroundColor: cardBg,
                      borderColor: modalBorder,
                      borderWidth: theme.borderWidth,
                    },
                  ]}
                >
                  <ActivityIndicator size="large" color={primaryText} />
                </View>
              ) : imageUri ? (
                <ScrollView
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
                        backgroundColor: cardBg,
                        borderColor: modalBorder,
                        borderWidth: theme.borderWidth,
                      },
                    ]}
                  >
                    <Image
                      source={{ uri: imageUri }}
                      style={{
                        width: frameWidth,
                        height: frameHeight,
                      }}
                      resizeMode="cover"
                      accessibilityLabel={`Fullscreen artwork: ${artwork.title}`}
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
                      backgroundColor: cardBg,
                      borderColor: modalBorder,
                      borderWidth: theme.borderWidth,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.artPlaceholder,
                      { color: primaryText, fontSize: theme.titleSize * 1.4 },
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
                  backgroundColor: cardBg,
                  borderColor: modalBorder,
                  borderWidth: theme.borderWidth,
                  opacity: isZooming ? 0.25 : 1,
                },
              ]}
            >
              <Text
                style={[
                  styles.exitText,
                  { color: primaryText, fontSize: theme.titleSize },
                ]}
              >
                Exit Fullscreen
              </Text>
            </Pressable>

            <View style={styles.metaBlock}>
              <Text
                style={[
                  styles.title,
                  { color: primaryText, fontSize: theme.titleSize * 1.15 },
                ]}
              >
                {detail?.title ?? artwork.title}
              </Text>

              {(detail?.creator ?? artwork.creator) ? (
                <Text
                  style={[
                    styles.artist,
                    { color: secondaryText, fontSize: theme.titleSize },
                  ]}
                >
                  {detail?.creator ?? artwork.creator}
                </Text>
              ) : null}
            </View>

            {loadingDetail && visibleFacts.length === 0 && !detail?.description ? (
              <ActivityIndicator size="small" color={secondaryText} />
            ) : null}

            {visibleFacts.length > 0 ? (
              <View
                style={[
                  styles.factsCard,
                  {
                    backgroundColor: cardBg,
                    borderColor: modalBorder,
                    borderWidth: theme.borderWidth,
                  },
                ]}
              >
                {visibleFacts.map((fact) => (
                  <View key={fact.label} style={styles.factRow}>
                    <Text
                      style={[
                        styles.factLabel,
                        { color: secondaryText, fontSize: theme.bodySize },
                      ]}
                    >
                      {fact.label}
                    </Text>
                    <Text
                      style={[
                        styles.factValue,
                        { color: primaryText, fontSize: theme.bodySize },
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
                    backgroundColor: cardBg,
                    borderColor: modalBorder,
                    borderWidth: theme.borderWidth,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.descriptionText,
                    { color: primaryText, fontSize: theme.bodySize },
                  ]}
                >
                  {detail.description}
                </Text>
              </View>
            ) : null}

            <View style={{ height: 32 }} />
          </ScrollView>

          {contentHeight > scrollHeight && (
            <View
              pointerEvents="none"
              style={[
                styles.scrollbarTrack,
                {
                  height: scrollHeight,
                  backgroundColor: modalBorder,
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
    </Modal>
  );
}

const styles = StyleSheet.create({
  outerFill: {
    flex: 1,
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
});