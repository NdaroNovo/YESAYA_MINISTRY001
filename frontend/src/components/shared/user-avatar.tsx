"use client"

import { useEffect, useState } from "react"
import { profileService } from "@/lib/api/services"
import { cn } from "@/lib/cn"

/** Picha zilizokwisha pakuliwa (userId:version -> object URL), ili zisipakuliwe kila mara. */
const photoCache = new Map<string, Promise<string | null>>()

function loadPhoto(userId: number, version: string): Promise<string | null> {
  const key = `${userId}:${version}`
  if (!photoCache.has(key)) {
    photoCache.set(
      key,
      profileService
        .photo(userId, version)
        .then((blob) => URL.createObjectURL(blob))
        .catch(() => null),
    )
  }
  return photoCache.get(key)!
}

const SIZES = { xs: "h-6 w-6 text-[0.625rem]", sm: "h-8 w-8 text-xs", md: "h-10 w-10 text-sm", lg: "h-20 w-20 text-xl" } as const

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase() || "?"
}

/** Picha ya mtumiaji; bila picha inaonyesha herufi za kwanza za jina lake. */
export function UserAvatar({
  userId,
  version,
  name,
  size = "sm",
  className,
}: {
  userId: number
  version: string | null | undefined
  name: string
  size?: keyof typeof SIZES
  className?: string
}) {
  const [src, setSrc] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    setSrc(null)
    if (version) loadPhoto(userId, version).then((url) => active && setSrc(url))
    return () => {
      active = false
    }
  }, [userId, version])

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-navy-100 font-semibold text-navy-600 ring-2 ring-white",
        SIZES[size],
        className,
      )}
    >
      {src ? <img src={src} alt={name} className="h-full w-full object-cover" /> : initials(name)}
    </span>
  )
}
