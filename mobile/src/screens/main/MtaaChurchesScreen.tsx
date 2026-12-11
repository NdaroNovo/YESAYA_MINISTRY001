import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Modal,
  TouchableOpacity,
  Alert,
  ScrollView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { Card, Input, Button, EmptyState, FAB } from "../../components/common";
import { churchApi } from "../../api/services";
import { useAuthStore } from "../../store/authStore";
import { colors } from "../../theme/colors";
import { typography } from "../../theme/typography";
import type { Church, Mtaa } from "../../types";
import { roleAtLeast, apiErrorMessage } from "../../utils/helpers";
import type { MitaaStackParamList } from "../../navigation/MitaaStack";
import { useI18n, getMessages } from "../../i18n";

type Props = NativeStackScreenProps<MitaaStackParamList, "MtaaChurches">;

export default function MtaaChurchesScreen({ route, navigation }: Props) {
  const { t } = useI18n();
  const { mtaa } = route.params;
  const [churches, setChurches] = useState<Church[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [editing, setEditing] = useState<Church | null>(null);
  const [form, setForm] = useState({
    name: "",
    pastor_name: "",
    phone: "",
    address: "",
    member_count: "",
  });
  const { user } = useAuthStore();
  const canWrite = roleAtLeast(user, "mtaa_leader");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await churchApi.get(mtaa.id);
      setChurches(res.data);
    } catch {
      const messages = getMessages();
      Alert.alert(messages.common.error, messages.churchForm.loadFailed);
    } finally {
      setLoading(false);
    }
  }, [mtaa.id]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    navigation.setOptions({ title: t.mtaaChurches.headerTitle(mtaa.name) });
  }, [mtaa.name, navigation, t]);

  const openAdd = () => {
    setEditing(null);
    setForm({ name: "", pastor_name: "", phone: "", address: "", member_count: "" });
    setModalVisible(true);
  };

  const openEdit = (church: Church) => {
    setEditing(church);
    setForm({
      name: church.name,
      pastor_name: church.pastor_name || "",
      phone: church.phone || "",
      address: church.address || "",
      member_count: church.member_count?.toString() || "",
    });
    setModalVisible(true);
  };

  const save = async () => {
    if (!form.name) {
      Alert.alert(t.common.please, t.mtaaChurches.nameRequired);
      return;
    }
    const payload: Partial<Church> = {
      name: form.name,
      pastor_name: form.pastor_name,
      phone: form.phone,
      address: form.address,
      member_count: parseInt(form.member_count || "0", 10),
      mtaa: mtaa.id,
    };
    try {
      if (editing) {
        await churchApi.update(editing.id, payload);
      } else {
        await churchApi.create(payload);
      }
      setModalVisible(false);
      load();
    } catch (err) {
      Alert.alert(t.common.error, apiErrorMessage(err, t.churchForm.saveFailed));
    }
  };

  const remove = (id: number) => {
    Alert.alert(t.common.confirm, t.mtaaChurches.confirmDelete, [
      { text: t.common.cancel, style: "cancel" },
      {
        text: t.common.delete,
        style: "destructive",
        onPress: async () => {
          try {
            await churchApi.delete(id);
            load();
          } catch (err) {
            Alert.alert(t.common.error, apiErrorMessage(err, t.churchForm.deleteFailed));
          }
        },
      },
    ]);
  };

  const renderItem = ({ item }: { item: Church }) => (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={() => navigation.navigate("ChurchDetail", { church: item, mtaa })}
    >
      <Card style={styles.itemCard}>
        <View style={styles.itemRow}>
          <View style={styles.iconWrap}>
            <Icon name="church" size={28} color={colors.accent} />
          </View>
          <View style={styles.itemInfo}>
            <Text style={styles.itemName}>{item.name}</Text>
            {item.pastor_name ? (
              <Text style={styles.itemMeta}>
                <Icon name="account" size={13} color={colors.textMuted} /> {item.pastor_name}
              </Text>
            ) : null}
            {item.member_count ? (
              <Text style={styles.itemMeta}>
                <Icon name="account-group" size={13} color={colors.textMuted} /> {t.mtaaChurches.memberCount(item.member_count)}
              </Text>
            ) : null}
          </View>
          <View style={styles.rowEnd}>
            {canWrite && (
              <TouchableOpacity onPress={() => openEdit(item)} style={styles.actionBtn}>
                <Icon name="pencil" size={18} color={colors.primary} />
              </TouchableOpacity>
            )}
            {canWrite && (
              <TouchableOpacity onPress={() => remove(item.id)} style={styles.actionBtn}>
                <Icon name="delete" size={18} color={colors.error} />
              </TouchableOpacity>
            )}
            <Icon name="chevron-right" size={22} color={colors.textMuted} />
          </View>
        </View>
      </Card>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.flex}>
        <FlatList
          data={churches}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderItem}
          refreshing={loading}
          onRefresh={load}
          ListHeaderComponent={
            <Text style={styles.subtitle}>
              {t.fields.jimbo}: {mtaa.jimbo_name || `#${mtaa.jimbo}`}  •  {t.fields.mtaa}: {mtaa.name}
            </Text>
          }
          ListEmptyComponent={
            <EmptyState message={t.mtaaChurches.empty} />
          }
          contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
        />
        {canWrite && <FAB onPress={openAdd} />}
      </View>

      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <ScrollView contentContainerStyle={styles.modalScroll} keyboardShouldPersistTaps="handled">
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>
                {editing ? t.churchForm.editTitle : t.churchForm.addTitle}
              </Text>
              <Text style={styles.modalSub}>{t.fields.mtaa}: {mtaa.name}</Text>
              <Input
                label={t.churchForm.nameLabel}
                value={form.name}
                onChangeText={(text) => setForm({ ...form, name: text })}
                placeholder={t.churchForm.namePlaceholder}
              />
              <Input
                label={t.fields.pastor}
                value={form.pastor_name}
                onChangeText={(text) => setForm({ ...form, pastor_name: text })}
                placeholder={t.churchForm.pastorPlaceholder}
              />
              <Input
                label={t.fields.phone}
                value={form.phone}
                onChangeText={(text) => setForm({ ...form, phone: text })}
                keyboardType="phone-pad"
                placeholder={t.mtaaChurches.phonePlaceholder}
              />
              <Input
                label={t.fields.address}
                value={form.address}
                onChangeText={(text) => setForm({ ...form, address: text })}
                placeholder={t.mtaaChurches.addressPlaceholder}
              />
              <Input
                label={t.fields.memberCount}
                value={form.member_count}
                onChangeText={(text) => setForm({ ...form, member_count: text })}
                keyboardType="numeric"
                placeholder="0"
              />
              <View style={styles.modalActions}>
                <Button
                  title={t.common.cancel}
                  onPress={() => setModalVisible(false)}
                  variant="outline"
                  style={styles.modalBtn}
                />
                <Button
                  title={t.common.save}
                  onPress={save}
                  variant="primary"
                  style={styles.modalBtn}
                />
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  screen: { flex: 1, paddingHorizontal: 16 },
  subtitle: {
    fontSize: typography.sizes.sm,
    color: colors.textMuted,
    marginVertical: 12,
    fontStyle: "italic",
  },
  itemCard: { marginBottom: 10 },
  itemRow: { flexDirection: "row", alignItems: "center" },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.accent + "20",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  itemInfo: { flex: 1 },
  itemName: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.semibold,
    color: colors.primary,
  },
  itemMeta: { fontSize: typography.sizes.sm, color: colors.textMuted, marginTop: 2 },
  rowEnd: { flexDirection: "row", alignItems: "center" },
  actionBtn: { padding: 6 },
  modalOverlay: { flex: 1, backgroundColor: colors.overlay },
  modalScroll: { flexGrow: 1, justifyContent: "center", padding: 20 },
  modalContent: { backgroundColor: colors.surface, borderRadius: 16, padding: 20 },
  modalTitle: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
    color: colors.primary,
    marginBottom: 4,
  },
  modalSub: { fontSize: typography.sizes.sm, color: colors.textMuted, marginBottom: 16 },
  modalActions: { flexDirection: "row", justifyContent: "space-between", marginTop: 16 },
  modalBtn: { flex: 1, marginHorizontal: 4 },
});
