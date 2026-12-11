import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import MitaaScreen from "../screens/main/MitaaScreen";
import MtaaChurchesScreen from "../screens/main/MtaaChurchesScreen";
import ChurchDetailScreen from "../screens/main/ChurchDetailScreen";
import { colors } from "../theme/colors";
import type { Mtaa, Church } from "../types";
import { useI18n } from "../i18n";

export type MitaaStackParamList = {
  MitaaList: undefined;
  MtaaChurches: { mtaa: Mtaa };
  ChurchDetail: { church: Church; mtaa: Mtaa };
};

const Stack = createNativeStackNavigator<MitaaStackParamList>();

export default function MitaaStack() {
  const { t } = useI18n();
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.primary },
        headerTintColor: colors.surface,
        headerTitleStyle: { fontWeight: "700" },
      }}
    >
      <Stack.Screen
        name="MitaaList"
        component={MitaaScreen}
        options={{ title: t.nav.mitaa }}
      />
      <Stack.Screen
        name="MtaaChurches"
        component={MtaaChurchesScreen}
        options={{ title: t.nav.churches }}
      />
      <Stack.Screen
        name="ChurchDetail"
        component={ChurchDetailScreen}
        options={{ title: t.nav.church }}
      />
    </Stack.Navigator>
  );
}
