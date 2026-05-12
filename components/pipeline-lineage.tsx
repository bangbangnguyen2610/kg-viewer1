"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
// Using simple div instead of ScrollArea to avoid ref conflicts
import { Button } from "@/components/ui/button"
import {
  FileText,
  Zap,
  Eye,
  Database,
  X,
  ChevronRight,
  CheckCircle,
  Clock,
  ArrowRight,
  Bot,
  User,
  FileInput,
} from "lucide-react"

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
}

interface ReviewItem {
  filename: string
  path: string
  frontmatter: {
    name: string
    type: string
    confidence: number
    source_run?: string
    source_meeting?: string
  }
}

interface KGEntity {
  name: string
  type: string
  sourceRun?: string
  sourceMeeting?: string
  sourceRuns?: string[]
  sourceMeetings?: string[]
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
    created_at?: string
    verified?: boolean
  }
}

interface PipelineLineageProps {
  history: ExtractionHistory[]
  reviewItems?: ReviewItem[]
  approvedEntities?: ApprovedEntity[]
  stats: {
    meetings: number
    extractions: number
    entities: number
    pendingReview: number
    entityTypes: Record<string, number>
  }
}

type SelectedItem = {
  column: "source" | "extract" | "review" | "kg"
  id: string
  data: any
} | null

export function PipelineLineage({ history, reviewItems = [], approvedEntities = [], stats }: PipelineLineageProps) {
  const router = useRouter()
  const [selectedItem, setSelectedItem] = React.useState<SelectedItem>(null)
  const containerRef = React.useRef<HTMLDivElement>(null)
  const itemRefs = React.useRef<Record<string, HTMLDivElement | null>>({})
  const [lines, setLines] = React.useState<Array<{ x1: number; y1: number; x2: number; y2: number }>>([])

  // Build data structures from history
  const sources = React.useMemo(() => {
    const sourceMap = new Map<string, { id: string; title: string; runs: string[] }>()
    history.forEach((run) => {
      if (!sourceMap.has(run.sourceMeeting)) {
        sourceMap.set(run.sourceMeeting, {
          id: run.sourceMeeting,
          title: run.sourceTitle,
          runs: [],
        })
      }
      sourceMap.get(run.sourceMeeting)!.runs.push(run.runId)
    })
    return Array.from(sourceMap.values())
  }, [history])

  const extractions = React.useMemo(() => {
    return history.map((run) => ({
      id: run.runId,
      date: run.date,
      sourceMeeting: run.sourceMeeting,
      sourceTitle: run.sourceTitle,
      entities: run.entitiesExtracted,
      totalEntities: run.totalEntities,
      status: run.status,
    }))
  }, [history])

  // Use ACTUAL approved entities from vault (not derived from history)
  // Support both single and multiple sources (for merged entities)
  const kgEntities = React.useMemo(() => {
    return approvedEntities.map((entity) => {
      const fm = entity.frontmatter || {}

      // Handle arrays (merged entities) or single values (backward compatible)
      const sourceRuns: string[] = fm.source_runs && Array.isArray(fm.source_runs)
        ? fm.source_runs
        : fm.source_run
        ? [fm.source_run]
        : []

      const sourceMeetings: string[] = fm.source_meetings && Array.isArray(fm.source_meetings)
        ? fm.source_meetings
        : fm.source_meeting
        ? [fm.source_meeting]
        : []

      return {
        name: fm.name || entity.filename.replace('.md', ''),
        type: fm.type || 'unknown',
        sourceRuns,
        sourceMeetings,
        mergedFrom: fm.merged_from,  // track merge history
        createdAt: fm.created_at,
        verified: fm.verified,
      }
    })
  }, [approvedEntities])

  // Get related items based on selection
  const getRelatedItems = React.useCallback(() => {
    if (!selectedItem) return { sources: [], extractions: [], reviews: [], entities: [] }

    const related = {
      sources: new Set<string>(),
      extractions: new Set<string>(),
      reviews: new Set<string>(),
      entities: new Set<string>(),
    }

    switch (selectedItem.column) {
      case "source": {
        const sourceId = selectedItem.id
        related.sources.add(sourceId)

        extractions.forEach((run) => {
          if (run.sourceMeeting === sourceId) {
            related.extractions.add(run.id)
            run.entities.forEach((e) => {
              related.entities.add(`${e.type}-${e.name}`)
            })
          }
        })

        reviewItems.forEach((item) => {
          if (item.frontmatter?.source_meeting === sourceId) {
            related.reviews.add(item.filename)
          }
        })
        break
      }

      case "extract": {
        const runId = selectedItem.id
        const run = extractions.find((r) => r.id === runId)
        if (run) {
          related.extractions.add(runId)
          related.sources.add(run.sourceMeeting)
          run.entities.forEach((e) => {
            related.entities.add(`${e.type}-${e.name}`)
          })
        }

        reviewItems.forEach((item) => {
          if (item.frontmatter?.source_run === runId) {
            related.reviews.add(item.filename)
          }
        })
        break
      }

      case "review": {
        const item = reviewItems.find((r) => r.filename === selectedItem.id)
        if (item) {
          related.reviews.add(item.filename)
          if (item.frontmatter?.source_run) {
            related.extractions.add(item.frontmatter.source_run)
            const run = extractions.find((r) => r.id === item.frontmatter?.source_run)
            if (run) {
              related.sources.add(run.sourceMeeting)
            }
          }
        }
        break
      }

      case "kg": {
        const entityKey = selectedItem.id
        const entity = kgEntities.find((e) => `${e.type}-${e.name}` === entityKey)
        if (entity) {
          related.entities.add(entityKey)
          entity.sourceRuns?.forEach((runId) => {
            related.extractions.add(runId)
            const run = extractions.find((r) => r.id === runId)
            if (run) {
              related.sources.add(run.sourceMeeting)
            }
          })
        }
        break
      }
    }

    return {
      sources: Array.from(related.sources),
      extractions: Array.from(related.extractions),
      reviews: Array.from(related.reviews),
      entities: Array.from(related.entities),
    }
  }, [selectedItem, extractions, reviewItems, kgEntities])

  const relatedItems = getRelatedItems()

  // Calculate connecting lines
  React.useEffect(() => {
    if (!selectedItem || !containerRef.current) {
      setLines([])
      return
    }

    const calculateLines = () => {
      const newLines: Array<{ x1: number; y1: number; x2: number; y2: number }> = []
      const containerRect = containerRef.current?.getBoundingClientRect()
      if (!containerRect) return

      // Get positions of related items and draw lines
      // Source → Extract lines
      relatedItems.sources.forEach((sourceId) => {
        const sourceEl = itemRefs.current[`source-${sourceId}`]
        if (!sourceEl) return

        relatedItems.extractions.forEach((extractId) => {
          const extractEl = itemRefs.current[`extract-${extractId}`]
          if (!extractEl) return

          const sourceRect = sourceEl.getBoundingClientRect()
          const extractRect = extractEl.getBoundingClientRect()

          newLines.push({
            x1: sourceRect.right - containerRect.left,
            y1: sourceRect.top + sourceRect.height / 2 - containerRect.top,
            x2: extractRect.left - containerRect.left,
            y2: extractRect.top + extractRect.height / 2 - containerRect.top,
          })
        })
      })

      // Extract → KG lines (or Extract → Review)
      relatedItems.extractions.forEach((extractId) => {
        const extractEl = itemRefs.current[`extract-${extractId}`]
        if (!extractEl) return

        // To Review
        relatedItems.reviews.forEach((reviewId) => {
          const reviewEl = itemRefs.current[`review-${reviewId}`]
          if (!reviewEl) return

          const extractRect = extractEl.getBoundingClientRect()
          const reviewRect = reviewEl.getBoundingClientRect()

          newLines.push({
            x1: extractRect.right - containerRect.left,
            y1: extractRect.top + extractRect.height / 2 - containerRect.top,
            x2: reviewRect.left - containerRect.left,
            y2: reviewRect.top + reviewRect.height / 2 - containerRect.top,
          })
        })

        // To KG (only first 10 to avoid too many lines)
        relatedItems.entities.slice(0, 10).forEach((entityKey) => {
          const entityEl = itemRefs.current[`kg-${entityKey}`]
          if (!entityEl) return

          const extractRect = extractEl.getBoundingClientRect()
          const entityRect = entityEl.getBoundingClientRect()

          // Skip if review column has items (draw through review instead)
          if (relatedItems.reviews.length === 0) {
            newLines.push({
              x1: extractRect.right - containerRect.left,
              y1: extractRect.top + extractRect.height / 2 - containerRect.top,
              x2: entityRect.left - containerRect.left,
              y2: entityRect.top + entityRect.height / 2 - containerRect.top,
            })
          }
        })
      })

      // Review → KG lines
      relatedItems.reviews.forEach((reviewId) => {
        const reviewEl = itemRefs.current[`review-${reviewId}`]
        if (!reviewEl) return

        relatedItems.entities.slice(0, 5).forEach((entityKey) => {
          const entityEl = itemRefs.current[`kg-${entityKey}`]
          if (!entityEl) return

          const reviewRect = reviewEl.getBoundingClientRect()
          const entityRect = entityEl.getBoundingClientRect()

          newLines.push({
            x1: reviewRect.right - containerRect.left,
            y1: reviewRect.top + reviewRect.height / 2 - containerRect.top,
            x2: entityRect.left - containerRect.left,
            y2: entityRect.top + entityRect.height / 2 - containerRect.top,
          })
        })
      })

      setLines(newLines)
    }

    // Small delay to ensure DOM is updated
    const timer = setTimeout(calculateLines, 100)
    return () => clearTimeout(timer)
  }, [selectedItem, relatedItems])

  const isHighlighted = (column: string, id: string) => {
    if (!selectedItem) return true // All visible when nothing selected
    switch (column) {
      case "source":
        return relatedItems.sources.includes(id)
      case "extract":
        return relatedItems.extractions.includes(id)
      case "review":
        return relatedItems.reviews.includes(id)
      case "kg":
        return relatedItems.entities.includes(id)
      default:
        return false
    }
  }

  const isSelected = (column: string, id: string) => {
    return selectedItem?.column === column && selectedItem?.id === id
  }

  const handleItemClick = (column: "source" | "extract" | "review" | "kg", id: string, data: any) => {
    if (selectedItem?.column === column && selectedItem?.id === id) {
      setSelectedItem(null)
    } else {
      setSelectedItem({ column, id, data })
    }
  }

  // No callback ref needed - use inline ref assignment

  return (
    <Card className="bg-white border-slate-200 shadow-sm">
      <CardHeader className="pb-2 border-b border-slate-100">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2 text-slate-800">
            <Database className="h-5 w-5 text-slate-600" />
            Pipeline Lineage Tracker
          </CardTitle>
          {selectedItem && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSelectedItem(null)}
              className="text-slate-500 hover:text-slate-800"
            >
              <X className="h-4 w-4 mr-1" />
              Clear
            </Button>
          )}
        </div>
        <p className="text-xs text-slate-500">
          Click vào item để xem đường đi (lineage)
        </p>
      </CardHeader>
      <CardContent className="pt-4">
        {/* Column Headers with Actor Indicators */}
        <div className="grid grid-cols-4 gap-8 mb-3">
          {/* Sources - Input Data */}
          <div className="rounded-lg bg-slate-100 border-b-2 border-slate-400 overflow-hidden">
            <div className="flex items-center gap-2 p-2">
              <FileInput className="h-4 w-4 text-slate-600" />
              <span className="text-sm font-semibold text-slate-700">SOURCES</span>
              <Badge variant="outline" className="ml-auto text-xs bg-white">
                {sources.length}
              </Badge>
            </div>
            <div className="px-2 pb-1.5 flex items-center gap-1 text-[10px] text-slate-500">
              <FileText className="h-3 w-3" />
              <span>Input data</span>
            </div>
          </div>

          {/* Extract - Agent/AI Automated */}
          <div className="rounded-lg bg-blue-50 border-b-2 border-blue-400 overflow-hidden">
            <div className="flex items-center gap-2 p-2">
              <Zap className="h-4 w-4 text-blue-600" />
              <span className="text-sm font-semibold text-slate-700">EXTRACT</span>
              <Badge variant="outline" className="ml-auto text-xs bg-white">
                {extractions.length}
              </Badge>
            </div>
            <div className="px-2 pb-1.5 flex items-center gap-1 text-[10px] text-blue-600 font-medium">
              <Bot className="h-3 w-3" />
              <span>Agent tự động</span>
            </div>
          </div>

          {/* Review - Human Required */}
          <div className="rounded-lg bg-orange-50 border-b-2 border-orange-400 overflow-hidden">
            <div className="flex items-center gap-2 p-2">
              <Eye className="h-4 w-4 text-orange-500" />
              <span className="text-sm font-semibold text-slate-700">REVIEW</span>
              <Badge variant="outline" className={`ml-auto text-xs ${
                reviewItems.length > 0
                  ? "bg-orange-100 text-orange-700 border-orange-300"
                  : "bg-green-50 text-green-700 border-green-200"
              }`}>
                {reviewItems.length > 0 ? `${reviewItems.length} pending` : 'clear'}
              </Badge>
            </div>
            <div className="px-2 pb-1.5 flex items-center gap-1 text-[10px] text-orange-600 font-medium">
              <User className="h-3 w-3" />
              <span>Con người duyệt</span>
            </div>
          </div>

          {/* KG - Final Storage */}
          <div className="rounded-lg bg-green-50 border-b-2 border-green-500 overflow-hidden">
            <div className="flex items-center gap-2 p-2">
              <Database className="h-4 w-4 text-green-600" />
              <span className="text-sm font-semibold text-slate-700">KNOWLEDGE GRAPH</span>
              <Badge variant="outline" className="ml-auto text-xs bg-green-100 text-green-700 border-green-300">
                {kgEntities.length}
              </Badge>
            </div>
            <div className="px-2 pb-1.5 flex items-center gap-1 text-[10px] text-green-600 font-medium">
              <CheckCircle className="h-3 w-3" />
              <span>Đã duyệt & lưu trữ</span>
            </div>
          </div>
        </div>

        {/* Column Content with SVG overlay for lines */}
        <div className="relative" ref={containerRef}>
          {/* SVG Lines Layer - behind columns */}
          <svg
            className="absolute inset-0 w-full h-full pointer-events-none"
            style={{ overflow: "visible", zIndex: 0 }}
          >
            {lines.map((line, idx) => (
              <path
                key={idx}
                d={`M ${line.x1} ${line.y1} C ${line.x1 + 80} ${line.y1}, ${line.x2 - 80} ${line.y2}, ${line.x2} ${line.y2}`}
                fill="none"
                stroke="#94a3b8"
                strokeWidth="2"
                strokeOpacity="0.6"
                strokeDasharray="4 2"
              />
            ))}
          </svg>

          <div className="grid grid-cols-4 gap-8 relative z-10">
            {/* Sources Column */}
            <div className="min-h-[200px] max-h-[500px] rounded-lg bg-slate-50/95 p-2 overflow-y-auto shadow-sm">
              <div className="space-y-1.5">
                {sources.map((source) => (
                  <div
                    key={source.id}
                    ref={(el) => { itemRefs.current[`source-${source.id}`] = el }}
                    onClick={() => handleItemClick("source", source.id, source)}
                    className={`p-2.5 rounded-lg cursor-pointer transition-all duration-200 text-xs border ${
                      isSelected("source", source.id)
                        ? "bg-slate-800 text-white border-slate-800 shadow-md"
                        : isHighlighted("source", source.id)
                        ? "bg-white border-slate-300 text-slate-800 hover:border-slate-400 shadow-sm"
                        : "bg-slate-100 border-transparent text-slate-300 opacity-20"
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <FileText className={`h-3.5 w-3.5 flex-shrink-0 ${
                        isSelected("source", source.id) ? "text-white" : "text-slate-500"
                      }`} />
                      <span className="truncate font-medium">{source.title}</span>
                    </div>
                    <div className={`text-[10px] mt-1 ${
                      isSelected("source", source.id) ? "text-slate-300" : "text-slate-400"
                    }`}>
                      {source.runs.length} run(s)
                    </div>
                  </div>
                ))}
                {sources.length === 0 && (
                  <div className="text-xs text-slate-400 text-center py-4">No sources</div>
                )}
              </div>
            </div>

            {/* Extractions Column */}
            <div className="min-h-[200px] max-h-[500px] rounded-lg bg-slate-50/95 p-2 overflow-y-auto shadow-sm">
              <div className="space-y-1.5">
                {extractions.map((run) => (
                  <div
                    key={run.id}
                    ref={(el) => { itemRefs.current[`extract-${run.id}`] = el }}
                    onClick={() => handleItemClick("extract", run.id, run)}
                    className={`p-2.5 rounded-lg cursor-pointer transition-all duration-200 text-xs border ${
                      isSelected("extract", run.id)
                        ? "bg-slate-800 text-white border-slate-800 shadow-md"
                        : isHighlighted("extract", run.id)
                        ? "bg-white border-slate-300 text-slate-800 hover:border-slate-400 shadow-sm"
                        : "bg-slate-100 border-transparent text-slate-300 opacity-20"
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <Zap className={`h-3.5 w-3.5 flex-shrink-0 ${
                        isSelected("extract", run.id) ? "text-white" : "text-slate-500"
                      }`} />
                      <span className="truncate font-medium">
                        {run.id.split("_").pop() || run.id}
                      </span>
                    </div>
                    <div className={`text-[10px] mt-1 ${
                      isSelected("extract", run.id) ? "text-slate-300" : "text-slate-400"
                    }`}>
                      {run.date} • {run.totalEntities} entities
                    </div>
                  </div>
                ))}
                {extractions.length === 0 && (
                  <div className="text-xs text-slate-400 text-center py-4">No extractions</div>
                )}
              </div>
            </div>

            {/* Review Column */}
            <div className="min-h-[200px] max-h-[500px] rounded-lg bg-slate-50/95 p-2 overflow-y-auto shadow-sm">
              <div className="space-y-1.5">
                {reviewItems.map((item) => (
                  <div
                    key={item.filename}
                    ref={(el) => { itemRefs.current[`review-${item.filename}`] = el }}
                    onClick={() => handleItemClick("review", item.filename, item)}
                    className={`p-2.5 rounded-lg cursor-pointer transition-all duration-200 text-xs border ${
                      isSelected("review", item.filename)
                        ? "bg-slate-800 text-white border-slate-800 shadow-md"
                        : isHighlighted("review", item.filename)
                        ? "bg-white border-slate-300 text-slate-800 hover:border-slate-400 shadow-sm"
                        : "bg-slate-100 border-transparent text-slate-300 opacity-20"
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <Clock className={`h-3.5 w-3.5 flex-shrink-0 ${
                        isSelected("review", item.filename) ? "text-white" : "text-slate-500"
                      }`} />
                      <span className="truncate font-medium">
                        {item.frontmatter?.name || item.filename}
                      </span>
                    </div>
                    <div className={`text-[10px] mt-1 capitalize ${
                      isSelected("review", item.filename) ? "text-slate-300" : "text-slate-400"
                    }`}>
                      {item.frontmatter?.type} • {(item.frontmatter?.confidence * 100).toFixed(0)}%
                    </div>
                  </div>
                ))}
                {reviewItems.length === 0 && (
                  <div className="flex flex-col items-center justify-center py-8 text-slate-400">
                    <CheckCircle className="h-6 w-6 text-slate-300 mb-1" />
                    <span className="text-xs">All clear!</span>
                  </div>
                )}
              </div>
            </div>

            {/* KG Entities Column - Enhanced with status and details */}
            <div className="min-h-[200px] max-h-[500px] rounded-lg bg-slate-50/95 p-2 overflow-y-auto shadow-sm">
              <div className="space-y-1.5">
                {kgEntities.slice(0, 50).map((entity) => {
                  const entityKey = `${entity.type}-${entity.name}`
                  const sourceCount = entity.sourceRuns?.length || 0
                  const meetingCount = entity.sourceMeetings?.length || 0
                  const isMerged = sourceCount > 1 || meetingCount > 1
                  return (
                    <div
                      key={entityKey}
                      ref={(el) => { itemRefs.current[`kg-${entityKey}`] = el }}
                      onClick={() => handleItemClick("kg", entityKey, entity)}
                      className={`p-2.5 rounded-lg cursor-pointer transition-all duration-200 text-xs border ${
                        isSelected("kg", entityKey)
                          ? "bg-slate-800 text-white border-slate-800 shadow-md"
                          : isHighlighted("kg", entityKey)
                          ? "bg-white border-slate-300 text-slate-800 hover:border-slate-400 shadow-sm"
                          : "bg-slate-100 border-transparent text-slate-300 opacity-20"
                      }`}
                    >
                      {/* Entity Name & Status */}
                      <div className="flex items-center gap-1.5">
                        <CheckCircle className={`h-3.5 w-3.5 flex-shrink-0 ${
                          isSelected("kg", entityKey)
                            ? "text-green-300"
                            : isHighlighted("kg", entityKey)
                            ? "text-green-500"
                            : "text-slate-300"
                        }`} />
                        <span className="truncate font-medium flex-1">{entity.name}</span>
                        <Badge variant="outline" className={`text-[9px] px-1.5 py-0 h-4 ${
                          isSelected("kg", entityKey)
                            ? "border-slate-500 text-slate-300"
                            : "border-slate-300 text-slate-500"
                        }`}>
                          {entity.type}
                        </Badge>
                      </div>
                      {/* Lineage Details */}
                      <div className={`flex items-center gap-2 text-[10px] mt-1.5 ${
                        isSelected("kg", entityKey) ? "text-slate-300" : "text-slate-400"
                      }`}>
                        <span className="flex items-center gap-0.5">
                          <ArrowRight className="h-2.5 w-2.5" />
                          {sourceCount} run{sourceCount !== 1 ? 's' : ''}
                        </span>
                        <span className="flex items-center gap-0.5">
                          <FileText className="h-2.5 w-2.5" />
                          {meetingCount} src
                        </span>
                        {/* Show Merged badge if entity has multiple sources */}
                        {isMerged ? (
                          <span className={`ml-auto px-1.5 py-0.5 rounded text-[9px] font-medium ${
                            isSelected("kg", entityKey)
                              ? "bg-purple-700 text-purple-200"
                              : isHighlighted("kg", entityKey)
                              ? "bg-purple-100 text-purple-700"
                              : "bg-slate-200 text-slate-400"
                          }`}>
                            Merged
                          </span>
                        ) : (
                          <span className={`ml-auto px-1.5 py-0.5 rounded text-[9px] font-medium ${
                            isSelected("kg", entityKey)
                              ? "bg-green-700 text-green-200"
                              : isHighlighted("kg", entityKey)
                              ? "bg-green-100 text-green-700"
                              : "bg-slate-200 text-slate-400"
                          }`}>
                            Stored
                          </span>
                        )}
                      </div>
                    </div>
                  )
                })}
                {kgEntities.length === 0 && (
                  <div className="text-xs text-slate-400 text-center py-4">No entities</div>
                )}
                {kgEntities.length > 50 && (
                  <div className="text-xs text-slate-400 text-center py-2">
                    +{kgEntities.length - 50} more...
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Selected Item Detail Panel */}
        {selectedItem && (
          <div className="mt-4 p-4 rounded-lg bg-slate-50 border border-slate-200">
            <h4 className="font-semibold text-slate-800 mb-3 flex items-center gap-2 text-sm">
              <ChevronRight className="h-4 w-4 text-slate-500" />
              Lineage Path
            </h4>

            <div className="flex items-center gap-2 flex-wrap">
              {/* Source */}
              {relatedItems.sources.map((sourceId) => {
                const source = sources.find((s) => s.id === sourceId)
                return (
                  <div
                    key={sourceId}
                    className={`px-3 py-2 rounded-lg border ${
                      selectedItem.column === "source" && selectedItem.id === sourceId
                        ? "bg-slate-800 text-white border-slate-800"
                        : "bg-white border-slate-300 text-slate-700"
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs">
                      <FileText className="h-3 w-3" />
                      <span className="font-medium">{source?.title || sourceId}</span>
                    </div>
                  </div>
                )
              })}

              {relatedItems.sources.length > 0 && relatedItems.extractions.length > 0 && (
                <ArrowRight className="h-4 w-4 text-slate-400" />
              )}

              {/* Extraction */}
              {relatedItems.extractions.map((runId) => {
                const run = extractions.find((r) => r.id === runId)
                return (
                  <div
                    key={runId}
                    className={`px-3 py-2 rounded-lg border ${
                      selectedItem.column === "extract" && selectedItem.id === runId
                        ? "bg-slate-800 text-white border-slate-800"
                        : "bg-white border-slate-300 text-slate-700"
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs">
                      <Zap className="h-3 w-3" />
                      <span className="font-medium">
                        {runId.split("_").pop() || runId}
                      </span>
                    </div>
                    {run && (
                      <div className="text-[10px] mt-0.5 opacity-70">
                        {run.totalEntities} entities
                      </div>
                    )}
                  </div>
                )
              })}

              {relatedItems.extractions.length > 0 &&
                (relatedItems.reviews.length > 0 || relatedItems.entities.length > 0) && (
                  <ArrowRight className="h-4 w-4 text-slate-400" />
                )}

              {/* Review (if any) */}
              {relatedItems.reviews.map((filename) => {
                const item = reviewItems.find((r) => r.filename === filename)
                return (
                  <div
                    key={filename}
                    className={`px-3 py-2 rounded-lg border ${
                      selectedItem.column === "review" && selectedItem.id === filename
                        ? "bg-slate-800 text-white border-slate-800"
                        : "bg-white border-slate-300 text-slate-700"
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs">
                      <Clock className="h-3 w-3" />
                      <span className="font-medium">
                        {item?.frontmatter?.name || filename}
                      </span>
                    </div>
                    <div className="text-[10px] mt-0.5 opacity-70">
                      Pending
                    </div>
                  </div>
                )
              })}

              {relatedItems.reviews.length > 0 && relatedItems.entities.length > 0 && (
                <ArrowRight className="h-4 w-4 text-slate-400" />
              )}

              {/* KG Entities */}
              {relatedItems.entities.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {relatedItems.entities.slice(0, 8).map((entityKey) => {
                    const entity = kgEntities.find((e) => `${e.type}-${e.name}` === entityKey)
                    return (
                      <div
                        key={entityKey}
                        className={`px-2 py-1 rounded text-xs border ${
                          selectedItem.column === "kg" && selectedItem.id === entityKey
                            ? "bg-slate-800 text-white border-slate-800"
                            : "bg-white border-slate-300 text-slate-700"
                        }`}
                      >
                        <span className="font-medium">{entity?.name}</span>
                      </div>
                    )
                  })}
                  {relatedItems.entities.length > 8 && (
                    <span className="text-xs text-slate-500 self-center px-2">
                      +{relatedItems.entities.length - 8} more
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Quick Actions */}
            <div className="flex gap-2 mt-4 pt-3 border-t border-slate-200">
              {selectedItem.column === "source" && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => router.push("/meetings")}
                  className="text-xs"
                >
                  View Meeting
                </Button>
              )}
              {selectedItem.column === "extract" && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => router.push("/extractions")}
                  className="text-xs"
                >
                  View Extraction
                </Button>
              )}
              {selectedItem.column === "review" && (
                <Button
                  size="sm"
                  onClick={() => router.push("/review")}
                  className="text-xs"
                >
                  Go to Review
                </Button>
              )}
              {selectedItem.column === "kg" && selectedItem.data?.type && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => router.push(`/entities/${selectedItem.data.type}`)}
                  className="text-xs"
                >
                  View Entity
                </Button>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
