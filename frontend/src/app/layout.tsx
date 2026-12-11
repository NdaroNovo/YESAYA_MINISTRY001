import type { Metadata, Viewport } from "next"
import { Toaster } from "@/components/feedback/toaster"
import { ServiceWorkerRegister } from "@/components/shared/service-worker-register"
import { AuthProvider } from "@/providers/auth-provider"
import { LanguageProvider } from "@/providers/language-provider"
import "./globals.css"

export const metadata: Metadata = {
  title: { default: "YESAYA MINISTRY", template: "%s · YESAYA MINISTRY" },
  description: "Mfumo wa usimamizi wa Jimbo, Mitaa, Makanisa, Uinjilisti na Matoleo. / Ministry management system.",
  applicationName: "YESAYA MINISTRY",
  icons: {
    icon: [
      { url: "/yesaya-logo.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  // iPhone/iPad: "Add to Home Screen" inafungua mfumo kama app kamili.
  appleWebApp: { capable: true, title: "YESAYA", statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false },
  // iOS za zamani (kabla ya 16.4) zinasoma jina hili badala ya manifest.
  other: { "apple-mobile-web-app-capable": "yes" },
}

export const viewport: Viewport = {
  themeColor: "#0f172a",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="sw">
      <body>
        <LanguageProvider>
          <AuthProvider>
            <ServiceWorkerRegister />
            <Toaster />
            {children}
          </AuthProvider>
        </LanguageProvider>
      </body>
    </html>
  )
}
