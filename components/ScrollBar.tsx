// components/ScrollBar.tsx – the same yellow/grey scrollbar as on the home feed,
// for the lists in Saved Works (Menu) and Search. It only shows when the list is longer than the screen.
import { useCallback, useState } from "react";
import {
    type LayoutChangeEvent,
    type NativeScrollEvent,
    type NativeSyntheticEvent,
    StyleSheet,
    View,
} from "react-native";
import type { AppTheme } from "../theme/colors";

// Keeps track of list height, content height and scroll position.
export function useScrollBar() {
  const [viewHeight, setViewHeight] = useState<number>(1);
  const [contentHeight, setContentHeight] = useState<number>(1);
  const [offset, setOffset] = useState<number>(0);

  const onLayout = (e: LayoutChangeEvent) => {
    const h = e.nativeEvent.layout.height;
    if (h > 0) setViewHeight(h);
  };

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    setOffset(e.nativeEvent.contentOffset.y);
    setContentHeight(Math.max(1, e.nativeEvent.contentSize.height));
  };

  const onContentSizeChange = (_w: number, h: number) => {
    setContentHeight(Math.max(1, h));
  };

  // A new list always starts at the top (screen opened again, new search).
  const reset = useCallback(() => setOffset(0), []);

  return { viewHeight, contentHeight, offset, onLayout, onScroll, onContentSizeChange, reset };
}

interface ScrollBarProps {
  theme: AppTheme;
  viewHeight: number;
  contentHeight: number;
  offset: number;
}

// Same size, place and colours as the scrollbar in HomeScreen.
export function ScrollBar({ theme, viewHeight, contentHeight, offset }: ScrollBarProps) {
  if (contentHeight <= viewHeight + 1) return null;

  const scrollableHeight = Math.max(1, contentHeight - viewHeight);
  const progress = Math.min(1, Math.max(0, offset / scrollableHeight));
  const thumbHeight = Math.max(
    36,
    Math.min(viewHeight, (viewHeight / Math.max(1, contentHeight)) * viewHeight)
  );
  const thumbTop = progress * Math.max(0, viewHeight - thumbHeight);

  return (
    <View
      pointerEvents="none"
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={[styles.track, { height: viewHeight, backgroundColor: theme.scroll }]}
    >
      <View
        style={[
          styles.thumb,
          {
            height: thumbHeight,
            transform: [{ translateY: thumbTop }],
            backgroundColor: theme.bar,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    position: "absolute",
    right: 6,
    top: 0,
    width: 6,
    borderRadius: 3,
  },
  thumb: {
    width: 6,
    borderRadius: 3,
  },
});
