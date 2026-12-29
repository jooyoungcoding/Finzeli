import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import {
  ArrowLeft,
  Bell,
  Plus,
  SquareArrowDownRight,
  SquareArrowUpRight,
  SquareCheck,
} from "lucide-react-native";
import { useMemo, useState } from "react";
import {
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { getErrorMessage } from "../../../api/client";
import { BottomNavBar } from "../../../components/BottomNavBar";
import { toCategoryItem } from "../../../store/category.store";
import { colors } from "../../../theme/colors";
import {
  DEFAULT_CURRENCY_CODE,
  formatBalanceByCurrencyCode,
  summarizePrimaryBalance,
} from "../../../utils/CurrencyFormat";
import { useBankAccounts } from "../../bank-accounts/hooks/useBankAccounts";
import { formatCurrency, SAMPLE_HOME_SUMMARY } from "../../home/home.mock";
import { CategoryEmptyState } from "../CategoryEmptyState";
import { CategoryIcon } from "../CategoryIcon";
import { CategoryGridSkeleton } from "../components/CategoryGridSkeleton";
import { useCategories } from "../hooks/useCategories";
import type { CategoryItem } from "../type/category.type";
import {
  isCategoriesEmpty,
  resolveCategoryColor,
} from "../utils/category.utils";

interface CategoriesScreenProps {
  readonly categories?: readonly CategoryItem[];
  readonly onPressAddCategory?: () => void;
  readonly onPressCategory?: (category: CategoryItem) => void;
}

export function CategoriesScreen({
  categories,
  onPressAddCategory,
  onPressCategory,
}: CategoriesScreenProps = {}) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [isManualRefreshing, setIsManualRefreshing] = useState(false);
  const {
    data: fetchedCategories,
    isLoading: isCategoriesLoading,
    error: categoriesError,
    refetch: refetchCategories,
  } = useCategories();
  const {
    data: bankAccounts,
    isLoading: isBalanceLoading,
    refetch: refetchBankAccounts,
  } = useBankAccounts();

  const handleRefresh = async () => {
    setIsManualRefreshing(true);
    try {
      await Promise.all([refetchBankAccounts(), refetchCategories()]);
    } finally {
      setIsManualRefreshing(false);
    }
  };

  const resolvedCategories = useMemo<readonly CategoryItem[]>(() => {
    if (categories) {
      return categories;
    }
    return (fetchedCategories ?? []).map(toCategoryItem);
  }, [categories, fetchedCategories]);

  const summary = SAMPLE_HOME_SUMMARY;
  const showLoading = !categories && isCategoriesLoading && !fetchedCategories;
  const showError = !categories && Boolean(categoriesError) && !fetchedCategories;
  const isEmpty = !showLoading && !showError && isCategoriesEmpty(resolvedCategories);

  const totalBalanceText = useMemo(() => {
    const primary = summarizePrimaryBalance(bankAccounts);
    if (primary) {
      return formatBalanceByCurrencyCode(primary.amount, primary.currency);
    }
    if (isBalanceLoading) {
      return "—";
    }
    return formatBalanceByCurrencyCode(0, DEFAULT_CURRENCY_CODE);
  }, [bankAccounts, isBalanceLoading]);

  const handleBack = () => {
    router.replace("/home");
  };

  const handleAddCategory = () => {
    if (onPressAddCategory) {
      onPressAddCategory();
      return;
    }
    router.push("/add-category");
  };

  const handleCategoryPress = (item: CategoryItem) => {
    if (onPressCategory) {
      onPressCategory(item);
      return;
    }
    Alert.alert(item.name, `${item.name} category details coming soon.`);
  };

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      {/* Top Mint Header */}
      <View style={[styles.header, { paddingTop: insets.top + 14 }]}>
        <View style={styles.headerTopRow}>
          <Pressable
            onPress={handleBack}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Back to Home"
            style={({ pressed }) => [
              styles.backButton,
              pressed && styles.pressed,
            ]}
          >
            <ArrowLeft size={22} color={colors.white} strokeWidth={2.2} />
          </Pressable>

          <Text style={styles.headerTitle} accessibilityRole="header">
            Categories
          </Text>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Notifications"
            style={({ pressed }) => [
              styles.bellButton,
              pressed && styles.pressed,
            ]}
          >
            <Bell size={18} color={colors.brandDarkest} strokeWidth={1.9} />
          </Pressable>
        </View>

        {/* Balance & Expense Row */}
        <View style={styles.balanceRow}>
          <View style={styles.balanceCol}>
            <View style={styles.metricLabelRow}>
              <SquareArrowUpRight
                size={13}
                color={colors.brandDarkest}
                strokeWidth={1.9}
              />
              <Text style={styles.metricLabel}>Total Balance</Text>
            </View>
            <Text
              style={styles.balanceValue}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.65}
            >
              {totalBalanceText}
            </Text>
          </View>

          <View style={styles.balanceDivider} />

          <View style={styles.balanceCol}>
            <View style={styles.metricLabelRow}>
              <SquareArrowDownRight
                size={13}
                color={colors.brandDarkest}
                strokeWidth={1.9}
              />
              <Text style={styles.metricLabel}>Total Expense</Text>
            </View>
            <Text
              style={styles.expenseValue}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {formatCurrency(summary.totalExpense)}
            </Text>
          </View>
        </View>

        {/* Expense Progress Pill */}
        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              { width: `${summary.expensePercent}%` },
            ]}
          >
            <Text style={styles.progressPercentText}>
              {summary.expensePercent}%
            </Text>
          </View>
          <View style={styles.progressLimitWrap}>
            <Text style={styles.progressLimitText}>
              {formatCurrency(summary.expenseLimit)}
            </Text>
          </View>
        </View>

        <View style={styles.statusRow}>
          <SquareCheck
            size={15}
            color={colors.brandDarkest}
            strokeWidth={1.9}
          />
          <Text style={styles.statusText}>{summary.expenseStatusText}</Text>
        </View>
      </View>

      {/* Main Light Rounded Content Sheet */}
      <View style={styles.sheet}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[
            styles.scrollContent,
            (isEmpty || showError) && styles.scrollContentEmpty,
          ]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isManualRefreshing}
              onRefresh={() => {
                void handleRefresh();
              }}
              tintColor={colors.brandDarkest}
              colors={[colors.brandDarkest]}
            />
          }
        >
          {showLoading ? (
            <CategoryGridSkeleton />
          ) : showError ? (
            <View style={styles.stateContainer}>
              <Text style={styles.errorText}>
                {getErrorMessage(categoriesError)}
              </Text>
              <Pressable
                onPress={() => {
                  void refetchCategories();
                }}
                accessibilityRole="button"
                accessibilityLabel="Retry loading categories"
                style={({ pressed }) => [
                  styles.retryButton,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.retryButtonText}>Try Again</Text>
              </Pressable>
            </View>
          ) : isEmpty ? (
            <CategoryEmptyState onAddPress={handleAddCategory} />
          ) : (
            <View style={styles.grid}>
              {resolvedCategories.map((item) => (
                <Pressable
                  key={item.id}
                  onPress={() => handleCategoryPress(item)}
                  accessibilityRole="button"
                  accessibilityLabel={item.name}
                  style={({ pressed }) => [
                    styles.gridItem,
                    pressed && styles.pressed,
                  ]}
                >
                  <View
                    style={[
                      styles.categoryTile,
                      { backgroundColor: resolveCategoryColor(item.color) },
                    ]}
                  >
                    <CategoryIcon icon={item.icon} size={34} />
                  </View>
                  <Text style={styles.categoryLabel} numberOfLines={1}>
                    {item.name}
                  </Text>
                </Pressable>
              ))}

              <Pressable
                onPress={handleAddCategory}
                accessibilityRole="button"
                accessibilityLabel="Add category"
                style={({ pressed }) => [
                  styles.gridItem,
                  pressed && styles.pressed,
                ]}
              >
                <View style={styles.categoryTile}>
                  <Plus size={36} color={colors.white} strokeWidth={2} />
                </View>
                <Text style={styles.categoryLabel} numberOfLines={1}>
                  More
                </Text>
              </Pressable>
            </View>
          )}
        </ScrollView>

        <BottomNavBar activeTab="categories" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.brandPrimary,
  },
  header: {
    paddingHorizontal: 24,
    paddingBottom: 22,
  },
  headerTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  backButton: {
    width: 36,
    height: 36,
    justifyContent: "center",
    alignItems: "flex-start",
  },
  headerTitle: {
    color: colors.brandDarkest,
    fontSize: 20,
    lineHeight: 26,
    fontWeight: "700",
    includeFontPadding: false,
  },
  bellButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.surfaceTint,
    justifyContent: "center",
    alignItems: "center",
  },
  pressed: {
    opacity: 0.7,
  },
  balanceRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 22,
  },
  balanceCol: {
    flex: 1,
    gap: 4,
  },
  metricLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  metricLabel: {
    color: colors.brandDarkest,
    fontSize: 12,
    fontWeight: "500",
  },
  balanceValue: {
    color: colors.white,
    fontSize: 24,
    lineHeight: 30,
    fontWeight: "700",
    includeFontPadding: false,
  },
  expenseValue: {
    color: colors.accentBlue,
    fontSize: 24,
    lineHeight: 30,
    fontWeight: "700",
    includeFontPadding: false,
  },
  balanceDivider: {
    width: 1,
    height: 44,
    backgroundColor: colors.surfaceTint,
    marginHorizontal: 14,
  },
  progressTrack: {
    flexDirection: "row",
    alignItems: "center",
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.surfaceLight,
    marginTop: 18,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    minWidth: 58,
    backgroundColor: colors.brandDarkest,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 12,
  },
  progressPercentText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: "600",
  },
  progressLimitWrap: {
    flex: 1,
    alignItems: "flex-end",
    paddingRight: 16,
  },
  progressLimitText: {
    color: colors.brandDarkest,
    fontSize: 13,
    fontWeight: "500",
    fontStyle: "italic",
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 12,
    paddingHorizontal: 4,
  },
  statusText: {
    color: colors.brandDarkest,
    fontSize: 14,
    fontWeight: "400",
  },
  sheet: {
    flex: 1,
    backgroundColor: colors.surfaceLight,
    borderTopLeftRadius: 56,
    borderTopRightRadius: 56,
    overflow: "hidden",
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 32,
    paddingBottom: 24,
  },
  scrollContentEmpty: {
    flexGrow: 1,
  },
  stateContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    gap: 14,
  },
  errorText: {
    color: colors.brandDarkest,
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
  },
  retryButton: {
    paddingHorizontal: 22,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: colors.brandPrimary,
  },
  retryButtonText: {
    color: colors.brandDarkest,
    fontSize: 14,
    fontWeight: "600",
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    rowGap: 26,
  },
  gridItem: {
    width: "33.333%",
    alignItems: "center",
    gap: 8,
  },
  categoryTile: {
    width: 88,
    height: 88,
    borderRadius: 26,
    backgroundColor: colors.iconBlueLight,
    justifyContent: "center",
    alignItems: "center",
  },
  categoryLabel: {
    color: colors.brandDarkest,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "500",
    textAlign: "center",
  },
});
