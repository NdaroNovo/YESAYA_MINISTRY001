import React from "react";
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import { Card } from "../../components/common";
import ChangePasswordForm from "../../components/ChangePasswordForm";
import LanguageSwitcher from "../../components/LanguageSwitcher";
import { useAuthStore } from "../../store/authStore";
import { useI18n } from "../../i18n";
import { colors } from "../../theme/colors";
import { typography } from "../../theme/typography";

/**
 * Skrini ya lazima: mtumiaji mwenye `must_change_password` hawezi kufika sehemu nyingine ya app
 * mpaka abadilishe nenosiri. AppNavigator inaionyesha mpaka server iseme sasa iko sawa.
 */
export default function ChangePasswordScreen() {
  const { t } = useI18n();
  const { user, clearAuth } = useAuthStore();

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.flex}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.topRow}>
            <LanguageSwitcher />
            <TouchableOpacity style={styles.logout} onPress={() => clearAuth()} accessibilityRole="button">
              <Icon name="logout" size={18} color={colors.accentLight} />
              <Text style={styles.logoutText}>{t.profile.logout}</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.iconCircle}>
            <Icon name="lock-reset" size={40} color={colors.primary} />
          </View>
          <Text style={styles.title}>{t.password.forcedTitle}</Text>
          <Text style={styles.subtitle}>
            {t.password.forcedMessage(user?.full_name || user?.username || "")}
          </Text>

          <Card style={styles.formCard}>
            {/* AppNavigator inahamia Main yenyewe must_change_password ikiwa false */}
            <ChangePasswordForm onSuccess={() => undefined} />
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.primary },
  flex: { flex: 1 },
  scroll: { flexGrow: 1, justifyContent: "center", padding: 24 },
  topRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 24 },
  logout: { flexDirection: "row", alignItems: "center", gap: 6, padding: 6 },
  logoutText: { color: colors.accentLight, fontSize: typography.sizes.sm, fontWeight: typography.weights.semibold },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    marginBottom: 16,
  },
  title: {
    color: colors.surface,
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.bold,
    textAlign: "center",
  },
  subtitle: {
    color: colors.accentLight,
    fontSize: typography.sizes.sm,
    textAlign: "center",
    marginTop: 8,
    marginBottom: 24,
  },
  formCard: { borderRadius: 16, padding: 24 },
});
