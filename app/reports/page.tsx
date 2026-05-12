"use client"

import * as React from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  BarChart3,
  TrendingUp,
  Users,
  Package,
  Link2,
  Calendar,
  RefreshCw,
  Loader2,
} from "lucide-react"

interface Stats {
  entities: number
  relations: number
  meetings: number
  entityTypes: Record<string, number>
  relationTypes: Record<string, number>
  recentExtractions?: number
}

export default function ReportsPage() {
  const [stats, setStats] = React.useState<Stats | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)

  const fetchStats = async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await fetch("/api/vault/stats")
      if (!response.ok) throw new Error("Failed to fetch stats")
      const data = await response.json()
      setStats(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load stats")
    } finally {
      setLoading(false)
    }
  }

  React.useEffect(() => {
    fetchStats()
  }, [])

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4">
        <div className="text-destructive">{error}</div>
        <Button onClick={fetchStats}>Retry</Button>
      </div>
    )
  }

  const entityTypeEntries = Object.entries(stats?.entityTypes || {}).sort((a, b) => b[1] - a[1])
  const relationTypeEntries = Object.entries(stats?.relationTypes || {}).sort((a, b) => b[1] - a[1])
  const totalEntities = stats?.entities || 0
  const totalRelations = stats?.relations || 0
  const totalMeetings = stats?.meetings || 0

  return (
    <div className="h-full p-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <BarChart3 className="h-6 w-6 text-primary" />
            Knowledge Graph Reports
          </h1>
          <p className="text-muted-foreground mt-1">
            Overview of extracted knowledge from D1 database
          </p>
        </div>
        <Button variant="outline" onClick={fetchStats}>
          <RefreshCw className="mr-2 h-4 w-4" />
          Refresh
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Entities</CardDescription>
            <CardTitle className="text-3xl flex items-center gap-2">
              <Package className="h-6 w-6 text-blue-500" />
              {totalEntities}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xs text-muted-foreground">
              {entityTypeEntries.length} entity types
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Relations</CardDescription>
            <CardTitle className="text-3xl flex items-center gap-2">
              <Link2 className="h-6 w-6 text-green-500" />
              {totalRelations}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xs text-muted-foreground">
              {relationTypeEntries.length} relation types
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Meetings</CardDescription>
            <CardTitle className="text-3xl flex items-center gap-2">
              <Calendar className="h-6 w-6 text-purple-500" />
              {totalMeetings}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xs text-muted-foreground">
              Source transcripts
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Density</CardDescription>
            <CardTitle className="text-3xl flex items-center gap-2">
              <TrendingUp className="h-6 w-6 text-orange-500" />
              {totalEntities > 0 ? (totalRelations / totalEntities).toFixed(2) : 0}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xs text-muted-foreground">
              Relations per entity
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Distribution Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Entity Types Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Entity Types Distribution
            </CardTitle>
            <CardDescription>
              Breakdown by entity type
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[300px]">
              <div className="space-y-3">
                {entityTypeEntries.map(([type, count]) => {
                  const percentage = totalEntities > 0 ? (count / totalEntities) * 100 : 0
                  return (
                    <div key={type}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-medium capitalize">{type}</span>
                        <div className="flex items-center gap-2">
                          <Badge variant="secondary">{count}</Badge>
                          <span className="text-xs text-muted-foreground w-12 text-right">
                            {percentage.toFixed(1)}%
                          </span>
                        </div>
                      </div>
                      <div className="h-2 rounded-full bg-muted overflow-hidden">
                        <div
                          className="h-full bg-primary rounded-full transition-all"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
                {entityTypeEntries.length === 0 && (
                  <div className="text-center text-muted-foreground py-8">
                    No entity types found
                  </div>
                )}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>

        {/* Relation Types Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Link2 className="h-5 w-5" />
              Relation Types Distribution
            </CardTitle>
            <CardDescription>
              Breakdown by relation type
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[300px]">
              <div className="space-y-3">
                {relationTypeEntries.map(([type, count]) => {
                  const percentage = totalRelations > 0 ? (count / totalRelations) * 100 : 0
                  return (
                    <div key={type}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-medium">{type.replace(/_/g, " ")}</span>
                        <div className="flex items-center gap-2">
                          <Badge variant="secondary">{count}</Badge>
                          <span className="text-xs text-muted-foreground w-12 text-right">
                            {percentage.toFixed(1)}%
                          </span>
                        </div>
                      </div>
                      <div className="h-2 rounded-full bg-muted overflow-hidden">
                        <div
                          className="h-full bg-green-500 rounded-full transition-all"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
                {relationTypeEntries.length === 0 && (
                  <div className="text-center text-muted-foreground py-8">
                    No relation types found
                  </div>
                )}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      </div>

      {/* Database Info */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Database Connection</CardTitle>
          <CardDescription>D1 Knowledge Graph Database Info</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <div className="text-muted-foreground">Resource Slug</div>
              <div className="font-mono">d1-gvn</div>
            </div>
            <div>
              <div className="text-muted-foreground">Database</div>
              <div className="font-mono text-xs">gvn-knowledge-graph</div>
            </div>
            <div>
              <div className="text-muted-foreground">Tables</div>
              <div>7 tables</div>
            </div>
            <div>
              <div className="text-muted-foreground">Access</div>
              <Badge variant="outline" className="text-green-600">Read/Write</Badge>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
