import { Plus } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../../theme/colors';
import { CATEGORY_EMPTY_STATE_MESSAGE } from './type/category.type';

interface CategoryEmptyStateProps {
  readonly message?: string;
  readonly onAddPress: () => void;
}

export function CategoryEmptyState({
  message = CATEGORY_EMPTY_STATE_MESSAGE,
  onAddPress,
}: CategoryEmptyStateProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.message}>{message}</Text>

      <Pressable
        onPress={onAddPress}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel="Add category"
        style={({ pressed }) => [
          styles.addButton,
          pressed && styles.pressed,
        ]}
      >
        <Plus size={38} color={colors.white} strokeWidth={2.2} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 28,
    paddingVertical: 36,
    gap: 20,
  },
  message: {
    maxWidth: 260,
    color: colors.brandDark,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '500',
    textAlign: 'center',
  },
  addButton: {
    width: 84,
    height: 84,
    borderRadius: 26,
    backgroundColor: colors.iconBlueLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pressed: {
    opacity: 0.75,
  },
});
