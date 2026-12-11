/**
 * Mipangilio ya web inayosomwa kutoka environment variables (NEXT_PUBLIC_*, tazama .env.example).
 * Thamani za hapa chini ni za akiba tu kama variable haijawekwa.
 */
export const appConfig = {
  name: process.env.NEXT_PUBLIC_APP_NAME || "YESAYA MINISTRY",
  currency: process.env.NEXT_PUBLIC_CURRENCY || "TSh",
  apiUrl: process.env.NEXT_PUBLIC_API_URL || "/api",
  apkUrl: process.env.NEXT_PUBLIC_APK_URL || "/downloads/yesaya-ministry.apk",
  appVersion: process.env.NEXT_PUBLIC_APP_VERSION || "1.2.0",
  /** Rasimu za fomu ambazo hazijahifadhiwa zinakaa kwenye kifaa kwa saa hizi, kisha zinafutika */
  formDraftHours: Number(process.env.NEXT_PUBLIC_FORM_DRAFT_HOURS) || 24,
}
