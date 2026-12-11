// Mipangilio ya app inasomwa kutoka environment variables za Expo (EXPO_PUBLIC_*) wakati wa kujenga APK.
// Tazama mobile/.env.example. Mtumiaji anaweza pia kubadilisha server kwenye skrini ya Login ("Server").
const API_URL = process.env.EXPO_PUBLIC_API_URL || "https://yesaya-ministry-api.onrender.com/api";
const APP_NAME = process.env.EXPO_PUBLIC_APP_NAME || "YESAYA MINISTRY";

export const ENV = {
  API_URL,
  APP_NAME,
};
