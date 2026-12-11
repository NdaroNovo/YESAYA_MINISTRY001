import type { NextConfig } from "next"

/** Anwani ya FastAPI ambayo Next.js inaipelekea maombi ya /api/* (proxy). */
const rawTarget = process.env.API_PROXY_TARGET || "http://127.0.0.1:8000"
// Render inatoa "host:port" (bila http://), hivyo tunaiongeza ikikosekana.
const API_PROXY_TARGET = (/^https?:\/\//.test(rawTarget) ? rawTarget : `http://${rawTarget}`).replace(/\/+$/, "")

const nextConfig: NextConfig = {
  // Docker inaweka NEXT_OUTPUT=standalone ili kupata server ndogo inayojitegemea.
  output: process.env.NEXT_OUTPUT === "standalone" ? "standalone" : undefined,
  // API inatumia URL zenye "/" mwishoni (mf. /api/churches/); Next.js isiziondoe.
  skipTrailingSlashRedirect: true,
  async rewrites() {
    return [
      { source: "/api/:path*/", destination: `${API_PROXY_TARGET}/api/:path*/` },
      { source: "/api/:path*", destination: `${API_PROXY_TARGET}/api/:path*` },
    ]
  },
}

export default nextConfig
