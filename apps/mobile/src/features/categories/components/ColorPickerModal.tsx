import { Check, Pipette, SwatchBook, X } from 'lucide-react-native';
import { type ComponentRef, useEffect, useMemo, useRef, useState } from 'react';
import {
  Keyboard,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../../theme/colors';
import { CategoryIcon } from '../CategoryIcon';
import { DEFAULT_CATEGORY_COLOR, DEFAULT_CATEGORY_ICON } from '../type/category.type';
import { isValidHexColor } from '../utils/category.utils';
import {
  clamp,
  FULL_COLOR_PALETTE,
  hexToHsl,
  type HslColor,
  hslToHex,
  sanitizeHexInput,
} from '../utils/color.utils';

type ColorPickerTab = 'palette' | 'custom';

interface ColorPickerModalProps {
  readonly visible: boolean;
  readonly selectedColor: string | null;
  readonly selectedIcon: string | null;
  readonly onSelect: (hex: string) => void;
  readonly onClose: () => void;
}

interface ColorSliderProps {
  readonly label: string;
  readonly valueText: string;
  readonly value: number;
  readonly min: number;
  readonly max: number;
  readonly stops: readonly string[];
  readonly thumbColor: string;
  readonly onChange: (nextValue: number) => void;
}

function ColorSlider({
  label,
  valueText,
  value,
  min,
  max,
  stops,
  thumbColor,
  onChange,
}: ColorSliderProps) {
  const trackRef = useRef<ComponentRef<typeof View>>(null);
  const trackMetricsRef = useRef({ x: 0, width: 1 });
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const updateFromPageX = (pageX: number) => {
    const { x, width } = trackMetricsRef.current;
    if (width <= 0) return;
    const ratio = clamp((pageX - x) / width, 0, 1);
    const nextValue = Math.round(min + ratio * (max - min));
    onChangeRef.current(nextValue);
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (evt) => {
        const pageX = evt.nativeEvent.pageX;
        trackRef.current?.measureInWindow((x, _y, width) => {
          if (width > 0) {
            trackMetricsRef.current = { x, width };
          }
          updateFromPageX(pageX);
        });
      },
      onPanResponderMove: (evt) => {
        updateFromPageX(evt.nativeEvent.pageX);
      },
    }),
  ).current;

  const ratio = clamp((value - min) / (max - min), 0, 1);

  return (
    <View style={styles.sliderBlock}>
      <View style={styles.sliderLabelRow}>
        <Text style={styles.sliderLabel}>{label}</Text>
        <Text style={styles.sliderValue}>{valueText}</Text>
      </View>

      <View
        ref={trackRef}
        onLayout={() => {
          trackRef.current?.measureInWindow((x, _y, width) => {
            if (width > 0) {
              trackMetricsRef.current = { x, width };
            }
          });
        }}
        {...panResponder.panHandlers}
        style={styles.sliderTouchArea}
      >
        <View style={styles.sliderTrack}>
          {stops.map((stopColor, index) => (
            <View
              key={index}
              style={[styles.sliderStop, { backgroundColor: stopColor }]}
            />
          ))}
        </View>
        <View
          pointerEvents="none"
          style={[
            styles.sliderThumb,
            {
              left: `${ratio * 100}%`,
              backgroundColor: thumbColor,
            },
          ]}
        />
      </View>
    </View>
  );
}

const HUE_STOPS: readonly string[] = Array.from({ length: 36 }, (_, index) =>
  hslToHex(index * 10, 95, 52),
);

export function ColorPickerModal({
  visible,
  selectedColor,
  selectedIcon,
  onSelect,
  onClose,
}: ColorPickerModalProps) {
  const insets = useSafeAreaInsets();
  const [activeTab, setActiveTab] = useState<ColorPickerTab>('palette');
  const [hsl, setHsl] = useState<HslColor>(() =>
    hexToHsl(selectedColor ?? DEFAULT_CATEGORY_COLOR),
  );
  const [hexInput, setHexInput] = useState<string>(
    (selectedColor ?? DEFAULT_CATEGORY_COLOR).toUpperCase(),
  );
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    if (!visible) {
      setKeyboardHeight(0);
      return;
    }
    const baseHex = (selectedColor ?? DEFAULT_CATEGORY_COLOR).toUpperCase();
    setHsl(hexToHsl(baseHex));
    setHexInput(baseHex);
    const isPreset = FULL_COLOR_PALETTE.some((item) => item.hex === baseHex);
    setActiveTab(selectedColor && !isPreset ? 'custom' : 'palette');
  }, [visible, selectedColor]);

  useEffect(() => {
    if (!visible) return;
    const showEvent =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, (evt) => {
      setKeyboardHeight(evt.endCoordinates.height);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
    });
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [visible]);

  const customHex = useMemo(() => hslToHex(hsl.h, hsl.s, hsl.l), [hsl]);

  const saturationStops = useMemo(
    () =>
      Array.from({ length: 20 }, (_, index) =>
        hslToHex(hsl.h, Math.round((index / 19) * 100), hsl.l),
      ),
    [hsl.h, hsl.l],
  );

  const lightnessStops = useMemo(
    () =>
      Array.from({ length: 20 }, (_, index) =>
        hslToHex(hsl.h, hsl.s, Math.round(12 + (index / 19) * 76)),
      ),
    [hsl.h, hsl.s],
  );

  const handleUpdateHsl = (next: HslColor) => {
    setHsl(next);
    setHexInput(hslToHex(next.h, next.s, next.l));
  };

  const handleHexTextChange = (raw: string) => {
    const sanitized = sanitizeHexInput(raw);
    setHexInput(sanitized);
    if (isValidHexColor(sanitized)) {
      setHsl(hexToHsl(sanitized));
    }
  };

  const handleApplyCustom = () => {
    const resolved = isValidHexColor(hexInput)
      ? hexInput.trim().toUpperCase()
      : customHex;
    onSelect(resolved);
  };

  const previewIconKey = selectedIcon ?? DEFAULT_CATEGORY_ICON;
  const isHexInputValid = isValidHexColor(hexInput);
  const normalizedSelected = selectedColor?.trim().toUpperCase() ?? null;

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View
        style={[
          styles.overlay,
          { paddingTop: Math.max(insets.top + 64, 80) },
        ]}
      >
        <Pressable
          style={styles.backdrop}
          onPress={() => {
            Keyboard.dismiss();
            onClose();
          }}
          accessibilityLabel="Close color picker"
        />

        <View
          style={[
            styles.sheet,
            { paddingBottom: Math.max(insets.bottom + 16, 24) },
          ]}
        >
          <View style={styles.header}>
            <View>
              <Text style={styles.title} accessibilityRole="header">
                Select Color
              </Text>
              <Text style={styles.subtitle}>
                {activeTab === 'palette'
                  ? `${FULL_COLOR_PALETTE.length} curated colors`
                  : 'Pick any HEX color'}
              </Text>
            </View>

            <Pressable
              onPress={onClose}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Close color picker"
              style={({ pressed }) => [
                styles.closeButton,
                pressed && styles.pressed,
              ]}
            >
              <X size={18} color={colors.brandDarkest} strokeWidth={2.2} />
            </Pressable>
          </View>

          {/* Segmented Tabs */}
          <View style={styles.tabBar}>
            <Pressable
              onPress={() => setActiveTab('palette')}
              accessibilityRole="tab"
              accessibilityState={{ selected: activeTab === 'palette' }}
              style={[
                styles.tabButton,
                activeTab === 'palette' && styles.tabButtonActive,
              ]}
            >
              <SwatchBook
                size={15}
                color={
                  activeTab === 'palette'
                    ? colors.brandDarkest
                    : colors.textMuted
                }
                strokeWidth={2.1}
              />
              <Text
                style={[
                  styles.tabText,
                  activeTab === 'palette' && styles.tabTextActive,
                ]}
              >
                Palette
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setActiveTab('custom')}
              accessibilityRole="tab"
              accessibilityState={{ selected: activeTab === 'custom' }}
              style={[
                styles.tabButton,
                activeTab === 'custom' && styles.tabButtonActive,
              ]}
            >
              <Pipette
                size={15}
                color={
                  activeTab === 'custom'
                    ? colors.brandDarkest
                    : colors.textMuted
                }
                strokeWidth={2.1}
              />
              <Text
                style={[
                  styles.tabText,
                  activeTab === 'custom' && styles.tabTextActive,
                ]}
              >
                Custom Color
              </Text>
            </Pressable>
          </View>

          {activeTab === 'palette' ? (
            <ScrollView
              style={styles.scroll}
              contentContainerStyle={styles.paletteGrid}
              showsVerticalScrollIndicator={false}
            >
              {FULL_COLOR_PALETTE.map((item) => {
                const isSelected = item.hex === normalizedSelected;
                return (
                  <Pressable
                    key={item.hex}
                    onPress={() => onSelect(item.hex)}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: isSelected }}
                    accessibilityLabel={`${item.label} (${item.hex})`}
                    style={({ pressed }) => [
                      styles.swatchCell,
                      pressed && styles.pressed,
                    ]}
                  >
                    <View
                      style={[
                        styles.swatchCircle,
                        { backgroundColor: item.hex },
                        isSelected && styles.swatchCircleSelected,
                      ]}
                    >
                      {isSelected ? (
                        <Check
                          size={22}
                          color={colors.white}
                          strokeWidth={2.8}
                        />
                      ) : selectedIcon ? (
                        <CategoryIcon
                          icon={selectedIcon}
                          size={20}
                          color={colors.white}
                          strokeWidth={2}
                        />
                      ) : null}
                    </View>
                    <Text
                      style={[
                        styles.swatchLabel,
                        isSelected && styles.swatchLabelSelected,
                      ]}
                      numberOfLines={1}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          ) : (
            <ScrollView
              style={styles.scroll}
              contentContainerStyle={[
                styles.customContent,
                { paddingBottom: keyboardHeight + 24 },
              ]}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
              showsVerticalScrollIndicator={false}
            >
              {/* Live Tile Preview + HEX Input */}
              <View style={styles.previewCard}>
                <View
                  style={[
                    styles.previewTile,
                    { backgroundColor: customHex },
                  ]}
                >
                  <CategoryIcon
                    icon={previewIconKey}
                    size={32}
                    color={colors.white}
                    strokeWidth={1.9}
                  />
                </View>

                <View style={styles.hexSection}>
                  <Text style={styles.hexLabel}>HEX Color Code</Text>
                  <View
                    style={[
                      styles.hexInputPill,
                      !isHexInputValid && styles.hexInputPillError,
                    ]}
                  >
                    <TextInput
                      value={hexInput}
                      onChangeText={handleHexTextChange}
                      placeholder="#6DB6FE"
                      placeholderTextColor={colors.placeholder}
                      autoCapitalize="characters"
                      autoCorrect={false}
                      maxLength={7}
                      accessibilityLabel="HEX color code"
                      style={styles.hexInput}
                    />
                  </View>
                  <Text style={styles.hslHint}>
                    H {hsl.h}° · S {hsl.s}% · L {hsl.l}%
                  </Text>
                </View>
              </View>

              {/* Hue / Saturation / Lightness Sliders */}
              <View style={styles.slidersGroup}>
                <ColorSlider
                  label="Hue"
                  valueText={`${hsl.h}°`}
                  value={hsl.h}
                  min={0}
                  max={359}
                  stops={HUE_STOPS}
                  thumbColor={hslToHex(hsl.h, 95, 52)}
                  onChange={(nextHue) =>
                    handleUpdateHsl({ ...hsl, h: nextHue })
                  }
                />

                <ColorSlider
                  label="Saturation"
                  valueText={`${hsl.s}%`}
                  value={hsl.s}
                  min={0}
                  max={100}
                  stops={saturationStops}
                  thumbColor={customHex}
                  onChange={(nextSat) =>
                    handleUpdateHsl({ ...hsl, s: nextSat })
                  }
                />

                <ColorSlider
                  label="Lightness"
                  valueText={`${hsl.l}%`}
                  value={hsl.l}
                  min={12}
                  max={88}
                  stops={lightnessStops}
                  thumbColor={customHex}
                  onChange={(nextLight) =>
                    handleUpdateHsl({ ...hsl, l: nextLight })
                  }
                />
              </View>

              <Pressable
                onPress={handleApplyCustom}
                disabled={!isHexInputValid}
                accessibilityRole="button"
                accessibilityLabel={`Apply color ${customHex}`}
                style={({ pressed }) => [
                  styles.applyButton,
                  !isHexInputValid && styles.applyButtonDisabled,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.applyButtonText}>
                  Use Color {customHex}
                </Text>
              </Pressable>
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(14, 62, 62, 0.35)',
  },
  sheet: {
    flex: 1,
    backgroundColor: colors.white,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 14,
  },
  title: {
    color: colors.brandDarkest,
    fontSize: 18,
    fontWeight: '700',
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  closeButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.surfaceTint,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceTint,
    borderRadius: 16,
    padding: 4,
    gap: 4,
    marginBottom: 16,
  },
  tabButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 36,
    borderRadius: 12,
    gap: 6,
  },
  tabButtonActive: {
    backgroundColor: colors.white,
  },
  tabText: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '600',
  },
  tabTextActive: {
    color: colors.brandDarkest,
  },
  scroll: {
    flex: 1,
  },
  paletteGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 16,
    paddingTop: 4,
    paddingBottom: 16,
  },
  swatchCell: {
    width: '25%',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 4,
  },
  swatchCircle: {
    width: 54,
    height: 54,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  swatchCircleSelected: {
    borderWidth: 3,
    borderColor: colors.brandDarkest,
  },
  swatchLabel: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '500',
    textAlign: 'center',
  },
  swatchLabelSelected: {
    color: colors.brandDarkest,
    fontWeight: '700',
  },
  customContent: {
    gap: 22,
    paddingTop: 4,
    paddingBottom: 20,
  },
  previewCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceLight,
    borderRadius: 22,
    padding: 16,
    gap: 16,
  },
  previewTile: {
    width: 74,
    height: 74,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  hexSection: {
    flex: 1,
    gap: 6,
  },
  hexLabel: {
    color: colors.brandDarkest,
    fontSize: 13,
    fontWeight: '600',
  },
  hexInputPill: {
    backgroundColor: colors.white,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colors.surfaceTint,
    height: 40,
    paddingHorizontal: 14,
    justifyContent: 'center',
  },
  hexInputPillError: {
    borderColor: colors.error,
  },
  hexInput: {
    color: colors.brandDarkest,
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.8,
    paddingVertical: 0,
  },
  hslHint: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '500',
  },
  slidersGroup: {
    gap: 16,
  },
  sliderBlock: {
    gap: 8,
  },
  sliderLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 2,
  },
  sliderLabel: {
    color: colors.brandDarkest,
    fontSize: 13,
    fontWeight: '600',
  },
  sliderValue: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  sliderTouchArea: {
    height: 32,
    justifyContent: 'center',
    position: 'relative',
  },
  sliderTrack: {
    height: 16,
    borderRadius: 8,
    overflow: 'hidden',
    flexDirection: 'row',
  },
  sliderStop: {
    flex: 1,
    height: '100%',
  },
  sliderThumb: {
    position: 'absolute',
    width: 26,
    height: 26,
    borderRadius: 13,
    marginLeft: -13,
    borderWidth: 3,
    borderColor: colors.white,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.22,
    shadowRadius: 3,
    elevation: 4,
  },
  applyButton: {
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.brandPrimary,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 4,
  },
  applyButtonDisabled: {
    opacity: 0.45,
  },
  applyButtonText: {
    color: colors.brandDarkest,
    fontSize: 15,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.72,
  },
});
