import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { colors } from '../../../theme/colors';

const SKELETON_LABEL_WIDTHS = [60, 48, 66, 58, 54, 64, 50, 62, 44] as const;

interface CategoryGridSkeletonProps {
  readonly count?: number;
}

export function CategoryGridSkeleton({ count = 9 }: CategoryGridSkeletonProps) {
  const opacity = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 750,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.45,
          duration: 750,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    animation.start();
    return () => {
      animation.stop();
    };
  }, [opacity]);

  return (
    <View
      style={styles.grid}
      accessibilityRole="progressbar"
      accessibilityLabel="Loading categories"
    >
      {Array.from({ length: count }, (_, index) => {
        const labelWidth =
          SKELETON_LABEL_WIDTHS[index % SKELETON_LABEL_WIDTHS.length];
        return (
          <View key={index} style={styles.gridItem}>
            <Animated.View style={[styles.tileSkeleton, { opacity }]} />
            <Animated.View
              style={[styles.labelSkeleton, { width: labelWidth, opacity }]}
            />
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 26,
  },
  gridItem: {
    width: '33.333%',
    alignItems: 'center',
    gap: 8,
  },
  tileSkeleton: {
    width: 88,
    height: 88,
    borderRadius: 26,
    backgroundColor: colors.surfaceTint,
  },
  labelSkeleton: {
    height: 14,
    borderRadius: 7,
    marginVertical: 2,
    backgroundColor: colors.surfaceTint,
  },
});
