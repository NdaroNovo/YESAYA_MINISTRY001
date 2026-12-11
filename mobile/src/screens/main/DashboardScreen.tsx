import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, RefreshControl } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import { Card, Header, EmptyState } from "../../components/common";
import { dashboardApi } from "../../api/services";
import { useAuthStore } from "../../store/authStore";
import { colors } from "../../theme/colors";
import { typography } from "../../theme/typography";
import { formatMoney } from "../../utils/helpers";
import type { DashboardStats } from "../../types";
import { useI18n } from "../../i18n";

export default function DashboardScreen() {
  const { t } = useI18n();
  const { user } = useAuthStore();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const { data } = await dashboardApi.stats();
      setStats(data);
    } catch {
      setStats(null);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    load();
  };

  const statItems = stats ? [
    { label: t.dashboard.mitaa, value: stats.total_mitaa, icon: "map-marker-multiple" },
    { label: t.dashboard.churches, value: stats.total_churches, icon: "church" },
    { label: t.dashboard.members, value: stats.total_members, icon: "account-group" },
    { label: t.dashboard.baptized, value: stats.total_baptized, icon: "water" },
    { label: t.dashboard.converted, value: stats.total_converted, icon: "heart" },
    { label: t.dashboard.visited, value: stats.total_visited, icon: "walk" },
    { label: t.dashboard.supported, value: stats.total_supported, icon: "hand-heart" },
    { label: t.dashboard.offeringsTsh, value: formatMoney(stats.total_offerings), icon: "cash" },
    { label: t.dashboard.churchShareTsh, value: formatMoney(stats.church_share), icon: "bank" },
    { label: t.dashboard.fieldShareTsh, value: formatMoney(stats.field_share), icon: "arrow-up-circle" },
  ] : [];

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <Header
          title={t.dashboard.greeting(user?.full_name || user?.username || "")}
          subtitle={t.dashboard.subtitle}
        />

        {loading ? (
          <Text style={styles.loading}>{t.common.loading}</Text>
        ) : stats ? (
          <View style={styles.grid}>
            {statItems.map((item) => (
              <Card key={item.label} style={styles.statCard}>
                <View style={styles.statRow}>
                  <View style={styles.statText}>
                    <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>{item.value}</Text>
                    <Text style={styles.statLabel}>{item.label}</Text>
                  </View>
                  <View style={styles.iconCircle}>
                    <Icon name={item.icon} size={22} color={colors.accent} />
                  </View>
                </View>
              </Card>
            ))}
          </View>
        ) : (
          <EmptyState message={t.dashboard.loadFailed} />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: 16, paddingBottom: 32 },
  loading: { textAlign: "center", color: colors.textMuted, marginTop: 20 },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between" },
  statCard: { width: "48%", marginBottom: 12 },
  statRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  statValue: { fontSize: typography.sizes.lg, fontWeight: typography.weights.bold, color: colors.primary },
  statText: { flex: 1, marginRight: 8 },
  statLabel: { fontSize: typography.sizes.xs, color: colors.textMuted, marginTop: 2 },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.accent + "20",
    alignItems: "center",
    justifyContent: "center",
  },
});
