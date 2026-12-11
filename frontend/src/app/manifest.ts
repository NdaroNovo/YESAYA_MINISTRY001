import type { MetadataRoute } from "next"

/** Web App Manifest: inaruhusu mfumo kusakinishwa kama app (Android, iPhone/iPad, Windows, Mac, Linux). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "YESAYA MINISTRY",
    short_name: "YESAYA",
    description: "Mfumo wa usimamizi wa Jimbo, Mitaa, Makanisa, Uinjilisti na Matoleo. / Ministry management system.",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#0f172a",
    theme_color: "#0f172a",
    categories: ["productivity", "business"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  }
}
