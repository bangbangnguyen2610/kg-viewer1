"use client"

import * as React from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  GitBranch,
  ChevronRight,
  ChevronDown,
  Package,
  User,
  Building2,
  ShoppingBag,
  Tag,
  AlertCircle,
  Target,
  MessageSquare,
  MapPin,
} from "lucide-react"

interface EntityTypeStats {
  [key: string]: number
}

const typeIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  person: User,
  organization: Building2,
  product: ShoppingBag,
  brand: Tag,
  competitor: Building2,
  issue: AlertCircle,
  task: Target,
  decision: GitBranch,
  channel: MessageSquare,
  showroom: MapPin,
  category: Package,
  kpi: Target,
}

// Predefined ontology hierarchy
const ontologyTree = [
  {
    name: "Agent",
    icon: User,
    children: [
      {
        name: "Person",
        type: "person",
        icon: User,
        children: [],
      },
      {
        name: "Organization",
        icon: Building2,
        children: [
          { name: "Brand", type: "brand", icon: Tag },
          { name: "Competitor", type: "competitor", icon: Building2 },
        ],
      },
    ],
  },
  {
    name: "Artifact",
    icon: Package,
    children: [
      {
        name: "Product",
        type: "product",
        icon: ShoppingBag,
        children: [
          { name: "Laptop", type: "product/laptop" },
          { name: "Linh kiện", type: "product/linh-kien" },
          { name: "Phụ kiện", type: "product/phu-kien" },
        ],
      },
      {
        name: "Channel",
        type: "channel",
        icon: MessageSquare,
        children: [],
      },
    ],
  },
  {
    name: "Concept",
    icon: Target,
    children: [
      { name: "KPI", type: "kpi", icon: Target },
      { name: "Category", type: "category", icon: Package },
    ],
  },
  {
    name: "Event",
    icon: AlertCircle,
    children: [
      { name: "Issue", type: "issue", icon: AlertCircle },
      { name: "Decision", type: "decision", icon: GitBranch },
      { name: "Task", type: "task", icon: Target },
    ],
  },
  {
    name: "Place",
    icon: MapPin,
    children: [
      { name: "Showroom", type: "showroom", icon: MapPin },
    ],
  },
]

interface TreeNodeProps {
  node: any
  level: number
  stats: EntityTypeStats
}

function TreeNode({ node, level, stats }: TreeNodeProps) {
  const [isOpen, setIsOpen] = React.useState(level < 2)
  const hasChildren = node.children && node.children.length > 0
  const Icon = node.icon || typeIcons[node.type] || Package
  const count = node.type ? stats[node.type] || 0 : undefined

  return (
    <div>
      <div
        className={`flex items-center gap-2 rounded-lg px-3 py-2 hover:bg-accent cursor-pointer ${
          level === 0 ? "font-semibold" : ""
        }`}
        style={{ paddingLeft: `${level * 16 + 12}px` }}
        onClick={() => hasChildren && setIsOpen(!isOpen)}
      >
        {hasChildren ? (
          isOpen ? (
            <ChevronDown className="h-4 w-4 text-muted-foreground" />
          ) : (
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          )
        ) : (
          <div className="w-4" />
        )}
        <Icon className="h-4 w-4" />
        <span className="flex-1">{node.name}</span>
        {count !== undefined && count > 0 && (
          <Badge variant="secondary" className="text-xs">
            {count}
          </Badge>
        )}
      </div>
      {hasChildren && isOpen && (
        <div>
          {node.children.map((child: any, i: number) => (
            <TreeNode key={i} node={child} level={level + 1} stats={stats} />
          ))}
        </div>
      )}
    </div>
  )
}

export default function OntologyPage() {
  const [stats, setStats] = React.useState<EntityTypeStats>({})
  const [loading, setLoading] = React.useState(true)

  React.useEffect(() => {
    fetch("/api/vault/stats")
      .then((r) => r.json())
      .then((data) => {
        setStats(data.entityTypes || {})
      })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Loading ontology...</div>
      </div>
    )
  }

  const totalEntities = Object.values(stats).reduce((a, b) => a + b, 0)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Type Ontology</h1>
        <p className="text-muted-foreground">
          Entity type hierarchy for knowledge graph
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Tree View */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Type Hierarchy</CardTitle>
            <CardDescription>Click to expand/collapse branches</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <ScrollArea className="h-[calc(100vh-320px)]">
              <div className="p-3">
                {ontologyTree.map((node, i) => (
                  <TreeNode key={i} node={node} level={0} stats={stats} />
                ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>

        {/* Stats */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Type Statistics</CardTitle>
            <CardDescription>{totalEntities} total entities</CardDescription>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[calc(100vh-320px)]">
              <div className="space-y-3">
                {Object.entries(stats)
                  .sort(([, a], [, b]) => b - a)
                  .map(([type, count]) => {
                    const Icon = typeIcons[type] || Package
                    const percentage = totalEntities > 0 ? (count / totalEntities) * 100 : 0

                    return (
                      <div key={type} className="space-y-1">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Icon className="h-4 w-4 text-muted-foreground" />
                            <span className="capitalize text-sm font-medium">{type}</span>
                          </div>
                          <span className="text-sm text-muted-foreground">{count}</span>
                        </div>
                        <div className="h-2 rounded-full bg-muted overflow-hidden">
                          <div
                            className="h-full bg-primary transition-all"
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                      </div>
                    )
                  })}
                {Object.keys(stats).length === 0 && (
                  <div className="py-8 text-center text-sm text-muted-foreground">
                    No entities found
                  </div>
                )}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
