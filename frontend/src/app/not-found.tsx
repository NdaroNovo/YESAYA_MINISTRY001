"use client"

import Link from "next/link"
import { buttonClasses } from "@/components/ui/button"
import { useI18n } from "@/providers/language-provider"

export default function NotFound() {
  const { t } = useI18n()
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-4xl font-bold text-navy">404</h1>
      <p className="text-muted-foreground">{t.notFound.message}</p>
      <Link href="/" className={buttonClasses("gold")}>
        {t.notFound.back}
      </Link>
    </div>
  )
}
