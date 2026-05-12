"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  Home,
  FileText,
  Inbox,
  Package,
  GitBranch,
  ChevronDown,
  ChevronRight,
  Users,
  Building2,
  ShoppingBag,
  Tag,
  Trophy,
  AlertCircle,
  Target,
  MapPin,
  MessageSquare,
  Network,
  Sparkles,
  BarChart3,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Badge } from "@/components/ui/badge"

interface NavItem {
  title: string
  href?: string
  icon: React.ComponentType<{ className?: string }>
  badge?: number
  children?: { title: string; href: string; icon?: React.ComponentType<{ className?: string }> }[]
}

const entityTypeIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  person: Users,
  brand: Tag,
  product: ShoppingBag,
  competitor: Trophy,
  issue: AlertCircle,
  task: Target,
  decision: GitBranch,
  showroom: MapPin,
  channel: MessageSquare,
  category: Package,
  kpi: Target,
}

interface SidebarProps {
  entityTypes?: string[]
  pendingCount?: number
}

export function Sidebar({ entityTypes = [], pendingCount = 0 }: SidebarProps) {
  const pathname = usePathname()
  const [openSections, setOpenSections] = React.useState<string[]>(["meetings", "entities"])

  const toggleSection = (section: string) => {
    setOpenSections((prev) =>
      prev.includes(section)
        ? prev.filter((s) => s !== section)
        : [...prev, section]
    )
  }

  const navItems: NavItem[] = [
    {
      title: "Dashboard",
      href: "/",
      icon: Home,
    },
    {
      title: "Extract",
      href: "/extract",
      icon: Sparkles,
    },
    {
      title: "Reports",
      href: "/reports",
      icon: BarChart3,
    },
    {
      title: "Lineage",
      href: "/lineage",
      icon: Network,
    },
    {
      title: "Meetings",
      icon: FileText,
      children: [
        { title: "BO Meetings", href: "/meetings/bo-meeting" },
        { title: "FO Meetings", href: "/meetings/fo-meeting" },
      ],
    },
    {
      title: "Extractions",
      href: "/extractions",
      icon: GitBranch,
    },
    {
      title: "Review Queue",
      href: "/review",
      icon: Inbox,
      badge: pendingCount,
    },
    {
      title: "Entities",
      icon: Package,
      children: entityTypes.map((type) => ({
        title: type.charAt(0).toUpperCase() + type.slice(1),
        href: `/entities/${type}`,
        icon: entityTypeIcons[type] || Package,
      })),
    },
    {
      title: "Ontology",
      href: "/ontology",
      icon: GitBranch,
    },
  ]

  return (
    <div className="flex h-full w-64 flex-col border-r bg-card">
      {/* Logo */}
      <div className="flex h-14 items-center border-b px-4">
        <Link href="/" className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <GitBranch className="h-4 w-4" />
          </div>
          <span className="font-semibold">KG Workflow</span>
        </Link>
      </div>

      {/* Navigation */}
      <ScrollArea className="flex-1 px-3 py-4">
        <div className="space-y-1">
          {navItems.map((item) => {
            if (item.children) {
              const isOpen = openSections.includes(item.title.toLowerCase())
              const isChildActive = item.children.some((child) =>
                pathname.startsWith(child.href)
              )

              return (
                <Collapsible
                  key={item.title}
                  open={isOpen}
                  onOpenChange={() => toggleSection(item.title.toLowerCase())}
                >
                  <CollapsibleTrigger asChild>
                    <Button
                      variant="ghost"
                      className={cn(
                        "w-full justify-between",
                        isChildActive && "bg-accent"
                      )}
                    >
                      <span className="flex items-center gap-2">
                        <item.icon className="h-4 w-4" />
                        {item.title}
                      </span>
                      {isOpen ? (
                        <ChevronDown className="h-4 w-4" />
                      ) : (
                        <ChevronRight className="h-4 w-4" />
                      )}
                    </Button>
                  </CollapsibleTrigger>
                  <CollapsibleContent className="space-y-1 pl-6 pt-1">
                    {item.children.map((child) => {
                      const Icon = child.icon || Package
                      return (
                        <Button
                          key={child.href}
                          variant="ghost"
                          size="sm"
                          className={cn(
                            "w-full justify-start",
                            pathname === child.href && "bg-accent"
                          )}
                          asChild
                        >
                          <Link href={child.href}>
                            <Icon className="mr-2 h-4 w-4" />
                            {child.title}
                          </Link>
                        </Button>
                      )
                    })}
                  </CollapsibleContent>
                </Collapsible>
              )
            }

            return (
              <Button
                key={item.title}
                variant="ghost"
                className={cn(
                  "w-full justify-start",
                  pathname === item.href && "bg-accent"
                )}
                asChild
              >
                <Link href={item.href!}>
                  <item.icon className="mr-2 h-4 w-4" />
                  {item.title}
                  {item.badge !== undefined && item.badge > 0 && (
                    <Badge variant="destructive" className="ml-auto">
                      {item.badge}
                    </Badge>
                  )}
                </Link>
              </Button>
            )
          })}
        </div>
      </ScrollArea>

      {/* Footer */}
      <div className="border-t p-4">
        <div className="text-xs text-muted-foreground">v1.0.0</div>
      </div>
    </div>
  )
}
