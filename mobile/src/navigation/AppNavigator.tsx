import React, { useEffect } from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import * as SecureStore from "expo-secure-store";
import LoginScreen from "../screens/auth/LoginScreen";
import ChangePasswordScreen from "../screens/auth/ChangePasswordScreen";
import MainTabs from "./MainTabs";
import { useAuthStore, selectMustChangePassword } from "../store/authStore";
import { authApi } from "../api/services";
import { ACCESS_KEY, loadServerUrl, setAuthFailureHandler, setPasswordChangeRequiredHandler } from "../api/client";
import UpdateChecker from "../components/UpdateChecker";
import { useLanguageStore } from "../i18n/languageStore";

const Stack = createNativeStackNavigator();

export default function AppNavigator() {
  const { isAuthenticated, setAuth, clearAuth, setLoading, isLoading, requirePasswordChange } = useAuthStore();
  const mustChangePassword = useAuthStore(selectMustChangePassword);

  useEffect(() => {
    setAuthFailureHandler(() => {
      clearAuth();
    });
    setPasswordChangeRequiredHandler(() => {
      requirePasswordChange();
    });
    const init = async () => {
      await useLanguageStore.persist.rehydrate(); // lugha iliyohifadhiwa kabla ya skrini ya kwanza
      await loadServerUrl();
      const token = await SecureStore.getItemAsync(ACCESS_KEY);
      if (token) {
        try {
          const { data } = await authApi.me();
          await setAuth(data, (await SecureStore.getItemAsync(ACCESS_KEY)) || token);
        } catch (err: any) {
          // Toka tu kama server imekataa token; bila mtandao endelea na user aliyehifadhiwa
          if (err?.response?.status === 401) await clearAuth();
        }
      } else {
        await clearAuth();
      }
      setLoading(false);
    };
    init();
  }, []);

  if (isLoading) {
    return null;
  }

  return (
    <NavigationContainer>
      <UpdateChecker />
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!isAuthenticated ? (
          <Stack.Screen name="Login" component={LoginScreen} />
        ) : mustChangePassword ? (
          // Hawezi kufika sehemu nyingine ya app mpaka abadilishe nenosiri
          <Stack.Screen name="ForceChangePassword" component={ChangePasswordScreen} />
        ) : (
          <Stack.Screen name="Main" component={MainTabs} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
