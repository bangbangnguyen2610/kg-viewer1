"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { PipelineFlow } from "@/components/pipeline-flow"
import { ExtractionGraph } from "@/components/extraction-graph"
import { PipelineDetail } from "@/components/pipeline-detail"
import { SankeyFlow } from "@/components/sankey-flow"
import { PipelineCombined } from "@/components/pipeline-combined"
import { PipelineLineage } from "@/components/pipeline-lineage"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  CheckCircle,
  Clock,
  GitBranch,
  ArrowRight,
  AlertCircle,
  Network,
} from "lucide-react"

interface Stats {
  meetings: number
  extractions: number
  entities: number
  pendingReview: number
  entityTypes: Record<string, number>
}

interface Activity {
  type: string
  name: string
  date: string
  action: string
}

interface ExtractedEntity {
  type: string
  name: string
  confidence: number
}

interface ExtractionHistory {
  runId: string
  date: string
  sourceMeeting: string
  sourceTitle: string
  model: string
  status: string
  entitiesExtracted: ExtractedEntity[]
  totalEntities: number
  highConfidence: number
  mediumConfidence: number
  lowConfidence: number
}

export default function DashboardPage() {
  const router = useRouter()
  const [stats, setStats] = React.useState<Stats>({
    meetings: 0,
    extractions: 0,
    entities: 0,
    pendingReview: 0,
    entityTypes: {},
  })
  const [activity, setActivity] = React.useState<Activity[]>([])
  const [pendingItems, setPendingItems] = React.useState<any[]>([])
  const [allReviewItems, setAllReviewItems] = React.useState<any[]>([])
  const [history, setHistory] = React.useState<ExtractionHistory[]>([])
  const [approvedEntities, setApprovedEntities] = React.useState<any[]>([])
  const [loading, setLoading] = React.useState(true)

  React.useEffect(() => {
    Promise.all([
      fetch("/api/vault/stats").then((r) => r.json()),
      fetch("/api/vault/activity").then((r) => r.json()),
      fetch("/api/vault/review").then((r) => r.json()),
      fetch("/api/vault/history").then((r) => r.json()),
      fetch("/api/vault/entities").then((r) => r.json()),
    ])
      .then(([statsData, activityData, reviewData, historyData, entitiesData]) => {
        setStats(statsData)
        setActivity(activityData)
        setAllReviewItems(reviewData)
        setPendingItems(reviewData.slice(0, 5))
        setHistory(Array.isArray(historyData) ? historyData : [])
        setApprovedEntities(Array.isArray(entitiesData) ? entitiesData : [])
      })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  const handleNodeClick = (nodeId: string) => {
    switch (nodeId) {
      case "sources":
        router.push("/meetings")
        break
      case "extract":
        router.push("/extractions")
        break
      case "review":
        router.push("/review")
        break
      case "kg":
        router.push("/entities/person")
        break
    }
  }

  const getActionIcon = (action: string) => {
    switch (action) {
      case "completed":
        return <GitBranch className="h-4 w-4 text-purple-500" />
      case "approved":
      case "verified":
        return <CheckCircle className="h-4 w-4 text-green-500" />
      default:
        return <Clock className="h-4 w-4 text-yellow-500" />
    }
  }

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Pipeline Overview</h1>
        <p className="text-muted-foreground">
          Knowledge Graph extraction workflow visualization
        </p>
      </div>

      {/* Pipeline Flow */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">Workflow Pipeline</CardTitle>
          <CardDescription>Click on any node to navigate</CardDescription>
        </CardHeader>
        <CardContent>
          <PipelineFlow stats={stats} onNodeClick={handleNodeClick} />
        </CardContent>
      </Card>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Meetings</CardDescription>
            <CardTitle className="text-3xl">{stats.meetings}</CardTitle>
          </CardHeader>
          <CardContent>
            <Button variant="ghost" size="sm" className="p-0" onClick={() => router.push("/meetings")}>
              View all <ArrowRight className="ml-1 h-4 w-4" />
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Extraction Runs</CardDescription>
            <CardTitle className="text-3xl">{stats.extractions}</CardTitle>
          </CardHeader>
          <CardContent>
            <Button variant="ghost" size="sm" className="p-0" onClick={() => router.push("/extractions")}>
              View all <ArrowRight className="ml-1 h-4 w-4" />
            </Button>
          </CardContent>
        </Card>
        <Card className={stats.pendingReview > 0 ? "border-orange-500" : ""}>
          <CardHeader className="pb-2">
            <CardDescription>Pending Review</CardDescription>
            <CardTitle className="text-3xl flex items-center gap-2">
              {stats.pendingReview}
              {stats.pendingReview > 0 && <AlertCircle className="h-5 w-5 text-orange-500" />}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Button variant="ghost" size="sm" className="p-0" onClick={() => router.push("/review")}>
              Review now <ArrowRight className="ml-1 h-4 w-4" />
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Entities</CardDescription>
            <CardTitle className="text-3xl">{stats.entities}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-1">
              {Object.entries(stats.entityTypes).slice(0, 3).map(([type, count]) => (
                <Badge key={type} variant="secondary" className="text-xs">
                  {type}: {count}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Section 1: Pipeline Detail with Progress Bar */}
      <PipelineDetail
        stats={stats}
        extractionCount={history.reduce((sum, h) => sum + h.totalEntities, 0)}
      />

      {/* Section 2: Sankey Flow Diagram */}
      <SankeyFlow stats={stats} />

      {/* Section 3: Pipeline Lineage Tracker */}
      <PipelineLineage stats={stats} history={history} reviewItems={allReviewItems} approvedEntities={approvedEntities} />

      {/* Extraction Graph */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Network className="h-5 w-5" />
            Extraction Graph
          </CardTitle>
          <CardDescription>
            Visualize extraction flow: Source Documents → Extraction Runs → Entity Types
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ExtractionGraph
            history={history}
            onNodeClick={(nodeId, nodeType) => {
              if (nodeType === "typeGroup") {
                const type = nodeId.replace("type-", "")
                router.push(`/entities/${type}`)
              } else if (nodeType === "extraction") {
                router.push("/extractions")
              } else if (nodeType === "source") {
                router.push("/meetings")
              }
            }}
          />

          {/* Legend */}
          <div className="flex flex-wrap gap-4 mt-4 pt-4 border-t">
            <div className="flex items-center gap-2 text-sm">
              <div className="w-3 h-3 rounded bg-slate-500" />
              <span className="text-muted-foreground">Source Documents</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <div className="w-3 h-3 rounded bg-orange-500" />
              <span className="text-muted-foreground">Extraction Runs</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <div className="w-3 h-3 rounded bg-blue-500" />
              <span className="text-muted-foreground">Person</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <div className="w-3 h-3 rounded bg-purple-500" />
              <span className="text-muted-foreground">Brand</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <div className="w-3 h-3 rounded bg-green-500" />
              <span className="text-muted-foreground">Product</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <div className="w-3 h-3 rounded bg-amber-500" />
              <span className="text-muted-foreground">Competitor</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Bottom Grid */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Review Queue Preview */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg">Review Queue</CardTitle>
            {stats.pendingReview > 0 && (
              <Button size="sm" onClick={() => router.push("/review")}>
                Review All
              </Button>
            )}
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[200px]">
              <div className="space-y-3">
                {pendingItems.map((item, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-3 rounded-lg border p-3 hover:bg-accent cursor-pointer"
                    onClick={() => router.push("/review")}
                  >
                    <Clock className="h-4 w-4 text-orange-500" />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium truncate">
                        {item.frontmatter?.name || item.filename}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {item.frontmatter?.type} • Conf: {item.frontmatter?.confidence?.toFixed(2)}
                      </div>
                    </div>
                    <Badge variant="outline">{item.frontmatter?.confidence?.toFixed(2)}</Badge>
                  </div>
                ))}
                {pendingItems.length === 0 && (
                  <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
                    <CheckCircle className="h-8 w-8 mb-2 text-green-500" />
                    <div className="text-sm">All caught up!</div>
                  </div>
                )}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[200px]">
              <div className="space-y-3">
                {activity.map((item, i) => (
                  <div key={i} className="flex items-center gap-3">
                    {getActionIcon(item.action)}
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium truncate">{item.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {item.type} • {item.action}
                      </div>
                    </div>
                    <div className="text-xs text-muted-foreground">{item.date}</div>
                  </div>
                ))}
                {activity.length === 0 && (
                  <div className="text-sm text-muted-foreground">No recent activity</div>
                )}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
