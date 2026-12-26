import type { CSSProperties } from "react"
import { palette } from "./palette"
import { brandIcon } from "./brand"
import "./tokens.css"
import "./globals.css"

export const metadata = {
  title: "Harmony · Project board",
  description: "Organize projects, track tasks and plan releases with your team.",
  icons: { icon: brandIcon },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" style={palette as CSSProperties}>
      <body>{children}</body>
    </html>
  )
}
