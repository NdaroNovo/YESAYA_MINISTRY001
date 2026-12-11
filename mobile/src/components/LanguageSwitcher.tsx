import React from "react";
import { View, Text, TouchableOpacity, StyleSheet, type ViewStyle } from "react-native";
import { useI18n, type Language } from "../i18n";
import { colors } from "../theme/colors";
import { typography } from "../theme/typography";

const LANGUAGES: Language[] = ["sw", "en"];

/** Kitufe cha SW | EN cha kubadilisha lugha ya app. */
export default function LanguageSwitcher({ style }: { style?: ViewStyle }) {
  const { t, language, setLanguage } = useI18n();

  return (
    <View style={[styles.container, style]} accessibilityLabel={t.language.label}>
      {LANGUAGES.map((lang) => {
        const active = language === lang;
        return (
          <TouchableOpacity
            key={lang}
            style={[styles.option, active && styles.optionActive]}
            onPress={() => setLanguage(lang)}
            activeOpacity={0.8}
            accessibilityState={{ selected: active }}
          >
            <Text style={[styles.optionText, active && styles.optionTextActive]}>
              {t.language[lang]}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignSelf: "center",
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 3,
  },
  option: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
  },
  optionActive: {
    backgroundColor: colors.primary,
  },
  optionText: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
    color: colors.textMuted,
  },
  optionTextActive: {
    color: colors.surface,
  },
});
