"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  FileText,
  Zap,
  Eye,
  Database,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  Clock,
  CheckCircle,
  AlertCircle,
  TrendingUp,
  Layers,
} from "lucide-react"

interface ExtractionHistory {
  runId: string
  date: string
  sourceMeeting: string
  sourceTitle: string
  model: string
  status: string
  totalEntities: number
  entitiesExtracted: Array<{
    type: string
    name: string
    confidence: number
  }>
}

interface PipelineCombinedProps {
  stats: {
    meetings: number
    extractions: number
    entities: number
    pendingReview: number
    entityTypes: Record<string, number>
  }
  history?: ExtractionHistory[]
}

export function PipelineCombined({ stats, history = [] }: PipelineCombinedProps) {
  const router = useRouter()
  const [expanded, setExpanded] = React.useState(false)
  const [selectedStage, setSelectedStage] = React.useState<string | null>(null)

  const stages = [
    {
      id: "sources",
      icon: FileText,
      label: "Sources",
      count: stats.meetings,
      description: "Tài liệu nguồn",
      color: "#3b82f6",
      bgClass: "bg-blue-500/20",
      borderClass: "border-blue-500",
      path: "/meetings",
      details: {
        title: "Source Documents",
        items: history.slice(0, 5).map((h) => ({
          name: h.sourceTitle,
          date: h.date,
          status: "processed",
        })),
      },
    },
    {
      id: "extract",
      icon: Zap,
      label: "Extract",
      count: stats.extractions,
      description: "Extraction runs",
      color: "#f97316",
      bgClass: "bg-orange-500/20",
      borderClass: "border-orange-500",
      path: "/extractions",
      details: {
        title: "Extraction Runs",
        items: history.slice(0, 5).map((h) => ({
          name: h.runId.split("_").pop() || h.runId,
          date: h.date,
          status: h.status,
          count: h.totalEntities,
        })),
      },
    },
    {
      id: "review",
      icon: Eye,
      label: "Review",
      count: stats.pendingReview,
      description: stats.pendingReview > 0 ? "Cần review" : "Đã xử lý",
      color: stats.pendingReview > 0 ? "#eab308" : "#22c55e",
      bgClass: stats.pendingReview > 0 ? "bg-yellow-500/20" : "bg-green-500/20",
      borderClass: stats.pendingReview > 0 ? "border-yellow-500" : "border-green-500",
      path: "/review",
      isWarning: stats.pendingReview > 5,
      details: {
        title: "Review Queue",
        items: [],
      },
    },
    {
      id: "kg",
      icon: Database,
      label: "KG",
      count: stats.entities,
      description: `${Object.keys(stats.entityTypes).length} entity types`,
      color: "#22c55e",
      bgClass: "bg-green-500/20",
      borderClass: "border-green-500",
      path: "/entities/person",
      details: {
        title: "Knowledge Graph",
        items: Object.entries(stats.entityTypes)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 5)
          .map(([type, count]) => ({
            name: type,
            count,
            status: "active",
          })),
      },
    },
  ]

  const activeStage = selectedStage ? stages.find((s) => s.id === selectedStage) : null

  // Calculate throughput metrics
  const totalExtracted = history.reduce((sum, h) => sum + h.totalEntities, 0)
  const avgPerExtraction = stats.extractions > 0 ? Math.round(totalExtracted / stats.extractions) : 0
  const approvalRate = stats.entities + stats.pendingReview > 0
    ? Math.round((stats.entities / (stats.entities + stats.pendingReview)) * 100)
    : 0

  return (
    <Card className="bg-slate-900/50 border-slate-700">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <Layers className="h-5 w-5 text-purple-500" />
            Pipeline Overview & Detail
          </CardTitle>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setExpanded(!expanded)}
            className="text-slate-400 hover:text-white"
          >
            {expanded ? (
              <>
                <ChevronUp className="h-4 w-4 mr-1" />
                Thu gọn
              </>
            ) : (
              <>
                <ChevronDown className="h-4 w-4 mr-1" />
                Chi tiết
              </>
            )}
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {/* Compact Pipeline View */}
        <div className="flex items-center justify-between gap-2 mb-4">
          {stages.map((stage, idx) => (
            <React.Fragment key={stage.id}>
              <div
                className={`flex-1 p-3 rounded-lg border-2 ${stage.borderClass} ${stage.bgClass} cursor-pointer transition-all ${
                  selectedStage === stage.id ? "ring-2 ring-white/50 scale-105" : "hover:scale-102"
                }`}
                onClick={() => setSelectedStage(selectedStage === stage.id ? null : stage.id)}
              >
                <div className="flex items-center justify-between mb-1">
                  <stage.icon className="h-4 w-4" style={{ color: stage.color }} />
                  {stage.isWarning && (
                    <AlertCircle className="h-4 w-4 text-yellow-500 animate-pulse" />
                  )}
                </div>
                <div className="text-2xl font-bold text-white">{stage.count}</div>
                <div className="text-xs text-slate-400">{stage.label}</div>
              </div>
              {idx < stages.length - 1 && (
                <ArrowRight className="h-5 w-5 text-slate-600 flex-shrink-0" />
              )}
            </React.Fragment>
          ))}
        </div>

        {/* Stage Detail Panel */}
        {activeStage && (
          <div className="mb-4 p-4 rounded-lg bg-slate-800/50 border border-slate-700">
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-semibold text-white flex items-center gap-2">
                <activeStage.icon className="h-4 w-4" style={{ color: activeStage.color }} />
                {activeStage.details.title}
              </h4>
              <Button
                variant="outline"
                size="sm"
                onClick={() => router.push(activeStage.path)}
                className="text-xs"
              >
                Xem tất cả →
              </Button>
            </div>
            {activeStage.details.items.length > 0 ? (
              <div className="space-y-2">
                {activeStage.details.items.map((item: any, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-2 rounded bg-slate-700/50"
                  >
                    <div className="flex items-center gap-2">
                      {item.status === "processed" || item.status === "completed" ? (
                        <CheckCircle className="h-3 w-3 text-green-500" />
                      ) : item.status === "active" ? (
                        <div
                          className="h-3 w-3 rounded"
                          style={{ backgroundColor: activeStage.color }}
                        />
                      ) : (
                        <Clock className="h-3 w-3 text-slate-400" />
                      )}
                      <span className="text-sm text-slate-200 capitalize">{item.name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {item.count !== undefined && (
                        <Badge variant="outline" className="text-xs">
                          {item.count}
                        </Badge>
                      )}
                      {item.date && (
                        <span className="text-xs text-slate-500">{item.date}</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-sm text-slate-500 text-center py-4">
                {activeStage.id === "review" && stats.pendingReview === 0
                  ? "✓ Không có items pending"
                  : "Chưa có dữ liệu"}
              </div>
            )}
          </div>
        )}

        {/* Expanded Metrics */}
        {expanded && (
          <div className="space-y-4 pt-4 border-t border-slate-700">
            {/* Throughput Metrics */}
            <div className="grid grid-cols-3 gap-4">
              <div className="p-3 rounded-lg bg-slate-800/50 text-center">
                <div className="text-2xl font-bold text-blue-400">{totalExtracted}</div>
                <div className="text-xs text-slate-400">Total Extracted</div>
              </div>
              <div className="p-3 rounded-lg bg-slate-800/50 text-center">
                <div className="text-2xl font-bold text-orange-400">{avgPerExtraction}</div>
                <div className="text-xs text-slate-400">Avg per Run</div>
              </div>
              <div className="p-3 rounded-lg bg-slate-800/50 text-center">
                <div className="text-2xl font-bold text-green-400">{approvalRate}%</div>
                <div className="text-xs text-slate-400">Approval Rate</div>
              </div>
            </div>

            {/* Entity Type Distribution */}
            <div>
              <h4 className="text-sm font-semibold text-slate-300 mb-2 flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-purple-400" />
                Entity Type Distribution
              </h4>
              <div className="flex flex-wrap gap-2">
                {Object.entries(stats.entityTypes)
                  .sort((a, b) => b[1] - a[1])
                  .map(([type, count]) => (
                    <Badge
                      key={type}
                      variant="outline"
                      className="cursor-pointer hover:bg-slate-700"
                      onClick={() => router.push(`/entities/${type}`)}
                    >
                      <span className="capitalize">{type}</span>
                      <span className="ml-1 text-slate-400">({count})</span>
                    </Badge>
                  ))}
              </div>
            </div>

            {/* Recent Extractions Timeline */}
            {history.length > 0 && (
              <div>
                <h4 className="text-sm font-semibold text-slate-300 mb-2 flex items-center gap-2">
                  <Clock className="h-4 w-4 text-blue-400" />
                  Recent Extractions
                </h4>
                <div className="space-y-2">
                  {history.slice(0, 3).map((run) => (
                    <div
                      key={run.runId}
                      className="flex items-center justify-between p-2 rounded bg-slate-800/30"
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-1.5 rounded bg-orange-500/20">
                          <Zap className="h-3 w-3 text-orange-400" />
                        </div>
                        <div>
                          <div className="text-sm text-slate-200">{run.sourceTitle}</div>
                          <div className="text-xs text-slate-500">{run.date}</div>
                        </div>
                      </div>
                      <Badge variant="secondary" className="text-xs">
                        {run.totalEntities} entities
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Quick Actions */}
            <div className="flex gap-2 pt-2">
              <Button
                variant="outline"
                size="sm"
                className="flex-1"
                onClick={() => router.push("/extractions")}
              >
                <Zap className="h-4 w-4 mr-1" />
                New Extraction
              </Button>
              {stats.pendingReview > 0 && (
                <Button
                  variant="default"
                  size="sm"
                  className="flex-1 bg-yellow-600 hover:bg-yellow-700"
                  onClick={() => router.push("/review")}
                >
                  <Eye className="h-4 w-4 mr-1" />
                  Review ({stats.pendingReview})
                </Button>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
