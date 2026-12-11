import React, { useEffect, useLayoutEffect, useState } from "react";
import { View, Text, StyleSheet, Modal, Alert, ScrollView, Switch, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import type { BottomTabScreenProps } from "@react-navigation/bottom-tabs";
import Constants from "expo-constants";
import { Card, Input, Button } from "../../components/common";
import UserAvatar from "../../components/UserAvatar";
import ChangePasswordForm from "../../components/ChangePasswordForm";
import LanguageSwitcher from "../../components/LanguageSwitcher";
import { useAuthStore } from "../../store/authStore";
import { profileApi } from "../../api/services";
import { currentServerUrl } from "../../api/client";
import { colors } from "../../theme/colors";
import { typography } from "../../theme/typography";
import { getRoleLabel, apiErrorMessage } from "../../utils/helpers";
import { pickProfilePhoto, PHOTO_PICKER_AVAILABLE } from "../../utils/photoPicker";
import { useI18n } from "../../i18n";
import type { User } from "../../types";

type Props = BottomTabScreenProps<Record<string, object | undefined>, "Profile">;

interface ProfileForm {
  username: string;
  full_name: string;
  email: string;
  phone: string;
  use_location: boolean;
}

const formFromUser = (user: User | null): ProfileForm => ({
  username: user?.username || "",
  full_name: user?.full_name || "",
  email: user?.email || "",
  phone: user?.phone || "",
  use_location: user?.use_location ?? true,
});

export default function ProfileScreen({ navigation }: Props) {
  const { t } = useI18n();
  const { user, clearAuth, setUser } = useAuthStore();
  const [form, setForm] = useState<ProfileForm>(formFromUser(user));
  const [saving, setSaving] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [passwordModal, setPasswordModal] = useState(false);

  useEffect(() => {
    setForm(formFromUser(user));
  }, [user?.id, user?.username, user?.full_name, user?.email, user?.phone, user?.use_location]);

  const handleLogout = async () => {
    await clearAuth();
  };

  // Kitufe cha "Toka" juu kulia kwenye header ya Wasifu
  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity
          onPress={handleLogout}
          style={styles.headerLogout}
          accessibilityRole="button"
          accessibilityLabel={t.profile.logout}
        >
          <Icon name="logout" size={20} color={colors.surface} />
          <Text style={styles.headerLogoutText}>{t.profile.logout}</Text>
        </TouchableOpacity>
      ),
    });
  }, [navigation, t]);

  const saveProfile = async () => {
    if (!form.username.trim()) {
      Alert.alert(t.common.please, t.profile.usernameRequired);
      return;
    }
    setSaving(true);
    try {
      const { data } = await profileApi.update({
        username: form.username.trim(),
        full_name: form.full_name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        use_location: form.use_location,
      });
      setUser(data);
      Alert.alert(t.common.success, t.profile.saved);
    } catch (err) {
      Alert.alert(t.common.error, apiErrorMessage(err, t.profile.saveFailed));
    } finally {
      setSaving(false);
    }
  };

  const changePhoto = async () => {
    if (!PHOTO_PICKER_AVAILABLE) {
      Alert.alert(t.profile.photo, t.profile.photoPickerUnavailable);
      return;
    }
    const image = await pickProfilePhoto();
    if (!image) return;
    setPhotoBusy(true);
    try {
      const { data } = await profileApi.uploadPhoto(image);
      setUser(data);
    } catch (err) {
      Alert.alert(t.common.error, apiErrorMessage(err, t.profile.photoUploadFailed));
    } finally {
      setPhotoBusy(false);
    }
  };

  const removePhoto = () => {
    Alert.alert(t.common.confirm, t.profile.confirmRemovePhoto, [
      { text: t.common.cancel, style: "cancel" },
      {
        text: t.common.delete,
        style: "destructive",
        onPress: async () => {
          setPhotoBusy(true);
          try {
            const { data } = await profileApi.removePhoto();
            setUser(data);
          } catch (err) {
            Alert.alert(t.common.error, apiErrorMessage(err, t.profile.photoRemoveFailed));
          } finally {
            setPhotoBusy(false);
          }
        },
      },
    ]);
  };

  const churches = user?.assigned_churches ?? [];
  const hasArea = !!(user?.assigned_jimbo_name || user?.assigned_mtaa_name || churches.length);

  return (
    <SafeAreaView style={styles.container} edges={["left", "right"]}>
      <ScrollView contentContainerStyle={styles.screen} keyboardShouldPersistTaps="handled">
        <Card style={styles.profileCard}>
          <UserAvatar user={user} size={88} />
          <View style={styles.photoActions}>
            <TouchableOpacity onPress={changePhoto} disabled={photoBusy} style={styles.photoAction}>
              <Icon name="camera" size={16} color={colors.primary} />
              <Text style={styles.photoActionText}>{t.profile.changePhoto}</Text>
            </TouchableOpacity>
            {user?.photo_version && (
              <TouchableOpacity onPress={removePhoto} disabled={photoBusy} style={styles.photoAction}>
                <Icon name="delete-outline" size={16} color={colors.error} />
                <Text style={[styles.photoActionText, { color: colors.error }]}>{t.profile.removePhoto}</Text>
              </TouchableOpacity>
            )}
          </View>
          <Text style={styles.name}>{user?.full_name || user?.username}</Text>
          <Text style={styles.role}>{getRoleLabel(user?.role || "")}</Text>
        </Card>

        <Card>
          <Text style={styles.sectionTitle}>{t.profile.areaTitle}</Text>
          <ReadOnlyRow label={t.profile.role} value={getRoleLabel(user?.role || "")} />
          {!hasArea && <ReadOnlyRow label={t.profile.area} value={t.profile.allAreas} />}
          {!!user?.assigned_jimbo_name && <ReadOnlyRow label={t.fields.jimbo} value={user.assigned_jimbo_name} />}
          {!!user?.assigned_mtaa_name && <ReadOnlyRow label={t.fields.mtaa} value={user.assigned_mtaa_name} />}
          {churches.length > 0 && (
            <ReadOnlyRow
              label={churches.length === 1 ? t.fields.church : t.nav.churches}
              value={churches.map((c) => (c.mtaa_name ? `${c.name} (${c.mtaa_name})` : c.name)).join("\n")}
            />
          )}
          <Text style={styles.readOnlyNote}>{t.profile.areaReadOnly}</Text>
        </Card>

        <Card>
          <Text style={styles.sectionTitle}>{t.profile.editTitle}</Text>
          <Input
            label={t.profile.username}
            value={form.username}
            onChangeText={(text) => setForm({ ...form, username: text })}
            autoCapitalize="none"
            autoCorrect={false}
          />
          <Input
            label={t.profile.fullName}
            value={form.full_name}
            onChangeText={(text) => setForm({ ...form, full_name: text })}
          />
          <Input
            label={t.profile.email}
            value={form.email}
            onChangeText={(text) => setForm({ ...form, email: text })}
            autoCapitalize="none"
            keyboardType="email-address"
          />
          <Input
            label={t.fields.phone}
            value={form.phone}
            onChangeText={(text) => setForm({ ...form, phone: text })}
            placeholder={t.fields.phonePlaceholder}
            keyboardType="phone-pad"
          />
          <View style={styles.switchRow}>
            <View style={styles.switchText}>
              <Text style={styles.switchLabel}>{t.profile.useLocation}</Text>
              <Text style={styles.switchHint}>{t.profile.useLocationHint}</Text>
            </View>
            <Switch
              value={form.use_location}
              onValueChange={(value) => setForm({ ...form, use_location: value })}
              trackColor={{ true: colors.accent, false: colors.border }}
            />
          </View>
          <Button title={t.profile.saveProfile} onPress={saveProfile} loading={saving} variant="primary" />
        </Card>

        <Card>
          <Text style={styles.infoLine}>{t.profile.server}: {currentServerUrl()}</Text>
          <Text style={styles.infoLine}>{t.profile.appVersion}: {Constants.expoConfig?.version ?? "-"}</Text>
        </Card>

        <View style={styles.languageRow}>
          <Text style={styles.languageLabel}>{t.language.label}</Text>
          <LanguageSwitcher />
        </View>

        <Button title={t.profile.changePassword} onPress={() => setPasswordModal(true)} variant="outline" style={styles.btn} />
        <Button title={t.profile.logout} onPress={handleLogout} variant="danger" style={styles.btn} />
      </ScrollView>

      <Modal visible={passwordModal} animationType="slide" transparent onRequestClose={() => setPasswordModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{t.profile.changePassword}</Text>
            <ChangePasswordForm
              onCancel={() => setPasswordModal(false)}
              onSuccess={() => {
                setPasswordModal(false);
                Alert.alert(t.common.success, t.profile.passwordChanged);
              }}
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function ReadOnlyRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.readOnlyRow}>
      <Text style={styles.readOnlyLabel}>{label}</Text>
      <Text style={styles.readOnlyValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  screen: { padding: 16, paddingBottom: 32 },
  headerLogout: { flexDirection: "row", alignItems: "center", gap: 4, marginRight: 12, padding: 4 },
  headerLogoutText: { color: colors.surface, fontSize: typography.sizes.sm, fontWeight: typography.weights.semibold },
  profileCard: { alignItems: "center", marginBottom: 12 },
  photoActions: { flexDirection: "row", gap: 16, marginTop: 10 },
  photoAction: { flexDirection: "row", alignItems: "center", gap: 4, paddingVertical: 4 },
  photoActionText: { fontSize: typography.sizes.xs, color: colors.primary, fontWeight: typography.weights.semibold },
  name: { fontSize: typography.sizes.lg, fontWeight: typography.weights.bold, color: colors.primary, marginTop: 10 },
  role: { fontSize: typography.sizes.sm, color: colors.accent, fontWeight: typography.weights.semibold, marginTop: 4 },
  sectionTitle: { fontSize: typography.sizes.md, fontWeight: typography.weights.bold, color: colors.primary, marginBottom: 12 },
  readOnlyRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: colors.border },
  readOnlyLabel: { fontSize: typography.sizes.sm, color: colors.textMuted, marginRight: 12 },
  readOnlyValue: { flex: 1, fontSize: typography.sizes.sm, color: colors.text, fontWeight: typography.weights.medium, textAlign: "right" },
  readOnlyNote: { fontSize: typography.sizes.xs, color: colors.textMuted, marginTop: 8, fontStyle: "italic" },
  switchRow: { flexDirection: "row", alignItems: "center", marginBottom: 16 },
  switchText: { flex: 1, marginRight: 12 },
  switchLabel: { fontSize: typography.sizes.sm, fontWeight: typography.weights.medium, color: colors.text },
  switchHint: { fontSize: typography.sizes.xs, color: colors.textMuted, marginTop: 2 },
  btn: { marginBottom: 12 },
  languageRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginVertical: 8 },
  languageLabel: { fontSize: typography.sizes.sm, fontWeight: typography.weights.semibold, color: colors.text },
  infoLine: { fontSize: typography.sizes.xs, color: colors.textMuted, marginVertical: 2 },
  modalOverlay: { flex: 1, backgroundColor: colors.overlay, justifyContent: "center", padding: 20 },
  modalContent: { backgroundColor: colors.surface, borderRadius: 16, padding: 20 },
  modalTitle: { fontSize: typography.sizes.lg, fontWeight: typography.weights.bold, color: colors.primary, marginBottom: 16 },
});
