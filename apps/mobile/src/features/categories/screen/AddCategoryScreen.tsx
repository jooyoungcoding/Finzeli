import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ArrowLeft, Bell, ChevronDown } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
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
import { toCategoryItem } from '../../../store/category.store';
import { colors } from '../../../theme/colors';
import { CategoryIcon } from '../CategoryIcon';
import { ColorPickerModal } from '../components/ColorPickerModal';
import { IconPickerModal } from '../components/IconPickerModal';
import { useCategories } from '../hooks/useCategories';
import { useCreateCategory } from '../hooks/useCreateCategory';
import {
  getCategoryColorLabel,
  getCategoryIconLabel,
  validateCreateCategoryInput,
} from '../utils/category.utils';

type ActivePicker = 'icon' | 'color' | null;

export function AddCategoryScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data: fetchedCategories } = useCategories();
  const categories = useMemo(
    () => (fetchedCategories ?? []).map(toCategoryItem),
    [fetchedCategories],
  );
  const createCategoryMutation = useCreateCategory();

  const [name, setName] = useState('');
  const [selectedIcon, setSelectedIcon] = useState<string | null>(null);
  const [selectedColor, setSelectedColor] = useState<string | null>(null);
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

  const handleSelectIcon = (iconKey: string) => {
    setSelectedIcon(iconKey);
    clearError();
    setActivePicker(null);
  };

  const handleSelectColor = (colorHex: string) => {
    setSelectedColor(colorHex.trim().toUpperCase());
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

      <IconPickerModal
        visible={activePicker === 'icon'}
        selectedIcon={selectedIcon}
        previewColor={previewBadgeColor}
        onSelect={handleSelectIcon}
        onClose={() => setActivePicker(null)}
      />

      <ColorPickerModal
        visible={activePicker === 'color'}
        selectedColor={selectedColor}
        selectedIcon={selectedIcon}
        onSelect={handleSelectColor}
        onClose={() => setActivePicker(null)}
      />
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
});
