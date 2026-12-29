import { Search, X } from 'lucide-react-native';
import {
  type ComponentRef,
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Keyboard,
  Modal,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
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
import {
  ALL_LUCIDE_ICONS,
  type LucideIconEntry,
  searchLucideIcons,
} from '../utils/lucide-icons';

const INITIAL_VISIBLE_COUNT = 60;
const LOAD_MORE_STEP = 60;
const LOAD_MORE_THRESHOLD_PX = 280;

interface IconPickerModalProps {
  readonly visible: boolean;
  readonly selectedIcon: string | null;
  readonly previewColor: string;
  readonly onSelect: (iconKey: string) => void;
  readonly onClose: () => void;
}

interface IconCellProps {
  readonly item: LucideIconEntry;
  readonly isSelected: boolean;
  readonly previewColor: string;
  readonly onSelect: (iconKey: string) => void;
}

const IconCell = memo(function IconCell({
  item,
  isSelected,
  previewColor,
  onSelect,
}: IconCellProps) {
  const IconComponent = item.Component;
  return (
    <Pressable
      onPress={() => onSelect(item.key)}
      accessibilityRole="radio"
      accessibilityState={{ checked: isSelected }}
      accessibilityLabel={item.label}
      style={({ pressed }) => [styles.cell, pressed && styles.pressed]}
    >
      <View
        style={[
          styles.badge,
          isSelected && { backgroundColor: previewColor },
        ]}
      >
        <IconComponent
          size={24}
          color={isSelected ? colors.white : colors.brandDarkest}
          strokeWidth={1.9}
        />
      </View>
      <Text
        style={[styles.label, isSelected && styles.labelSelected]}
        numberOfLines={1}
      >
        {item.label}
      </Text>
    </Pressable>
  );
});

export function IconPickerModal({
  visible,
  selectedIcon,
  previewColor,
  onSelect,
  onClose,
}: IconPickerModalProps) {
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const [query, setQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_COUNT);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    if (!visible) {
      setQuery('');
      setVisibleCount(INITIAL_VISIBLE_COUNT);
      setKeyboardHeight(0);
    }
  }, [visible]);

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

  const filteredIcons = useMemo(() => searchLucideIcons(query), [query]);

  useEffect(() => {
    setVisibleCount(INITIAL_VISIBLE_COUNT);
    if (visible) {
      scrollRef.current?.scrollTo({ y: 0, animated: false });
    }
  }, [query, visible]);

  const visibleIcons = useMemo(
    () => filteredIcons.slice(0, visibleCount),
    [filteredIcons, visibleCount],
  );

  const hasMore = visibleIcons.length < filteredIcons.length;

  const handleLoadMore = useCallback(() => {
    setVisibleCount((prev) =>
      Math.min(prev + LOAD_MORE_STEP, filteredIcons.length),
    );
  }, [filteredIcons.length]);

  const handleScroll = useCallback(
    (evt: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (!hasMore) return;
      const { contentOffset, layoutMeasurement, contentSize } =
        evt.nativeEvent;
      const distanceFromBottom =
        contentSize.height - (contentOffset.y + layoutMeasurement.height);
      if (distanceFromBottom <= LOAD_MORE_THRESHOLD_PX) {
        handleLoadMore();
      }
    },
    [hasMore, handleLoadMore],
  );

  const handleClose = useCallback(() => {
    Keyboard.dismiss();
    onClose();
  }, [onClose]);

  const handleSelectIcon = useCallback(
    (iconKey: string) => {
      Keyboard.dismiss();
      onSelect(iconKey);
    },
    [onSelect],
  );

  const totalCount = ALL_LUCIDE_ICONS.length;
  const countLabel = query.trim()
    ? `${filteredIcons.length.toLocaleString()} / ${totalCount.toLocaleString()} icons`
    : `${totalCount.toLocaleString()} icons`;

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <View
        style={[
          styles.overlay,
          { paddingTop: Math.max(insets.top + 48, 64) },
        ]}
      >
        <Pressable
          style={styles.backdrop}
          onPress={handleClose}
          accessibilityLabel="Close icon picker"
        />

        <View
          style={[
            styles.sheet,
            { paddingBottom: Math.max(insets.bottom + 10, 16) },
          ]}
        >
          <View style={styles.header}>
            <View>
              <Text style={styles.title} accessibilityRole="header">
                Select Icon
              </Text>
              <Text style={styles.subtitle}>{countLabel}</Text>
            </View>
            <Pressable
              onPress={handleClose}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Close icon picker"
              style={({ pressed }) => [
                styles.closeButton,
                pressed && styles.pressed,
              ]}
            >
              <X size={18} color={colors.brandDarkest} strokeWidth={2.2} />
            </Pressable>
          </View>

          {/* Search Input */}
          <View style={styles.searchPill}>
            <Search size={17} color={colors.textMuted} strokeWidth={2} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search icons (e.g. food, car, coffee, nhà)..."
              placeholderTextColor={colors.placeholder}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
              accessibilityLabel="Search icons"
              style={styles.searchInput}
            />
            {query.length > 0 ? (
              <Pressable
                onPress={() => setQuery('')}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Clear icon search"
                style={({ pressed }) => [
                  styles.clearSearchButton,
                  pressed && styles.pressed,
                ]}
              >
                <X size={14} color={colors.brandDarkest} strokeWidth={2.3} />
              </Pressable>
            ) : null}
          </View>

          <ScrollView
            ref={scrollRef}
            style={styles.scroll}
            contentContainerStyle={[
              styles.gridContainer,
              { paddingBottom: keyboardHeight + 24 },
            ]}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            showsVerticalScrollIndicator={false}
            onScroll={handleScroll}
            scrollEventThrottle={120}
          >
            {visibleIcons.length === 0 ? (
              <View style={styles.emptyWrap}>
                <Text style={styles.emptyText}>
                  No icons found for &ldquo;{query.trim()}&rdquo;
                </Text>
              </View>
            ) : (
              <>
                <View style={styles.grid}>
                  {visibleIcons.map((item) => (
                    <IconCell
                      key={item.key}
                      item={item}
                      isSelected={item.key === selectedIcon}
                      previewColor={previewColor}
                      onSelect={handleSelectIcon}
                    />
                  ))}
                </View>

                {hasMore ? (
                  <Pressable
                    onPress={handleLoadMore}
                    accessibilityRole="button"
                    accessibilityLabel="Load more icons"
                    style={({ pressed }) => [
                      styles.loadMoreButton,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={styles.loadMoreText}>
                      Load more ({visibleIcons.length.toLocaleString()} /{' '}
                      {filteredIcons.length.toLocaleString()})
                    </Text>
                  </Pressable>
                ) : null}
              </>
            )}
          </ScrollView>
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
    paddingHorizontal: 18,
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
  searchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceTint,
    borderRadius: 18,
    height: 42,
    paddingHorizontal: 14,
    gap: 8,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    color: colors.brandDarkest,
    fontSize: 14,
    fontWeight: '500',
    paddingVertical: 0,
  },
  clearSearchButton: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.surfaceLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scroll: {
    flex: 1,
  },
  gridContainer: {
    paddingTop: 4,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 14,
  },
  cell: {
    width: '25%',
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingHorizontal: 4,
    gap: 6,
  },
  badge: {
    width: 58,
    height: 58,
    borderRadius: 18,
    backgroundColor: colors.surfaceTint,
    justifyContent: 'center',
    alignItems: 'center',
  },
  label: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '500',
    textAlign: 'center',
  },
  labelSelected: {
    color: colors.brandDarkest,
    fontWeight: '700',
  },
  loadMoreButton: {
    alignSelf: 'center',
    marginTop: 18,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 18,
    backgroundColor: colors.surfaceTint,
  },
  loadMoreText: {
    color: colors.brandDarkest,
    fontSize: 13,
    fontWeight: '600',
  },
  emptyWrap: {
    paddingVertical: 48,
    alignItems: 'center',
  },
  emptyText: {
    color: colors.textMuted,
    fontSize: 14,
  },
  pressed: {
    opacity: 0.72,
  },
});
