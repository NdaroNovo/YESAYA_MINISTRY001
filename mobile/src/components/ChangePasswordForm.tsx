import React, { useState } from "react";
import { View, Text, StyleSheet } from "react-native";
import { Input, Button } from "./common";
import { authApi } from "../api/services";
import { useAuthStore } from "../store/authStore";
import { usePasswordPolicy } from "../hooks/usePasswordPolicy";
import { apiErrorMessage } from "../utils/helpers";
import { useI18n } from "../i18n";
import { colors } from "../theme/colors";
import { typography } from "../theme/typography";

interface ChangePasswordFormProps {
  /** Inaitwa baada ya nenosiri kubadilishwa na taarifa za mtumiaji kupakuliwa upya. */
  onSuccess: () => void;
  /** Kama ipo, kitufe cha "Ghairi" kinaonyeshwa (haipo kwenye skrini ya lazima). */
  onCancel?: () => void;
}

/**
 * Fomu ya kubadilisha nenosiri (POST /change-password/).
 * Inatumika kwenye skrini ya lazima (akaunti mpya) na kwenye Wasifu.
 */
export default function ChangePasswordForm({ onSuccess, onCancel }: ChangePasswordFormProps) {
  const { t } = useI18n();
  const policy = usePasswordPolicy();
  const setUser = useAuthStore((state) => state.setUser);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const hint = [
    t.password.minLengthHint(policy.min_length),
    policy.require_complexity ? t.password.complexityHint : null,
  ].filter(Boolean).join(" ");

  const submit = async () => {
    if (!currentPassword || !newPassword) {
      setError(t.password.fillAll);
      return;
    }
    if (newPassword.length < policy.min_length) {
      setError(t.password.tooShort(policy.min_length));
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(t.password.mismatch);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await authApi.changePassword(currentPassword, newPassword);
      // must_change_password sasa ni false; pakua upya taarifa za mtumiaji
      try {
        const { data } = await authApi.me();
        setUser(data);
      } catch {
        const user = useAuthStore.getState().user;
        if (user) setUser({ ...user, must_change_password: false });
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      onSuccess();
    } catch (err) {
      setError(apiErrorMessage(err, t.profile.passwordChangeFailed));
    } finally {
      setSaving(false);
    }
  };

  return (
    <View>
      <Input
        label={t.profile.currentPassword}
        value={currentPassword}
        onChangeText={setCurrentPassword}
        secureTextEntry
        autoCapitalize="none"
      />
      <Input
        label={t.profile.newPassword}
        value={newPassword}
        onChangeText={setNewPassword}
        secureTextEntry
        autoCapitalize="none"
      />
      <Input
        label={t.password.confirmLabel}
        value={confirmPassword}
        onChangeText={setConfirmPassword}
        secureTextEntry
        autoCapitalize="none"
      />
      <Text style={styles.hint}>{hint}</Text>
      {error && <Text style={styles.error}>{error}</Text>}
      <View style={styles.actions}>
        {onCancel && (
          <Button title={t.common.cancel} onPress={onCancel} variant="outline" style={styles.actionBtn} />
        )}
        <Button title={t.common.save} onPress={submit} loading={saving} variant="primary" style={styles.actionBtn} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hint: { fontSize: typography.sizes.xs, color: colors.textMuted, marginTop: -8, marginBottom: 12 },
  error: { color: colors.error, fontSize: typography.sizes.sm, marginBottom: 12 },
  actions: { flexDirection: "row", justifyContent: "space-between", marginTop: 8 },
  actionBtn: { flex: 1, marginHorizontal: 4 },
});
