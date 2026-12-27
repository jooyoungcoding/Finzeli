import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ArrowLeft, Bell, Check, ChevronDown, X } from 'lucide-react-native';
import { useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getErrorMessage } from '../../../api/client';
import { useCategoryStore } from '../../../store/category.store';
import { colors } from '../../../theme/colors';
import { CategoryIcon } from '../CategoryIcon';
import { useCreateCategory } from '../hooks/useCreateCategory';
import {
  CATEGORY_COLOR_METADATA,
  CATEGORY_ICON_METADATA,
  type CategoryColorHex,
  type CategoryIconKey,
} from '../type/category.type';
import {
  getCategoryColorLabel,
  getCategoryIconLabel,
  validateCreateCategoryInput,
} from '../utils/category.utils';

type ActivePicker = 'icon' | 'color' | null;

export function AddCategoryScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const categories = useCategoryStore((state) => state.categories);
  const createCategoryMutation = useCreateCategory();

  const [name, setName] = useState('');
  const [selectedIcon, setSelectedIcon] = useState<CategoryIconKey | null>(null);
  const [selectedColor, setSelectedColor] = useState<CategoryColorHex | null>(null);
  const [activePicker, setActivePicker] = useState<ActivePicker>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const activeError =
    errorMessage ??
    (createCategoryMutation.error
      ? getErrorMessage(createCategoryMutation.error)
      : null);

  const clearError = () => {
    if (errorMessage) setErrorMessage(null);
    if (createCategoryMutation.isError) createCategoryMutation.reset();
  };

  const handleBack = () => {
    Keyboard.dismiss();
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/categories');
    }
  };

  const handleOpenPicker = (picker: Exclude<ActivePicker, null>) => {
    Keyboard.dismiss();
    setActivePicker(picker);
  };

  const handleSelectIcon = (iconKey: CategoryIconKey) => {
    setSelectedIcon(iconKey);
    clearError();
    setActivePicker(null);
  };

  const handleSelectColor = (colorHex: CategoryColorHex) => {
    setSelectedColor(colorHex);
    clearError();
    setActivePicker(null);
  };

  const handleAdd = () => {
    Keyboard.dismiss();
    if (createCategoryMutation.isPending) return;

    const validationError = validateCreateCategoryInput(
      {
        name,
        icon: selectedIcon,
        color: selectedColor,
      },
      categories,
    );

    if (validationError || !selectedIcon || !selectedColor) {
      setErrorMessage(validationError ?? 'Please complete all fields.');
      return;
    }

    clearError();
    createCategoryMutation.mutate(
      {
        name: name.trim(),
        icon: selectedIcon,
        color: selectedColor,
      },
      {
        onSuccess: () => {
          if (router.canGoBack()) {
            router.back();
          } else {
            router.replace('/categories');
          }
        },
      },
    );
  };

  const previewBadgeColor = selectedColor ?? colors.iconBlueLight;

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {/* Top Mint Header */}
        <View style={[styles.header, { paddingTop: insets.top + 14 }]}>
          <Pressable
            onPress={handleBack}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Back to Categories"
            style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
          >
            <ArrowLeft size={22} color={colors.white} strokeWidth={2.2} />
          </Pressable>

          <Text style={styles.headerTitle} accessibilityRole="header">
            Add Category
          </Text>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Notifications"
            style={({ pressed }) => [styles.bellButton, pressed && styles.pressed]}
          >
            <Bell size={18} color={colors.brandDarkest} strokeWidth={1.9} />
          </Pressable>
        </View>

        {/* Main Light Rounded Form Sheet */}
        <View style={styles.sheet}>
          <ScrollView
            style={styles.flex}
            contentContainerStyle={[
              styles.scrollContent,
              { paddingBottom: Math.max(insets.bottom + 28, 36) },
            ]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.form}>
              {/* Category Name Field */}
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Category Name</Text>
                <View style={styles.inputPill}>
                  <TextInput
                    value={name}
                    onChangeText={(value) => {
                      setName(value);
                      clearError();
                    }}
                    placeholder="Enter category name"
                    placeholderTextColor={colors.placeholder}
                    autoCorrect={false}
                    maxLength={40}
                    returnKeyType="done"
                    accessibilityLabel="Category Name"
                    style={styles.textInput}
                  />
                </View>
              </View>

              {/* Icon Picker Field */}
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Icon</Text>
                <Pressable
                  onPress={() => handleOpenPicker('icon')}
                  accessibilityRole="button"
                  accessibilityLabel={
                    selectedIcon
                      ? `Icon: ${getCategoryIconLabel(selectedIcon)}`
                      : 'Icon: Select the icon'
                  }
                  accessibilityHint="Opens icon picker"
                  style={({ pressed }) => [
                    styles.selectPill,
                    pressed && styles.pressed,
                  ]}
                >
                  {selectedIcon ? (
                    <View style={styles.selectedValueRow}>
                      <View
                        style={[
                          styles.inlineIconBadge,
                          { backgroundColor: previewBadgeColor },
                        ]}
                      >
                        <CategoryIcon
                          icon={selectedIcon}
                          size={16}
                          color={colors.white}
                          strokeWidth={2}
                        />
                      </View>
                      <Text style={styles.valueText} numberOfLines={1}>
                        {getCategoryIconLabel(selectedIcon)}
                      </Text>
                    </View>
                  ) : (
                    <Text style={styles.placeholderText} numberOfLines={1}>
                      Select the icon
                    </Text>
                  )}

                  <ChevronDown
                    size={19}
                    color={colors.brandPrimary}
                    strokeWidth={2.3}
                  />
                </Pressable>
              </View>

              {/* Color Picker Field */}
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Color</Text>
                <Pressable
                  onPress={() => handleOpenPicker('color')}
                  accessibilityRole="button"
                  accessibilityLabel={
                    selectedColor
                      ? `Color: ${getCategoryColorLabel(selectedColor)}`
                      : 'Color: Select the color'
                  }
                  accessibilityHint="Opens color picker"
                  style={({ pressed }) => [
                    styles.selectPill,
                    pressed && styles.pressed,
                  ]}
                >
                  {selectedColor ? (
                    <View style={styles.selectedValueRow}>
                      <View
                        style={[
                          styles.inlineColorSwatch,
                          { backgroundColor: selectedColor },
                        ]}
                      />
                      <Text style={styles.valueText} numberOfLines={1}>
                        {getCategoryColorLabel(selectedColor)}
                      </Text>
                    </View>
                  ) : (
                    <Text style={styles.placeholderText} numberOfLines={1}>
                      Select the color
                    </Text>
                  )}

                  <ChevronDown
                    size={19}
                    color={colors.brandPrimary}
                    strokeWidth={2.3}
                  />
                </Pressable>
              </View>

              {activeError ? (
                <Text style={styles.errorText} accessibilityLiveRegion="polite">
                  {activeError}
                </Text>
              ) : null}
            </View>

            {/* Bottom Add Button */}
            <View style={styles.footer}>
              <Pressable
                onPress={handleAdd}
                disabled={createCategoryMutation.isPending}
                accessibilityRole="button"
                accessibilityLabel="Add"
                accessibilityState={{
                  busy: createCategoryMutation.isPending,
                  disabled: createCategoryMutation.isPending,
                }}
                style={({ pressed }) => [
                  styles.addButton,
                  (pressed || createCategoryMutation.isPending) && styles.pressed,
                ]}
              >
                {createCategoryMutation.isPending ? (
                  <ActivityIndicator color={colors.brandDarkest} />
                ) : (
                  <Text style={styles.addButtonText}>Add</Text>
                )}
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>

      {/* Icon Picker Bottom Sheet */}
      <Modal
        visible={activePicker === 'icon'}
        transparent
        animationType="fade"
        onRequestClose={() => setActivePicker(null)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={styles.modalBackdrop}
            onPress={() => setActivePicker(null)}
            accessibilityLabel="Close icon picker"
          />

          <View
            style={[
              styles.modalSheet,
              { paddingBottom: Math.max(insets.bottom + 16, 24) },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle} accessibilityRole="header">
                Select Icon
              </Text>
              <Pressable
                onPress={() => setActivePicker(null)}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Close icon picker"
                style={({ pressed }) => [
                  styles.modalCloseButton,
                  pressed && styles.pressed,
                ]}
              >
                <X size={18} color={colors.brandDarkest} strokeWidth={2.2} />
              </Pressable>
            </View>

            <ScrollView
              style={styles.pickerScroll}
              contentContainerStyle={styles.iconGrid}
              showsVerticalScrollIndicator={false}
            >
              {CATEGORY_ICON_METADATA.map((item) => {
                const isSelected = item.key === selectedIcon;
                return (
                  <Pressable
                    key={item.key}
                    onPress={() => handleSelectIcon(item.key)}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: isSelected }}
                    accessibilityLabel={item.label}
                    style={({ pressed }) => [
                      styles.iconOptionCell,
                      pressed && styles.pressed,
                    ]}
                  >
                    <View
                      style={[
                        styles.iconOptionBadge,
                        isSelected && {
                          backgroundColor: previewBadgeColor,
                        },
                      ]}
                    >
                      <CategoryIcon
                        icon={item.key}
                        size={26}
                        color={isSelected ? colors.white : colors.brandDarkest}
                        strokeWidth={1.9}
                      />
                    </View>
                    <Text
                      style={[
                        styles.iconOptionLabel,
                        isSelected && styles.iconOptionLabelSelected,
                      ]}
                      numberOfLines={1}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Color Picker Bottom Sheet */}
      <Modal
        visible={activePicker === 'color'}
        transparent
        animationType="fade"
        onRequestClose={() => setActivePicker(null)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={styles.modalBackdrop}
            onPress={() => setActivePicker(null)}
            accessibilityLabel="Close color picker"
          />

          <View
            style={[
              styles.modalSheet,
              { paddingBottom: Math.max(insets.bottom + 16, 24) },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle} accessibilityRole="header">
                Select Color
              </Text>
              <Pressable
                onPress={() => setActivePicker(null)}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Close color picker"
                style={({ pressed }) => [
                  styles.modalCloseButton,
                  pressed && styles.pressed,
                ]}
              >
                <X size={18} color={colors.brandDarkest} strokeWidth={2.2} />
              </Pressable>
            </View>

            <ScrollView
              style={styles.pickerScroll}
              contentContainerStyle={styles.colorList}
              showsVerticalScrollIndicator={false}
            >
              {CATEGORY_COLOR_METADATA.map((item) => {
                const isSelected = item.hex === selectedColor;
                return (
                  <Pressable
                    key={item.hex}
                    onPress={() => handleSelectColor(item.hex)}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: isSelected }}
                    accessibilityLabel={`${item.label} (${item.hex})`}
                    style={({ pressed }) => [
                      styles.colorOptionRow,
                      isSelected && styles.colorOptionRowSelected,
                      pressed && styles.pressed,
                    ]}
                  >
                    <View
                      style={[
                        styles.colorOptionSwatch,
                        { backgroundColor: item.hex },
                      ]}
                    >
                      {selectedIcon ? (
                        <CategoryIcon
                          icon={selectedIcon}
                          size={20}
                          color={colors.white}
                          strokeWidth={2}
                        />
                      ) : null}
                    </View>

                    <View style={styles.colorOptionMeta}>
                      <Text style={styles.colorOptionName}>{item.label}</Text>
                      <Text style={styles.colorOptionHex}>{item.hex}</Text>
                    </View>

                    <View
                      style={[
                        styles.radioCircle,
                        isSelected && styles.radioCircleSelected,
                      ]}
                    >
                      {isSelected ? (
                        <Check
                          size={14}
                          color={colors.white}
                          strokeWidth={2.6}
                        />
                      ) : null}
                    </View>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.brandPrimary,
  },
  flex: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingBottom: 28,
  },
  backButton: {
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  headerTitle: {
    color: colors.brandDarkest,
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '700',
    includeFontPadding: false,
  },
  bellButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.surfaceTint,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sheet: {
    flex: 1,
    backgroundColor: colors.surfaceLight,
    borderTopLeftRadius: 56,
    borderTopRightRadius: 56,
    overflow: 'hidden',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 32,
    paddingTop: 40,
    gap: 32,
  },
  form: {
    gap: 24,
  },
  fieldGroup: {
    width: '100%',
    gap: 8,
  },
  fieldLabel: {
    color: colors.brandDarkest,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
    marginLeft: 14,
  },
  inputPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceTint,
    borderRadius: 23,
    height: 46,
    paddingHorizontal: 20,
  },
  textInput: {
    flex: 1,
    color: colors.brandDarkest,
    fontSize: 15,
    fontWeight: '500',
    paddingVertical: 0,
  },
  selectPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surfaceTint,
    borderRadius: 23,
    height: 46,
    paddingHorizontal: 20,
    gap: 12,
  },
  selectedValueRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  inlineIconBadge: {
    width: 28,
    height: 28,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
  },
  inlineColorSwatch: {
    width: 24,
    height: 24,
    borderRadius: 8,
  },
  valueText: {
    flex: 1,
    color: colors.brandDarkest,
    fontSize: 15,
    fontWeight: '500',
  },
  placeholderText: {
    flex: 1,
    color: colors.placeholder,
    fontSize: 15,
  },
  errorText: {
    color: colors.error,
    fontSize: 13,
    marginLeft: 14,
  },
  footer: {
    alignItems: 'center',
    paddingTop: 12,
  },
  addButton: {
    width: 196,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.brandPrimary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addButtonText: {
    color: colors.brandDarkest,
    fontSize: 16,
    fontWeight: '600',
    includeFontPadding: false,
  },
  pressed: {
    opacity: 0.72,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(14, 62, 62, 0.35)',
  },
  modalBackdrop: {
    flex: 1,
  },
  modalSheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 20,
    maxHeight: '75%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 16,
  },
  modalTitle: {
    color: colors.brandDarkest,
    fontSize: 18,
    fontWeight: '700',
  },
  modalCloseButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.surfaceTint,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pickerScroll: {
    flexGrow: 0,
  },
  iconGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 18,
    paddingVertical: 4,
  },
  iconOptionCell: {
    width: '25%',
    alignItems: 'center',
    gap: 6,
  },
  iconOptionBadge: {
    width: 58,
    height: 58,
    borderRadius: 18,
    backgroundColor: colors.surfaceTint,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconOptionLabel: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '500',
    textAlign: 'center',
  },
  iconOptionLabelSelected: {
    color: colors.brandDarkest,
    fontWeight: '700',
  },
  colorList: {
    gap: 10,
    paddingVertical: 4,
  },
  colorOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceTint,
    borderRadius: 20,
    paddingVertical: 11,
    paddingHorizontal: 14,
    gap: 12,
  },
  colorOptionRowSelected: {
    backgroundColor: colors.surfaceLight,
    borderWidth: 1.5,
    borderColor: colors.brandPrimary,
  },
  colorOptionSwatch: {
    width: 42,
    height: 42,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  colorOptionMeta: {
    flex: 1,
    gap: 2,
  },
  colorOptionName: {
    color: colors.brandDarkest,
    fontSize: 15,
    fontWeight: '700',
  },
  colorOptionHex: {
    color: colors.textMuted,
    fontSize: 12,
  },
  radioCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.surfaceLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioCircleSelected: {
    backgroundColor: colors.brandDarkest,
  },
});
