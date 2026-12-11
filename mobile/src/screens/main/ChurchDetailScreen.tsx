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
import { Card, Input, Button, EmptyState, FAB, SelectPicker } from "../../components/common";
import { evangelismApi, offeringApi, offeringTypeApi, churchApi } from "../../api/services";
import { useAuthStore } from "../../store/authStore";
import { colors } from "../../theme/colors";
import { typography } from "../../theme/typography";
import { formatMoney, monthName, monthOptions, roleAtLeast, apiErrorMessage, groupThousands, cleanAmount } from "../../utils/helpers";
import { useI18n, getMessages } from "../../i18n";
import { useLocation } from "../../hooks/useLocation";
import type { EvangelismRecord, Offering, OfferingType, Church } from "../../types";
import type { MitaaStackParamList } from "../../navigation/MitaaStack";

type Props = NativeStackScreenProps<MitaaStackParamList, "ChurchDetail">;
type TabType = "info" | "evangelism" | "offerings";

const CURRENT_YEAR = new Date().getFullYear().toString();
const CURRENT_MONTH = (new Date().getMonth() + 1).toString();

const YEAR_OPTIONS = Array.from({ length: 10 }, (_, i) => {
  const y = (new Date().getFullYear() - i).toString();
  return { label: y, value: y };
});

export default function ChurchDetailScreen({ route, navigation }: Props) {
  const { t } = useI18n();
  const monthChoices = monthOptions();
  const { church: initialChurch, mtaa } = route.params;
  const [church, setChurch] = useState<Church>(initialChurch);
  const [tab, setTab] = useState<TabType>("info");
  const [evangelism, setEvangelism] = useState<EvangelismRecord[]>([]);
  const [offerings, setOfferings] = useState<Offering[]>([]);
  const [offeringTypes, setOfferingTypes] = useState<OfferingType[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingMember, setEditingMember] = useState(false);
  const [memberCount, setMemberCount] = useState(church.member_count?.toString() || "0");
  const { user } = useAuthStore();
  const canWrite = roleAtLeast(user, "church_leader");
  const canEditChurch = roleAtLeast(user, "mtaa_leader");
  const { capture } = useLocation();

  const [evForm, setEvForm] = useState({
    month: CURRENT_MONTH, year: CURRENT_YEAR,
    baptized: "", converted: "", visited: "", supported: "", comments: "",
  });
  const [offForm, setOffForm] = useState({
    offering_type: "", amount: "", month: CURRENT_MONTH, year: CURRENT_YEAR, notes: "",
  });
  const [editingEv, setEditingEv] = useState<EvangelismRecord | null>(null);
  const [editingOff, setEditingOff] = useState<Offering | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [evRes, offRes, otRes] = await Promise.all([
        evangelismApi.get(church.id),
        offeringApi.get(church.id),
        offeringTypeApi.get(),
      ]);
      setEvangelism(evRes.data);
      setOfferings(offRes.data);
      setOfferingTypes(otRes.data);
    } catch {
      const messages = getMessages();
      Alert.alert(messages.common.error, messages.common.loadDataFailed);
    } finally {
      setLoading(false);
    }
  }, [church.id]);

  useEffect(() => {
    navigation.setOptions({ title: church.name });
    loadData();
  }, [church.id, church.name, loadData, navigation]);

  const saveMemberCount = async () => {
    try {
      const res = await churchApi.update(church.id, { member_count: parseInt(memberCount || "0", 10) });
      setChurch(res.data);
      setEditingMember(false);
      Alert.alert(t.common.saved, t.churchDetail.memberCountSaved);
    } catch (err) {
      Alert.alert(t.common.error, apiErrorMessage(err, t.common.saveFailed));
    }
  };

  const openAddEv = () => {
    setEditingEv(null);
    setEvForm({ month: CURRENT_MONTH, year: CURRENT_YEAR, baptized: "", converted: "", visited: "", supported: "", comments: "" });
    setModalVisible(true);
  };

  const openEditEv = (ev: EvangelismRecord) => {
    setEditingEv(ev);
    setEvForm({
      month: ev.month.toString(), year: ev.year.toString(),
      baptized: ev.baptized.toString(), converted: ev.converted.toString(),
      visited: ev.visited.toString(), supported: ev.supported.toString(),
      comments: ev.comments || "",
    });
    setModalVisible(true);
  };

  const openAddOff = () => {
    setEditingOff(null);
    setOffForm({ offering_type: offeringTypes[0]?.id.toString() || "", amount: "", month: CURRENT_MONTH, year: CURRENT_YEAR, notes: "" });
    setModalVisible(true);
  };

  const openEditOff = (off: Offering) => {
    setEditingOff(off);
    setOffForm({
      offering_type: off.offering_type.toString(), amount: off.amount,
      month: off.month.toString(), year: off.year.toString(), notes: off.notes || "",
    });
    setModalVisible(true);
  };

  // Location ni hiari: ikikataliwa taarifa inahifadhiwa bila coordinates
  const locationFields = async () => {
    const loc = await capture();
    return loc ? { latitude: loc.latitude, longitude: loc.longitude } : {};
  };

  const saveEvangelism = async () => {
    if (!evForm.month || !evForm.year) {
      Alert.alert(t.common.please, t.churchDetail.monthYearRequired);
      return;
    }
    const payload = {
      church: church.id,
      month: parseInt(evForm.month, 10),
      year: parseInt(evForm.year, 10),
      baptized: parseInt(evForm.baptized || "0", 10),
      converted: parseInt(evForm.converted || "0", 10),
      visited: parseInt(evForm.visited || "0", 10),
      supported: parseInt(evForm.supported || "0", 10),
      comments: evForm.comments,
      ...(await locationFields()),
    };
    try {
      if (editingEv) {
        await evangelismApi.update(editingEv.id, payload);
      } else {
        await evangelismApi.create(payload);
      }
      setModalVisible(false);
      loadData();
      Alert.alert(t.common.successCheck, t.churchDetail.evSaved);
    } catch (err: any) {
      Alert.alert(t.common.error, apiErrorMessage(err, t.churchDetail.evSaveFailed));
    }
  };

  const saveOffering = async () => {
    if (!offForm.offering_type || !offForm.amount) {
      Alert.alert(t.common.please, t.churchDetail.offTypeAndAmountRequired);
      return;
    }
    const payload = {
      church: church.id,
      offering_type: parseInt(offForm.offering_type, 10),
      amount: offForm.amount,
      month: parseInt(offForm.month, 10),
      year: parseInt(offForm.year, 10),
      notes: offForm.notes,
      ...(await locationFields()),
    };
    try {
      if (editingOff) {
        await offeringApi.update(editingOff.id, payload);
      } else {
        await offeringApi.create(payload);
      }
      setModalVisible(false);
      loadData();
      Alert.alert(t.common.successCheck, t.churchDetail.offSaved);
    } catch (err: any) {
      Alert.alert(t.common.error, apiErrorMessage(err, t.churchDetail.offSaveFailed));
    }
  };

  const removeRecord = async (del: () => Promise<unknown>) => {
    try {
      await del();
      loadData();
    } catch (err) {
      Alert.alert(t.common.error, apiErrorMessage(err, t.common.deleteFailed));
    }
  };

  const deleteEv = (id: number) => {
    Alert.alert(t.common.delete, t.common.areYouSure, [
      { text: t.common.cancel, style: "cancel" },
      { text: t.common.delete, style: "destructive", onPress: () => removeRecord(() => evangelismApi.delete(id)) },
    ]);
  };

  const deleteOff = (id: number) => {
    Alert.alert(t.common.delete, t.common.areYouSure, [
      { text: t.common.cancel, style: "cancel" },
      { text: t.common.delete, style: "destructive", onPress: () => removeRecord(() => offeringApi.delete(id)) },
    ]);
  };

  const getTypeName = (id: number) => offeringTypes.find((type) => type.id === id)?.name || `#${id}`;

  const renderInfo = () => (
    <ScrollView contentContainerStyle={styles.infoScroll}>
      <Card style={styles.infoCard}>
        <View style={styles.infoHeaderRow}>
          <Icon name="church" size={40} color={colors.accent} />
          <View style={{ marginLeft: 12, flex: 1 }}>
            <Text style={styles.churchName}>{church.name}</Text>
            <Text style={styles.infoMeta}>{t.fields.mtaa}: {mtaa.name}</Text>
            <Text style={styles.infoMeta}>{t.fields.jimbo}: {mtaa.jimbo_name || `#${mtaa.jimbo}`}</Text>
          </View>
        </View>
      </Card>

      <Card style={styles.infoCard}>
        <Text style={styles.sectionTitle}>
          <Icon name="account-group" size={16} color={colors.primary} /> {t.churchDetail.churchInfo}
        </Text>
        {church.pastor_name ? (
          <Text style={styles.infoRow}><Text style={styles.infoLabel}>{t.fields.pastor}: </Text>{church.pastor_name}</Text>
        ) : null}
        {church.phone ? (
          <Text style={styles.infoRow}><Text style={styles.infoLabel}>{t.fields.phone}: </Text>{church.phone}</Text>
        ) : null}
        {church.address ? (
          <Text style={styles.infoRow}><Text style={styles.infoLabel}>{t.fields.address}: </Text>{church.address}</Text>
        ) : null}

        <View style={styles.memberRow}>
          <View>
            <Text style={styles.memberCount}>{church.member_count || 0}</Text>
            <Text style={styles.memberLabel}>{t.fields.members}</Text>
          </View>
          {canEditChurch && !editingMember && (
            <TouchableOpacity
              style={styles.editMemberBtn}
              onPress={() => { setMemberCount(church.member_count?.toString() || "0"); setEditingMember(true); }}
            >
              <Icon name="pencil" size={16} color={colors.surface} />
              <Text style={styles.editMemberText}>{t.churchDetail.updateButton}</Text>
            </TouchableOpacity>
          )}
        </View>

        {editingMember && (
          <View style={styles.memberEdit}>
            <Input
              label={t.churchDetail.newMemberCount}
              value={memberCount}
              onChangeText={setMemberCount}
              keyboardType="numeric"
            />
            <View style={styles.memberEditBtns}>
              <Button title={t.common.cancel} onPress={() => setEditingMember(false)} variant="outline" style={styles.halfBtn} />
              <Button title={t.common.save} onPress={saveMemberCount} variant="primary" style={styles.halfBtn} />
            </View>
          </View>
        )}
      </Card>
    </ScrollView>
  );

  const renderEvItem = ({ item }: { item: EvangelismRecord }) => (
    <Card style={styles.itemCard}>
      <View style={styles.itemRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.itemTitle}>
            {monthName(item.month) || t.common.monthFallback(item.month)} {item.year}
          </Text>
          <Text style={styles.itemMeta}>{t.fields.baptized}: <Text style={styles.highlight}>{item.baptized}</Text></Text>
          <Text style={styles.itemMeta}>{t.fields.converted}: <Text style={styles.highlight}>{item.converted}</Text></Text>
          <Text style={styles.itemMeta}>{t.fields.visited}: {item.visited}</Text>
          <Text style={styles.itemMeta}>{t.fields.supported}: {item.supported}</Text>
          {item.comments ? <Text style={styles.itemMeta}>{t.fields.comments}: {item.comments}</Text> : null}
        </View>
        {canWrite && (
          <View style={styles.itemActions}>
            <TouchableOpacity onPress={() => openEditEv(item)} style={styles.actionBtn}>
              <Icon name="pencil" size={18} color={colors.primary} />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => deleteEv(item.id)} style={styles.actionBtn}>
              <Icon name="delete" size={18} color={colors.error} />
            </TouchableOpacity>
          </View>
        )}
      </View>
    </Card>
  );

  const renderOffItem = ({ item }: { item: Offering }) => (
    <Card style={styles.itemCard}>
      <View style={styles.itemRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.itemTitle}>{getTypeName(item.offering_type)}</Text>
          <Text style={styles.itemMeta}>
            {monthName(item.month) || t.common.monthFallback(item.month)} {item.year}
          </Text>
          <Text style={styles.itemMeta}>{t.fields.amount}: <Text style={styles.highlight}>{formatMoney(parseFloat(item.amount))}</Text></Text>
          {item.church_share ? <Text style={styles.itemMeta}>{t.churchDetail.churchShare}: {formatMoney(parseFloat(item.church_share))}</Text> : null}
          {item.notes ? <Text style={styles.itemMeta}>{t.fields.comments}: {item.notes}</Text> : null}
        </View>
        {canWrite && (
          <View style={styles.itemActions}>
            <TouchableOpacity onPress={() => openEditOff(item)} style={styles.actionBtn}>
              <Icon name="pencil" size={18} color={colors.primary} />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => deleteOff(item.id)} style={styles.actionBtn}>
              <Icon name="delete" size={18} color={colors.error} />
            </TouchableOpacity>
          </View>
        )}
      </View>
    </Card>
  );

  const isEvModal = tab === "evangelism";

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.tabBar}>
        {(["info", "evangelism", "offerings"] as TabType[]).map((tabKey) => (
          <TouchableOpacity
            key={tabKey}
            style={[styles.tab, tab === tabKey && styles.tabActive]}
            onPress={() => setTab(tabKey)}
          >
            <Icon
              name={tabKey === "info" ? "information" : tabKey === "evangelism" ? "account-heart" : "cash"}
              size={16}
              color={tab === tabKey ? colors.surface : colors.textMuted}
            />
            <Text style={[styles.tabText, tab === tabKey && styles.tabTextActive]}>
              {tabKey === "info" ? t.churchDetail.tabInfo : tabKey === "evangelism" ? t.churchDetail.tabEvangelism : t.churchDetail.tabOfferings}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {tab === "info" ? (
        renderInfo()
      ) : tab === "evangelism" ? (
        <View style={styles.flex}>
          <FlatList
            data={evangelism}
            keyExtractor={(item) => `ev-${item.id}`}
            renderItem={renderEvItem}
            refreshing={loading}
            onRefresh={loadData}
            ListEmptyComponent={<EmptyState message={t.churchDetail.evEmpty} />}
            contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
          />
          {canWrite && <FAB onPress={openAddEv} />}
        </View>
      ) : (
        <View style={styles.flex}>
          <FlatList
            data={offerings}
            keyExtractor={(item) => `off-${item.id}`}
            renderItem={renderOffItem}
            refreshing={loading}
            onRefresh={loadData}
            ListEmptyComponent={<EmptyState message={t.churchDetail.offEmpty} />}
            contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
          />
          {canWrite && <FAB onPress={openAddOff} />}
        </View>
      )}

      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <ScrollView contentContainerStyle={styles.modalScroll} keyboardShouldPersistTaps="handled">
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>
                {isEvModal
                  ? (editingEv ? t.churchDetail.editEv : t.churchDetail.addEv)
                  : (editingOff ? t.churchDetail.editOff : t.churchDetail.addOff)}
              </Text>
              <Text style={styles.modalSub}>{church.name}</Text>

              {isEvModal ? (
                <>
                  <SelectPicker label={t.churchDetail.monthRequiredLabel} options={monthChoices} value={evForm.month} onChange={(v) => setEvForm({ ...evForm, month: v })} />
                  <SelectPicker label={t.churchDetail.yearRequiredLabel} options={YEAR_OPTIONS} value={evForm.year} onChange={(v) => setEvForm({ ...evForm, year: v })} />
                  <Input label={t.fields.baptized} value={evForm.baptized} onChangeText={(text) => setEvForm({ ...evForm, baptized: text })} keyboardType="numeric" placeholder="0" />
                  <Input label={t.fields.reached} value={evForm.converted} onChangeText={(text) => setEvForm({ ...evForm, converted: text })} keyboardType="numeric" placeholder="0" />
                  <Input label={t.fields.visited} value={evForm.visited} onChangeText={(text) => setEvForm({ ...evForm, visited: text })} keyboardType="numeric" placeholder="0" />
                  <Input label={t.fields.supported} value={evForm.supported} onChangeText={(text) => setEvForm({ ...evForm, supported: text })} keyboardType="numeric" placeholder="0" />
                  <Input label={t.fields.comments} value={evForm.comments} onChangeText={(text) => setEvForm({ ...evForm, comments: text })} placeholder={t.churchDetail.detailsPlaceholder} />
                </>
              ) : (
                <>
                  <SelectPicker
                    label={t.churchDetail.offTypeLabel}
                    options={offeringTypes.map((ot) => ({ label: ot.name, value: ot.id.toString() }))}
                    value={offForm.offering_type}
                    onChange={(v) => setOffForm({ ...offForm, offering_type: v })}
                    emptyText={t.churchDetail.offTypesEmpty}
                  />
                  <Input label={t.churchDetail.amountTshRequired} value={groupThousands(offForm.amount)} onChangeText={(text) => setOffForm({ ...offForm, amount: cleanAmount(text) })} keyboardType="decimal-pad" placeholder="0" />
                  <SelectPicker label={t.fields.month} options={monthChoices} value={offForm.month} onChange={(v) => setOffForm({ ...offForm, month: v })} />
                  <SelectPicker label={t.fields.year} options={YEAR_OPTIONS} value={offForm.year} onChange={(v) => setOffForm({ ...offForm, year: v })} />
                  <Input label={t.fields.comments} value={offForm.notes} onChangeText={(text) => setOffForm({ ...offForm, notes: text })} placeholder={t.churchDetail.detailsPlaceholder} />
                </>
              )}

              <View style={styles.modalActions}>
                <Button title={t.common.cancel} onPress={() => setModalVisible(false)} variant="outline" style={styles.modalBtn} />
                <Button
                  title={t.common.save}
                  onPress={isEvModal ? saveEvangelism : saveOffering}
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
  tabBar: {
    flexDirection: "row",
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingBottom: 8,
    paddingTop: 4,
  },
  tab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingVertical: 8,
    borderRadius: 8,
  },
  tabActive: { backgroundColor: colors.accent + "30" },
  tabText: { fontSize: typography.sizes.xs, color: colors.textMuted, fontWeight: typography.weights.medium },
  tabTextActive: { color: colors.surface, fontWeight: typography.weights.bold },
  infoScroll: { padding: 16, paddingBottom: 40 },
  infoCard: { marginBottom: 16 },
  infoHeaderRow: { flexDirection: "row", alignItems: "center" },
  churchName: { fontSize: typography.sizes.lg, fontWeight: typography.weights.bold, color: colors.primary },
  infoMeta: { fontSize: typography.sizes.sm, color: colors.textMuted, marginTop: 2 },
  sectionTitle: { fontSize: typography.sizes.md, fontWeight: typography.weights.semibold, color: colors.primary, marginBottom: 12 },
  infoRow: { fontSize: typography.sizes.sm, color: colors.text, marginBottom: 6 },
  infoLabel: { fontWeight: typography.weights.semibold, color: colors.primary },
  memberRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 16, paddingTop: 16, borderTopWidth: 1, borderTopColor: colors.border },
  memberCount: { fontSize: 36, fontWeight: typography.weights.bold, color: colors.accent },
  memberLabel: { fontSize: typography.sizes.sm, color: colors.textMuted },
  editMemberBtn: { flexDirection: "row", alignItems: "center", backgroundColor: colors.primary, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, gap: 6 },
  editMemberText: { color: colors.surface, fontSize: typography.sizes.sm, fontWeight: typography.weights.medium },
  memberEdit: { marginTop: 12 },
  memberEditBtns: { flexDirection: "row", gap: 8, marginTop: 4 },
  halfBtn: { flex: 1 },
  itemCard: { marginBottom: 10 },
  itemRow: { flexDirection: "row", alignItems: "flex-start" },
  itemTitle: { fontSize: typography.sizes.md, fontWeight: typography.weights.semibold, color: colors.primary, marginBottom: 4 },
  itemMeta: { fontSize: typography.sizes.sm, color: colors.textMuted, marginTop: 2 },
  highlight: { color: colors.accent, fontWeight: typography.weights.bold },
  itemActions: { flexDirection: "column" },
  actionBtn: { padding: 6 },
  modalOverlay: { flex: 1, backgroundColor: colors.overlay },
  modalScroll: { flexGrow: 1, justifyContent: "center", padding: 20 },
  modalContent: { backgroundColor: colors.surface, borderRadius: 16, padding: 20 },
  modalTitle: { fontSize: typography.sizes.lg, fontWeight: typography.weights.bold, color: colors.primary, marginBottom: 4 },
  modalSub: { fontSize: typography.sizes.sm, color: colors.textMuted, marginBottom: 16 },
  modalActions: { flexDirection: "row", justifyContent: "space-between", marginTop: 16 },
  modalBtn: { flex: 1, marginHorizontal: 4 },
});
