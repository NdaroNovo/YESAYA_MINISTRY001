import React, { useEffect, useState } from "react";
import { View, Image, StyleSheet, type ViewStyle } from "react-native";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import { getAccessToken } from "../api/client";
import { profileApi } from "../api/services";
import { colors } from "../theme/colors";
import type { User } from "../types";

interface UserAvatarProps {
  user: Pick<User, "id" | "photo_version"> | null | undefined;
  size?: number;
  style?: ViewStyle;
}

/**
 * Picha ya mtumiaji. GET /users/{id}/photo/ inahitaji header ya Authorization, kwa hiyo
 * <Image> inapewa `headers`; `?v=photo_version` inahakikisha picha mpya inapakuliwa.
 * Bila picha (au ikishindwa kupakia) inaonyesha ikoni.
 */
export default function UserAvatar({ user, size = 72, style }: UserAvatarProps) {
  const [token, setToken] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const version = user?.photo_version || null;

  useEffect(() => {
    let active = true;
    setFailed(false);
    if (version) {
      getAccessToken().then((value) => {
        if (active) setToken(value);
      });
    }
    return () => {
      active = false;
    };
  }, [user?.id, version]);

  const frame = { width: size, height: size, borderRadius: size / 2 };

  if (!user || !version || !token || failed) {
    return (
      <View style={[styles.placeholder, frame, style]}>
        <Icon name="account" size={size * 0.7} color={colors.accent} />
      </View>
    );
  }

  return (
    <View style={[frame, styles.clip, style]}>
      <Image
        source={{ uri: profileApi.photoUrl(user.id, version), headers: { Authorization: `Bearer ${token}` } }}
        style={[styles.image, frame]}
        onError={() => setFailed(true)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  placeholder: {
    backgroundColor: colors.accent + "20",
    alignItems: "center",
    justifyContent: "center",
  },
  clip: {
    overflow: "hidden",
  },
  image: {
    backgroundColor: colors.border,
  },
});
