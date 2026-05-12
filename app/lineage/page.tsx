"use client"

import * as React from "react"
import { PipelineLineage } from "@/components/pipeline-lineage"
import { WorkflowDetails } from "@/components/workflow-details"
import { WorkflowRunner } from "@/components/workflow-runner"

interface ExtractionHistory {
  runId: string
  date: string
  sourceMeeting: string
  sourceTitle: string
  model: string
  status: string
  entitiesExtracted: Array<{
    type: string
    name: string
    confidence: number
  }>
  totalEntities: number
}

interface ApprovedEntity {
  filename: string
  path: string
  frontmatter: {
    name: string
    type: string
    source_run?: string
    source_meeting?: string
    source_runs?: string[]
    source_meetings?: string[]
    merged_from?: string[]
    verified?: boolean
    created_at?: string
  }
}

interface Meeting {
  path: string
  relativePath: string
  filename: string
  frontmatter: {
    title?: string
    date?: string
    participants?: string[]
  }
}

export default function LineagePage() {
  const [stats, setStats] = React.useState({
    meetings: 0,
    extractions: 0,
    entities: 0,
    pendingReview: 0,
    entityTypes: {},
  })
  const [history, setHistory] = React.useState<ExtractionHistory[]>([])
  const [reviewItems, setReviewItems] = React.useState<any[]>([])
  const [approvedEntities, setApprovedEntities] = React.useState<ApprovedEntity[]>([])
  const [meetings, setMeetings] = React.useState<Meeting[]>([])
  const [loading, setLoading] = React.useState(true)

  const refreshData = React.useCallback(() => {
    Promise.all([
      fetch("/api/vault/stats").then((r) => r.json()),
      fetch("/api/vault/history").then((r) => r.json()),
      fetch("/api/vault/review").then((r) => r.json()),
      fetch("/api/vault/entities").then((r) => r.json()),
      fetch("/api/vault/meetings").then((r) => r.json()),
    ])
      .then(([statsData, historyData, reviewData, entitiesData, meetingsData]) => {
        setStats(statsData)
        setHistory(Array.isArray(historyData) ? historyData : [])
        setReviewItems(reviewData)
        setApprovedEntities(Array.isArray(entitiesData) ? entitiesData : [])
        setMeetings(Array.isArray(meetingsData) ? meetingsData : [])
      })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  React.useEffect(() => {
    refreshData()
  }, [refreshData])

  const handleWorkflowComplete = React.useCallback(() => {
    // Refresh data after workflow completes
    setTimeout(() => refreshData(), 1000)
  }, [refreshData])

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Pipeline Lineage</h1>
        <p className="text-muted-foreground">
          Trace data flow từ Source → Extract → Review → Knowledge Graph
        </p>
      </div>

      <PipelineLineage
        stats={stats}
        history={history}
        reviewItems={reviewItems}
        approvedEntities={approvedEntities}
      />

      {/* Workflow Runner - Run extraction */}
      <WorkflowRunner
        meetings={meetings}
        onComplete={handleWorkflowComplete}
        className="mt-6"
      />

      {/* Workflow Details - Step by step guide */}
      <WorkflowDetails className="mt-6" />
    </div>
  )
}
