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
import { evangelismApi, offeringApi, churchApi, offeringTypeApi } from "../../api/services";
import { useAuthStore } from "../../store/authStore";
import { useLocation } from "../../hooks/useLocation";
import { colors } from "../../theme/colors";
import { typography } from "../../theme/typography";
import { monthName, formatMoney, roleAtLeast, apiErrorMessage, defaultChurchId, groupThousands, cleanAmount } from "../../utils/helpers";
import { useI18n } from "../../i18n";
import type { EvangelismRecord, Offering, Church, OfferingType } from "../../types";

type TabType = "evangelism" | "offerings";

export default function RecordsScreen() {
  const { t } = useI18n();
  const [tab, setTab] = useState<TabType>("evangelism");
  const [evangelism, setEvangelism] = useState<EvangelismRecord[]>([]);
  const [offerings, setOfferings] = useState<Offering[]>([]);
  const [churches, setChurches] = useState<Church[]>([]);
  const [offeringTypes, setOfferingTypes] = useState<OfferingType[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [evForm, setEvForm] = useState({ church: "", month: "", year: "", baptized: "", converted: "", visited: "", supported: "", comments: "" });
  const [offForm, setOffForm] = useState({ church: "", offering_type: "", amount: "", month: "", year: "", notes: "" });
  const { user } = useAuthStore();
  const { capture } = useLocation();
  const canWrite = roleAtLeast(user, "church_leader");

  const load = async () => {
    setLoading(true);
    try {
      const [evRes, offRes, cRes, otRes] = await Promise.all([
        evangelismApi.get(),
        offeringApi.get(),
        churchApi.get(),
        offeringTypeApi.get(),
      ]);
      setEvangelism(evRes.data);
      setOfferings(offRes.data);
      setChurches(cRes.data);
      setOfferingTypes(otRes.data);
    } catch (err) {
      Alert.alert(t.common.error, apiErrorMessage(err, t.common.loadDataFailed));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openAdd = () => {
    const churchId = defaultChurchId(user, churches); // kanisa moja tu? lichague moja kwa moja
    const now = new Date();
    setEvForm({ church: churchId, month: (now.getMonth() + 1).toString(), year: now.getFullYear().toString(), baptized: "", converted: "", visited: "", supported: "", comments: "" });
    setOffForm({ church: churchId, offering_type: offeringTypes[0]?.id.toString() || "", amount: "", month: (now.getMonth() + 1).toString(), year: now.getFullYear().toString(), notes: "" });
    setModalVisible(true);
  };

  const validPeriod = (month: string, year: string) => {
    const m = parseInt(month, 10);
    const y = parseInt(year, 10);
    if (!(m >= 1 && m <= 12) || !(y >= 2000 && y <= 2100)) {
      Alert.alert(t.common.please, t.records.invalidPeriod);
      return false;
    }
    return true;
  };

  const saveEvangelism = async () => {
    if (!evForm.church) {
      Alert.alert(t.common.please, t.records.chooseChurch);
      return;
    }
    if (!validPeriod(evForm.month, evForm.year)) return;
    const loc = await capture();
    const payload = {
      church: parseInt(evForm.church, 10),
      month: parseInt(evForm.month, 10),
      year: parseInt(evForm.year, 10),
      baptized: parseInt(evForm.baptized || "0", 10),
      converted: parseInt(evForm.converted || "0", 10),
      visited: parseInt(evForm.visited || "0", 10),
      supported: parseInt(evForm.supported || "0", 10),
      comments: evForm.comments,
      ...(loc ? { latitude: loc.latitude, longitude: loc.longitude } : {}),
    };
    try {
      await evangelismApi.create(payload);
      setModalVisible(false);
      load();
      Alert.alert(t.common.successCheck, t.records.evSaved);
    } catch (err) {
      Alert.alert(t.common.error, apiErrorMessage(err, t.records.evSaveFailed));
    }
  };

  const saveOffering = async () => {
    if (!offForm.church || !offForm.offering_type || !(parseFloat(offForm.amount) > 0)) {
      Alert.alert(t.common.please, t.records.offeringRequired);
      return;
    }
    if (!validPeriod(offForm.month, offForm.year)) return;
    const loc = await capture();
    const payload = {
      church: parseInt(offForm.church, 10),
      offering_type: parseInt(offForm.offering_type, 10),
      amount: offForm.amount,
      month: parseInt(offForm.month, 10),
      year: parseInt(offForm.year, 10),
      notes: offForm.notes,
      ...(loc ? { latitude: loc.latitude, longitude: loc.longitude } : {}),
    };
    try {
      await offeringApi.create(payload);
      setModalVisible(false);
      load();
      Alert.alert(t.common.successCheck, t.records.offSaved);
    } catch (err) {
      Alert.alert(t.common.error, apiErrorMessage(err, t.records.offSaveFailed));
    }
  };

  const churchName = (id: number) => churches.find((c) => c.id === id)?.name || t.records.churchFallback(id);

  const renderEv = ({ item }: { item: EvangelismRecord }) => (
    <Card style={styles.itemCard}>
      <Text style={styles.itemTitle}>{item.church_name || churchName(item.church)}</Text>
      <Text style={styles.itemPeriod}>{monthName(item.month)} {item.year}</Text>
      <Text style={styles.itemMeta}>{t.fields.baptized}: {item.baptized} | {t.fields.converted}: {item.converted}</Text>
      <Text style={styles.itemMeta}>{t.fields.visited}: {item.visited} | {t.fields.supported}: {item.supported}</Text>
    </Card>
  );

  const renderOff = ({ item }: { item: Offering }) => (
    <Card style={styles.itemCard}>
      <Text style={styles.itemTitle}>{item.church_name || churchName(item.church)}</Text>
      <Text style={styles.itemPeriod}>{item.offering_type_name} · {monthName(item.month)} {item.year}</Text>
      <Text style={styles.itemMeta}>{t.fields.amount}: TSh {formatMoney(item.amount)}</Text>
      <Text style={styles.itemMeta}>{t.fields.church}: TSh {formatMoney(item.church_share)} | {t.fields.jimbo}: TSh {formatMoney(item.field_share)}</Text>
    </Card>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.screen}>
        <Header title={t.records.title} subtitle={t.records.subtitle} />

        <View style={styles.tabBar}>
          <TouchableOpacity
            style={[styles.tab, tab === "evangelism" && styles.tabActive]}
            onPress={() => setTab("evangelism")}
          >
            <Text style={[styles.tabText, tab === "evangelism" && styles.tabTextActive]}>{t.records.tabEvangelism}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, tab === "offerings" && styles.tabActive]}
            onPress={() => setTab("offerings")}
          >
            <Text style={[styles.tabText, tab === "offerings" && styles.tabTextActive]}>{t.records.tabOfferings}</Text>
          </TouchableOpacity>
        </View>

        {tab === "evangelism" ? (
          <FlatList
            data={evangelism}
            keyExtractor={(item) => `ev-${item.id}`}
            renderItem={renderEv}
            refreshing={loading}
            onRefresh={load}
            ListEmptyComponent={<EmptyState message={t.records.evEmpty} />}
            contentContainerStyle={{ paddingBottom: 100 }}
          />
        ) : (
          <FlatList
            data={offerings}
            keyExtractor={(item) => `off-${item.id}`}
            renderItem={renderOff}
            refreshing={loading}
            onRefresh={load}
            ListEmptyComponent={<EmptyState message={t.records.offEmpty} />}
            contentContainerStyle={{ paddingBottom: 100 }}
          />
        )}
      {canWrite && <FAB onPress={openAdd} />}
      </View>

      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <ScrollView contentContainerStyle={styles.modalScroll} keyboardShouldPersistTaps="handled">
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>{tab === "evangelism" ? t.records.addEvTitle : t.records.addOffTitle}</Text>

              <SelectPicker
                label={t.records.chooseChurchLabel}
                options={churches.map((c) => ({ label: c.name, value: c.id.toString() }))}
                value={tab === "evangelism" ? evForm.church : offForm.church}
                onChange={(v) =>
                  tab === "evangelism"
                    ? setEvForm({ ...evForm, church: v })
                    : setOffForm({ ...offForm, church: v })
                }
                emptyText={t.records.churchesEmpty}
              />

              {tab === "evangelism" ? (
                <>
                  <Input label={t.records.monthNumberLabel} value={evForm.month} onChangeText={(text) => setEvForm({ ...evForm, month: text })} keyboardType="numeric" />
                  <Input label={t.fields.year} value={evForm.year} onChangeText={(text) => setEvForm({ ...evForm, year: text })} keyboardType="numeric" />
                  <Input label={t.fields.baptized} value={evForm.baptized} onChangeText={(text) => setEvForm({ ...evForm, baptized: text })} keyboardType="numeric" />
                  <Input label={t.fields.converted} value={evForm.converted} onChangeText={(text) => setEvForm({ ...evForm, converted: text })} keyboardType="numeric" />
                  <Input label={t.fields.visited} value={evForm.visited} onChangeText={(text) => setEvForm({ ...evForm, visited: text })} keyboardType="numeric" />
                  <Input label={t.fields.supported} value={evForm.supported} onChangeText={(text) => setEvForm({ ...evForm, supported: text })} keyboardType="numeric" />
                  <Input label={t.fields.comments} value={evForm.comments} onChangeText={(text) => setEvForm({ ...evForm, comments: text })} />
                </>
              ) : (
                <>
                  <SelectPicker
                    label={t.records.chooseOffType}
                    options={offeringTypes.map((ot) => ({ label: ot.name, value: ot.id.toString() }))}
                    value={offForm.offering_type}
                    onChange={(v) => setOffForm({ ...offForm, offering_type: v })}
                    emptyText={t.records.offTypesEmpty}
                  />
                  <Input label={t.fields.amountTsh} value={groupThousands(offForm.amount)} onChangeText={(text) => setOffForm({ ...offForm, amount: cleanAmount(text) })} keyboardType="decimal-pad" placeholder="0" />
                  <Input label={t.records.monthNumberLabel} value={offForm.month} onChangeText={(text) => setOffForm({ ...offForm, month: text })} keyboardType="numeric" />
                  <Input label={t.fields.year} value={offForm.year} onChangeText={(text) => setOffForm({ ...offForm, year: text })} keyboardType="numeric" />
                  <Input label={t.fields.comments} value={offForm.notes} onChangeText={(text) => setOffForm({ ...offForm, notes: text })} />
                </>
              )}

              <View style={styles.modalActions}>
                <Button title={t.common.cancel} onPress={() => setModalVisible(false)} variant="outline" style={styles.modalBtn} />
                <Button title={t.common.save} onPress={tab === "evangelism" ? saveEvangelism : saveOffering} variant="primary" style={styles.modalBtn} />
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
  tabBar: { flexDirection: "row", marginBottom: 16, backgroundColor: colors.surface, borderRadius: 10, padding: 4 },
  tab: { flex: 1, paddingVertical: 10, alignItems: "center", borderRadius: 8 },
  tabActive: { backgroundColor: colors.primary },
  tabText: { color: colors.textMuted, fontWeight: typography.weights.medium },
  tabTextActive: { color: colors.surface },
  itemCard: { marginBottom: 10 },
  itemTitle: { fontSize: typography.sizes.md, fontWeight: typography.weights.semibold, color: colors.primary },
  itemPeriod: { fontSize: typography.sizes.sm, color: colors.accent, fontWeight: typography.weights.semibold, marginTop: 2 },
  itemMeta: { fontSize: typography.sizes.sm, color: colors.textMuted, marginTop: 2 },
  modalOverlay: { flex: 1, backgroundColor: colors.overlay },
  modalScroll: { flexGrow: 1, justifyContent: "center", padding: 20 },
  modalContent: { backgroundColor: colors.surface, borderRadius: 16, padding: 20 },
  modalTitle: { fontSize: typography.sizes.lg, fontWeight: typography.weights.bold, color: colors.primary, marginBottom: 16 },
  modalActions: { flexDirection: "row", justifyContent: "space-between", marginTop: 16 },
  modalBtn: { flex: 1, marginHorizontal: 4 },
});
