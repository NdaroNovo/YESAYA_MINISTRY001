"use client"

import { useEffect, useState } from "react"
import { systemService } from "@/lib/api/services"
import type { PasswordPolicy } from "@/types/api"

/** Sera ya nenosiri kutoka server; `null` mpaka ipakiwe (server inakagua nenosiri kwa vyovyote vile). */
export function usePasswordPolicy(): PasswordPolicy | null {
  const [policy, setPolicy] = useState<PasswordPolicy | null>(null)

  useEffect(() => {
    systemService
      .config()
      .then((config) => setPolicy(config.password_policy))
      .catch(() => setPolicy(null))
  }, [])

  return policy
}
