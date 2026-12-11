import React, { useEffect } from "react";
import { Alert, Linking } from "react-native";
import Constants from "expo-constants";
import { api } from "../api/client";
import { getMessages } from "../i18n";

const CURRENT_VERSION = Constants.expoConfig?.version ?? "1.0.0";
/** Inatumika tu kama server haijaweka APK_DOWNLOAD_URL. */
const FALLBACK_DOWNLOAD_URL = "https://expo.dev/accounts/ndar0n0v0/projects/yesaya_ministry/builds";

export default function UpdateChecker() {
  useEffect(() => {
    const checkForUpdate = async () => {
      try {
        const { data } = await api.get<{ latest_app_version?: string; apk_download_url?: string }>(
          "/health/"
        );
        const downloadUrl = data?.apk_download_url || FALLBACK_DOWNLOAD_URL;
        const latest = data?.latest_app_version;
        if (!latest) return;
        if (latest !== CURRENT_VERSION) {
          const t = getMessages().update;
          Alert.alert(
            t.title,
            t.message(latest, CURRENT_VERSION),
            [
              { text: t.later, style: "cancel" },
              {
                text: t.downloadNow,
                onPress: () => Linking.openURL(downloadUrl),
              },
            ]
          );
        }
      } catch {
      }
    };
    const timer = setTimeout(checkForUpdate, 3000);
    return () => clearTimeout(timer);
  }, []);

  return null;
}
