"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { FileText, Zap, Eye, CheckCircle, ArrowRight, AlertTriangle } from "lucide-react"

interface PipelineDetailProps {
  stats: {
    meetings: number
    extractions: number
    entities: number
    pendingReview: number
    entityTypes: Record<string, number>
  }
  extractionCount?: number
}

export function PipelineDetail({ stats, extractionCount = 0 }: PipelineDetailProps) {
  const router = useRouter()

  // Calculate progress
  const totalProcessed = stats.entities
  const totalPending = stats.pendingReview
  const totalItems = totalProcessed + totalPending
  const progressPercent = totalItems > 0 ? Math.round((totalProcessed / totalItems) * 100) : 0

  // Determine bottleneck
  const hasBottleneck = stats.pendingReview > 5

  const stages = [
    {
      id: "sources",
      icon: FileText,
      label: "SOURCES",
      count: stats.meetings,
      subLabel: "documents",
      color: "#3b82f6",
      bgColor: "from-blue-900/50 to-blue-800/50",
      borderColor: "border-blue-500",
      path: "/meetings",
    },
    {
      id: "extract",
      icon: Zap,
      label: "EXTRACT",
      count: stats.extractions,
      subLabel: "runs",
      extraInfo: extractionCount > 0 ? `${extractionCount} entities` : undefined,
      color: "#f97316",
      bgColor: "from-orange-900/50 to-orange-800/50",
      borderColor: "border-orange-500",
      path: "/extractions",
    },
    {
      id: "review",
      icon: Eye,
      label: "REVIEW",
      count: stats.pendingReview,
      subLabel: "pending",
      extraInfo: stats.pendingReview > 0 ? "needs attention" : "all clear",
      color: stats.pendingReview > 0 ? "#eab308" : "#22c55e",
      bgColor: stats.pendingReview > 0 ? "from-yellow-900/50 to-yellow-800/50" : "from-green-900/50 to-green-800/50",
      borderColor: stats.pendingReview > 0 ? "border-yellow-500" : "border-green-500",
      isBottleneck: hasBottleneck,
      path: "/review",
    },
    {
      id: "kg",
      icon: CheckCircle,
      label: "KNOWLEDGE GRAPH",
      count: stats.entities,
      subLabel: "entities",
      extraInfo: Object.keys(stats.entityTypes).length + " types",
      color: "#22c55e",
      bgColor: "from-green-900/50 to-green-800/50",
      borderColor: "border-green-500",
      path: "/entities/person",
    },
  ]

  return (
    <Card className="bg-slate-900/50 border-slate-700">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg flex items-center gap-2">
          <Zap className="h-5 w-5 text-orange-500" />
          Pipeline Chi Tiết
        </CardTitle>
      </CardHeader>
      <CardContent>
        {/* Pipeline Stages */}
        <div className="flex items-center justify-between gap-2 mb-6">
          {stages.map((stage, idx) => (
            <React.Fragment key={stage.id}>
              {/* Stage Box */}
              <div
                className={`flex-1 rounded-xl border-2 ${stage.borderColor} bg-gradient-to-br ${stage.bgColor} p-4 cursor-pointer hover:scale-105 transition-transform relative`}
                onClick={() => router.push(stage.path)}
              >
                {stage.isBottleneck && (
                  <div className="absolute -top-2 -right-2">
                    <Badge variant="destructive" className="text-xs px-1">
                      <AlertTriangle className="h-3 w-3 mr-1" />
                      Bottleneck
                    </Badge>
                  </div>
                )}
                <div className="flex items-center gap-2 mb-2">
                  <stage.icon className="h-5 w-5" style={{ color: stage.color }} />
                  <span className="text-xs font-bold text-slate-300">{stage.label}</span>
                </div>
                <div className="text-3xl font-bold text-white">{stage.count}</div>
                <div className="text-xs text-slate-400">{stage.subLabel}</div>
                {stage.extraInfo && (
                  <div className="text-xs mt-1" style={{ color: stage.color }}>
                    {stage.extraInfo}
                  </div>
                )}
              </div>

              {/* Arrow */}
              {idx < stages.length - 1 && (
                <div className="flex-shrink-0">
                  <ArrowRight className="h-6 w-6 text-slate-500" />
                </div>
              )}
            </React.Fragment>
          ))}
        </div>

        {/* Progress Bar */}
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-slate-400">Overall Progress</span>
            <span className="text-white font-medium">{progressPercent}% Complete</span>
          </div>
          <div className="h-3 bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-green-500 to-emerald-400 rounded-full transition-all duration-500"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <div className="flex justify-between text-xs text-slate-500">
            <span>{totalProcessed} approved</span>
            <span>{totalPending} pending review</span>
          </div>
        </div>

        {/* Status Message */}
        {hasBottleneck && (
          <div className="mt-4 p-3 rounded-lg bg-yellow-500/10 border border-yellow-500/30">
            <div className="flex items-center gap-2 text-yellow-500 text-sm">
              <AlertTriangle className="h-4 w-4" />
              <span>
                <strong>{stats.pendingReview} items</strong> đang chờ review.
                <button
                  className="underline ml-1 hover:text-yellow-400"
                  onClick={() => router.push("/review")}
                >
                  Review ngay →
                </button>
              </span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
