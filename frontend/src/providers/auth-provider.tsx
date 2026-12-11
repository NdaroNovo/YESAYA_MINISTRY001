"use client"

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { api } from "@/lib/api/api-client"
import { authService } from "@/lib/api/services"
import { roleAtLeast } from "@/lib/roles"
import { formDrafts } from "@/lib/storage/form-draft-storage"
import { tokenStorage } from "@/lib/storage/token-storage"
import type { Role, SessionUser } from "@/types/api"

interface AuthContextValue {
  user: SessionUser | null
  /** `false` mpaka taarifa za kuingia zisomwe kutoka kwenye kivinjari */
  ready: boolean
  login: (username: string, password: string) => Promise<SessionUser>
  logout: () => void
  /** Weka taarifa mpya za mtumiaji (mf. baada ya kuhariri wasifu) */
  updateUser: (user: SessionUser) => void
  /** Pakua upya taarifa za mtumiaji kutoka server */
  refreshUser: () => Promise<SessionUser | null>
  can: (minimumRole: Role) => boolean
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const [user, setUser] = useState<SessionUser | null>(null)
  const [ready, setReady] = useState(false)

  const saveUser = useCallback((next: SessionUser) => {
    tokenStorage.saveUser(next)
    setUser(next)
  }, [])

  const logout = useCallback(() => {
    tokenStorage.clear()
    formDrafts.clearAll() // rasimu zisionekane kwa mtumiaji mwingine wa kifaa hiki
    setUser(null)
    router.replace("/login")
  }, [router])

  const refreshUser = useCallback(async () => {
    try {
      const fresh = await authService.me()
      saveUser(fresh)
      return fresh
    } catch {
      return null
    }
  }, [saveUser])

  useEffect(() => {
    api.setSessionExpiredHandler(logout)
    api.setPasswordChangeRequiredHandler(() => {
      refreshUser()
      router.replace("/change-password")
    })
    const storedUser = tokenStorage.accessToken ? tokenStorage.user : null
    setUser(storedUser)
    setReady(true)
    // Role inaweza kuwa imebadilishwa na admin: chukua taarifa za sasa kutoka server.
    if (storedUser) refreshUser()
  }, [logout, refreshUser, router])

  const login = useCallback(
    async (username: string, password: string) => {
      const response = await authService.login(username, password)
      tokenStorage.saveTokens(response.access, response.refresh)
      saveUser(response.user)
      return response.user
    },
    [saveUser],
  )

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      ready,
      login,
      logout,
      updateUser: saveUser,
      refreshUser,
      can: (minimumRole) => roleAtLeast(user?.role, minimumRole),
    }),
    [user, ready, login, logout, saveUser, refreshUser],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) throw new Error("useAuth lazima itumike ndani ya <AuthProvider>")
  return context
}
