// Inatengeneza icons za PWA (Android, iPhone/iPad, PC) kutoka kwenye logo.
//   node scripts/generate-pwa-icons.mjs
import { mkdir } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"
import sharp from "sharp"

const NAVY = "#0f172a"
const GOLD = "#d4af37"
const outputDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "public", "icons")

/** Mduara (kama logo) kwa icons za kawaida. */
const roundLogo = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <circle cx="32" cy="32" r="32" fill="${NAVY}"/>
  <text x="32" y="41" font-family="Arial,Helvetica,sans-serif" font-size="26" font-weight="700" fill="${GOLD}" text-anchor="middle">YM</text>
</svg>`

/** Mraba mzima: Android (maskable) na iOS zinakata pembe zenyewe, hivyo maandishi yakae katikati. */
const squareLogo = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" fill="${NAVY}"/>
  <text x="32" y="39.5" font-family="Arial,Helvetica,sans-serif" font-size="20" font-weight="700" fill="${GOLD}" text-anchor="middle">YM</text>
</svg>`

const ICONS = [
  { file: "icon-192.png", svg: roundLogo, size: 192 },
  { file: "icon-512.png", svg: roundLogo, size: 512 },
  { file: "maskable-512.png", svg: squareLogo, size: 512 },
  { file: "apple-touch-icon.png", svg: squareLogo, size: 180 },
]

await mkdir(outputDir, { recursive: true })
for (const icon of ICONS) {
  await sharp(Buffer.from(icon.svg), { density: 600 }).resize(icon.size, icon.size).png().toFile(path.join(outputDir, icon.file))
  console.log(`public/icons/${icon.file}`)
}
