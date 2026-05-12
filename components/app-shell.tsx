"use client"

import * as React from "react"
import { Sidebar } from "@/components/sidebar"
import { Header } from "@/components/header"
import { TooltipProvider } from "@/components/ui/tooltip"

interface AppShellProps {
  children: React.ReactNode
}

export function AppShell({ children }: AppShellProps) {
  const [isDark, setIsDark] = React.useState(false)
  const [stats, setStats] = React.useState<{
    entityTypes: string[]
    pendingCount: number
  }>({
    entityTypes: [],
    pendingCount: 0,
  })

  React.useEffect(() => {
    // Load theme from localStorage
    const savedTheme = localStorage.getItem("theme")
    if (savedTheme === "dark" || (!savedTheme && window.matchMedia("(prefers-color-scheme: dark)").matches)) {
      setIsDark(true)
      document.documentElement.classList.add("dark")
    }

    // Fetch stats
    fetch("/api/vault/stats")
      .then((res) => res.json())
      .then((data) => {
        setStats({
          entityTypes: Object.keys(data.entityTypes || {}),
          pendingCount: data.pendingReview || 0,
        })
      })
      .catch(console.error)
  }, [])

  const toggleTheme = () => {
    setIsDark((prev) => {
      const newValue = !prev
      if (newValue) {
        document.documentElement.classList.add("dark")
        localStorage.setItem("theme", "dark")
      } else {
        document.documentElement.classList.remove("dark")
        localStorage.setItem("theme", "light")
      }
      return newValue
    })
  }

  return (
    <TooltipProvider>
      <div className="flex h-screen">
        <Sidebar entityTypes={stats.entityTypes} pendingCount={stats.pendingCount} />
        <div className="flex flex-1 flex-col overflow-hidden">
          <Header onThemeToggle={toggleTheme} isDark={isDark} />
          <main className="flex-1 overflow-auto bg-muted/30 p-6">
            {children}
          </main>
        </div>
      </div>
    </TooltipProvider>
  )
}
