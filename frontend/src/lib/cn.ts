import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

/** Unganisha class za Tailwind bila migongano. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
