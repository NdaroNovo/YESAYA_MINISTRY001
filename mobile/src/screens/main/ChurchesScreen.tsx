import React, { useEffect, useState } from "react";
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
import { Card, Input, Button, Header, EmptyState, FAB, SelectPicker } from "../../components/common";
import { churchApi, mtaaApi } from "../../api/services";
import { useAuthStore } from "../../store/authStore";
import { colors } from "../../theme/colors";
import { roleAtLeast } from "../../utils/helpers";
import { typography } from "../../theme/typography";
import type { Church, Mtaa } from "../../types";
import { useI18n } from "../../i18n";

export default function ChurchesScreen() {
  const { t } = useI18n();
  const [churches, setChurches] = useState<Church[]>([]);
  const [mitaa, setMitaa] = useState<Mtaa[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [editing, setEditing] = useState<Church | null>(null);
  const [form, setForm] = useState({ name: "", pastor_name: "", phone: "", address: "", member_count: "", mtaa: "" });
  const { user } = useAuthStore();
  const canWrite = roleAtLeast(user, "mtaa_leader");

  const load = async () => {
    setLoading(true);
    try {
      const [cRes, mRes] = await Promise.all([churchApi.get(), mtaaApi.get()]);
      setChurches(cRes.data);
      setMitaa(mRes.data);
    } catch {
      Alert.alert(t.common.error, t.churchForm.loadFailed);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openAdd = () => {
    setEditing(null);
    setForm({ name: "", pastor_name: "", phone: "", address: "", member_count: "", mtaa: mitaa[0]?.id.toString() || "" });
    setModalVisible(true);
  };

  const openEdit = (church: Church) => {
    setEditing(church);
    setForm({
      name: church.name,
      pastor_name: church.pastor_name,
      phone: church.phone,
      address: church.address,
      member_count: church.member_count.toString(),
      mtaa: church.mtaa.toString(),
    });
    setModalVisible(true);
  };

  const save = async () => {
    if (!form.name || !form.mtaa) {
      Alert.alert(t.common.please, t.churches.nameAndMtaaRequired);
      return;
    }
    const payload = { ...form, member_count: parseInt(form.member_count || "0", 10), mtaa: parseInt(form.mtaa, 10) };
    try {
      if (editing) {
        await churchApi.update(editing.id, payload);
      } else {
        await churchApi.create(payload);
      }
      setModalVisible(false);
      load();
    } catch {
      Alert.alert(t.common.error, t.churchForm.saveFailed);
    }
  };

  const remove = (id: number) => {
    Alert.alert(t.common.confirm, t.churches.confirmDelete, [
      { text: t.common.cancel, style: "cancel" },
      {
        text: t.common.delete,
        style: "destructive",
        onPress: async () => {
          try {
            await churchApi.delete(id);
            load();
          } catch {
            Alert.alert(t.common.error, t.churchForm.deleteFailed);
          }
        },
      },
    ]);
  };

  const renderItem = ({ item }: { item: Church }) => (
    <Card style={styles.itemCard}>
      <View style={styles.itemRow}>
        <View style={styles.itemInfo}>
          <Text style={styles.itemName}>{item.name}</Text>
          <Text style={styles.itemMeta}>{t.fields.pastor}: {item.pastor_name || t.churches.notFilled}</Text>
          <Text style={styles.itemMeta}>{t.fields.members}: {item.member_count}</Text>
        </View>
        {canWrite && (
          <View style={styles.actions}>
            <TouchableOpacity onPress={() => openEdit(item)} style={styles.actionBtn}>
              <Icon name="pencil" size={20} color={colors.primary} />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => remove(item.id)} style={styles.actionBtn}>
              <Icon name="delete" size={20} color={colors.error} />
            </TouchableOpacity>
          </View>
        )}
      </View>
    </Card>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.screen}>
        <Header title={t.churches.title} subtitle={t.churches.subtitle} />
        <FlatList
          data={churches}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderItem}
          refreshing={loading}
          onRefresh={load}
          ListEmptyComponent={<EmptyState message={t.churches.empty} />}
          contentContainerStyle={{ paddingBottom: 100 }}
        />
      {canWrite && <FAB onPress={openAdd} />}
      </View>

      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <ScrollView contentContainerStyle={styles.modalScroll} keyboardShouldPersistTaps="handled">
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>{editing ? t.churchForm.editTitle : t.churchForm.addTitle}</Text>
              <Input label={t.churchForm.nameLabel} value={form.name} onChangeText={(text) => setForm({ ...form, name: text })} placeholder={t.churchForm.namePlaceholder} />
              <Input label={t.fields.pastor} value={form.pastor_name} onChangeText={(text) => setForm({ ...form, pastor_name: text })} placeholder={t.churchForm.pastorPlaceholder} />
              <Input label={t.fields.phone} value={form.phone} onChangeText={(text) => setForm({ ...form, phone: text })} keyboardType="phone-pad" placeholder={t.fields.phonePlaceholder} />
              <Input label={t.churches.addressLabel} value={form.address} onChangeText={(text) => setForm({ ...form, address: text })} placeholder={t.churches.addressPlaceholder} />
              <Input label={t.fields.memberCount} value={form.member_count} onChangeText={(text) => setForm({ ...form, member_count: text })} keyboardType="numeric" placeholder="0" />

              <SelectPicker
                label={t.churches.chooseMtaa}
                options={mitaa.map((m) => ({ label: m.name, value: m.id.toString() }))}
                value={form.mtaa}
                onChange={(v) => setForm({ ...form, mtaa: v })}
                emptyText={t.churches.mitaaEmpty}
              />

              <View style={styles.modalActions}>
                <Button title={t.common.cancel} onPress={() => setModalVisible(false)} variant="outline" style={styles.modalBtn} />
                <Button title={t.common.save} onPress={save} variant="primary" style={styles.modalBtn} />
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
  screen: { flex: 1, padding: 16 },
  itemCard: { marginBottom: 10 },
  itemRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  itemInfo: { flex: 1 },
  itemName: { fontSize: typography.sizes.md, fontWeight: typography.weights.semibold, color: colors.primary },
  itemMeta: { fontSize: typography.sizes.sm, color: colors.textMuted, marginTop: 2 },
  actions: { flexDirection: "row" },
  actionBtn: { padding: 8, marginLeft: 8 },
  modalOverlay: { flex: 1, backgroundColor: colors.overlay },
  modalScroll: { flexGrow: 1, justifyContent: "center", padding: 20 },
  modalContent: { backgroundColor: colors.surface, borderRadius: 16, padding: 20 },
  modalTitle: { fontSize: typography.sizes.lg, fontWeight: typography.weights.bold, color: colors.primary, marginBottom: 16 },
  modalActions: { flexDirection: "row", justifyContent: "space-between", marginTop: 16 },
  modalBtn: { flex: 1, marginHorizontal: 4 },
});
