"use client"

import * as React from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { TrendingUp } from "lucide-react"

interface SankeyFlowProps {
  stats: {
    meetings: number
    extractions: number
    entities: number
    pendingReview: number
    entityTypes: Record<string, number>
  }
}

export function SankeyFlow({ stats }: SankeyFlowProps) {
  // Calculate flow values
  const sourceTotal = stats.meetings
  const extractionTotal = stats.extractions
  const reviewTotal = stats.pendingReview
  const kgTotal = stats.entities

  // Normalize for visual display (max height = 100)
  const maxValue = Math.max(sourceTotal, extractionTotal, reviewTotal + kgTotal, kgTotal, 1)
  const normalize = (value: number) => Math.max(20, (value / maxValue) * 100)

  // Get top entity types for breakdown
  const topTypes = Object.entries(stats.entityTypes)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)

  const typeColors: Record<string, string> = {
    person: "#3b82f6",
    brand: "#8b5cf6",
    product: "#10b981",
    competitor: "#f97316",
    showroom: "#06b6d4",
    issue: "#ef4444",
    task: "#84cc16",
    decision: "#ec4899",
    category: "#6366f1",
    channel: "#14b8a6",
    kpi: "#f472b6",
  }

  return (
    <Card className="bg-slate-900/50 border-slate-700">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-emerald-500" />
          Sankey Flow Diagram
        </CardTitle>
      </CardHeader>
      <CardContent>
        <svg viewBox="0 0 800 300" className="w-full h-[300px]">
          {/* Background */}
          <defs>
            {/* Gradient for Source → Extract */}
            <linearGradient id="grad1" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#f97316" stopOpacity="0.8" />
            </linearGradient>
            {/* Gradient for Extract → Review */}
            <linearGradient id="grad2" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#f97316" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#eab308" stopOpacity="0.8" />
            </linearGradient>
            {/* Gradient for Review → KG */}
            <linearGradient id="grad3" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#eab308" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#22c55e" stopOpacity="0.8" />
            </linearGradient>
            {/* Gradient for Extract → KG (direct) */}
            <linearGradient id="grad4" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#f97316" stopOpacity="0.6" />
              <stop offset="100%" stopColor="#22c55e" stopOpacity="0.6" />
            </linearGradient>
            {/* Glow filter */}
            <filter id="glow">
              <feGaussianBlur stdDeviation="2" result="coloredBlur" />
              <feMerge>
                <feMergeNode in="coloredBlur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Node positions */}
          {/* Source: x=50, Extract: x=250, Review: x=450, KG: x=650 */}

          {/* Flow: Source → Extract */}
          <path
            d={`M 80 150
                C 165 150, 165 150, 250 150`}
            fill="none"
            stroke="url(#grad1)"
            strokeWidth={normalize(sourceTotal)}
            strokeLinecap="round"
            opacity="0.7"
          />

          {/* Flow: Extract → Review (pending items) */}
          {reviewTotal > 0 && (
            <path
              d={`M 280 150
                  C 365 150, 365 120, 450 120`}
              fill="none"
              stroke="url(#grad2)"
              strokeWidth={normalize(reviewTotal)}
              strokeLinecap="round"
              opacity="0.7"
            />
          )}

          {/* Flow: Extract → KG (approved items, bypassing review) */}
          <path
            d={`M 280 150
                C 400 150, 500 180, 620 180`}
            fill="none"
            stroke="url(#grad4)"
            strokeWidth={Math.max(10, normalize(kgTotal) * 0.6)}
            strokeLinecap="round"
            opacity="0.5"
          />

          {/* Flow: Review → KG */}
          {reviewTotal > 0 && (
            <path
              d={`M 480 120
                  C 550 120, 550 180, 620 180`}
              fill="none"
              stroke="url(#grad3)"
              strokeWidth={normalize(reviewTotal)}
              strokeLinecap="round"
              opacity="0.7"
            />
          )}

          {/* Node: Sources */}
          <g transform="translate(30, 110)">
            <rect
              x="0"
              y="0"
              width="50"
              height="80"
              rx="8"
              fill="#1e3a5f"
              stroke="#3b82f6"
              strokeWidth="3"
              filter="url(#glow)"
            />
            <text x="25" y="30" textAnchor="middle" fill="#60a5fa" fontSize="10" fontWeight="bold">
              SOURCES
            </text>
            <text x="25" y="55" textAnchor="middle" fill="white" fontSize="18" fontWeight="bold">
              {sourceTotal}
            </text>
            <text x="25" y="70" textAnchor="middle" fill="#94a3b8" fontSize="9">
              docs
            </text>
          </g>

          {/* Node: Extract */}
          <g transform="translate(230, 110)">
            <rect
              x="0"
              y="0"
              width="50"
              height="80"
              rx="8"
              fill="#7c2d12"
              stroke="#f97316"
              strokeWidth="3"
              filter="url(#glow)"
            />
            <text x="25" y="30" textAnchor="middle" fill="#fdba74" fontSize="10" fontWeight="bold">
              EXTRACT
            </text>
            <text x="25" y="55" textAnchor="middle" fill="white" fontSize="18" fontWeight="bold">
              {extractionTotal}
            </text>
            <text x="25" y="70" textAnchor="middle" fill="#94a3b8" fontSize="9">
              runs
            </text>
          </g>

          {/* Node: Review */}
          <g transform="translate(430, 80)">
            <rect
              x="0"
              y="0"
              width="50"
              height="80"
              rx="8"
              fill={reviewTotal > 0 ? "#854d0e" : "#14532d"}
              stroke={reviewTotal > 0 ? "#eab308" : "#22c55e"}
              strokeWidth="3"
              filter="url(#glow)"
            />
            <text x="25" y="30" textAnchor="middle" fill={reviewTotal > 0 ? "#fde047" : "#86efac"} fontSize="10" fontWeight="bold">
              REVIEW
            </text>
            <text x="25" y="55" textAnchor="middle" fill="white" fontSize="18" fontWeight="bold">
              {reviewTotal}
            </text>
            <text x="25" y="70" textAnchor="middle" fill="#94a3b8" fontSize="9">
              pending
            </text>
          </g>

          {/* Node: Knowledge Graph */}
          <g transform="translate(600, 140)">
            <rect
              x="0"
              y="0"
              width="70"
              height="80"
              rx="8"
              fill="#14532d"
              stroke="#22c55e"
              strokeWidth="3"
              filter="url(#glow)"
            />
            <text x="35" y="25" textAnchor="middle" fill="#86efac" fontSize="10" fontWeight="bold">
              KNOWLEDGE
            </text>
            <text x="35" y="37" textAnchor="middle" fill="#86efac" fontSize="10" fontWeight="bold">
              GRAPH
            </text>
            <text x="35" y="60" textAnchor="middle" fill="white" fontSize="18" fontWeight="bold">
              {kgTotal}
            </text>
            <text x="35" y="73" textAnchor="middle" fill="#94a3b8" fontSize="9">
              entities
            </text>
          </g>

          {/* Entity Type Breakdown */}
          {topTypes.length > 0 && (
            <g transform="translate(700, 80)">
              <text x="0" y="0" fill="#94a3b8" fontSize="10" fontWeight="bold">
                BY TYPE
              </text>
              {topTypes.map(([type, count], idx) => (
                <g key={type} transform={`translate(0, ${15 + idx * 22})`}>
                  <rect
                    x="0"
                    y="0"
                    width="12"
                    height="12"
                    rx="2"
                    fill={typeColors[type] || "#64748b"}
                  />
                  <text x="18" y="10" fill="#e2e8f0" fontSize="10">
                    {type}
                  </text>
                  <text x="70" y="10" fill="#94a3b8" fontSize="10" textAnchor="end">
                    {count}
                  </text>
                </g>
              ))}
            </g>
          )}

          {/* Animated particles on main flow */}
          <circle r="4" fill="#60a5fa">
            <animateMotion
              dur="3s"
              repeatCount="indefinite"
              path="M 80 150 C 165 150, 165 150, 250 150"
            />
          </circle>
          <circle r="4" fill="#f97316">
            <animateMotion
              dur="3s"
              repeatCount="indefinite"
              path="M 280 150 C 400 150, 500 180, 620 180"
            />
          </circle>
          {reviewTotal > 0 && (
            <>
              <circle r="3" fill="#eab308">
                <animateMotion
                  dur="2s"
                  repeatCount="indefinite"
                  path="M 280 150 C 365 150, 365 120, 450 120"
                />
              </circle>
              <circle r="3" fill="#22c55e">
                <animateMotion
                  dur="2s"
                  repeatCount="indefinite"
                  path="M 480 120 C 550 120, 550 180, 620 180"
                />
              </circle>
            </>
          )}
        </svg>

        {/* Legend */}
        <div className="flex items-center justify-center gap-6 mt-4 text-xs text-slate-400">
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 rounded bg-blue-500" />
            <span>Source Input</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 rounded bg-orange-500" />
            <span>Extraction</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 rounded bg-yellow-500" />
            <span>Review Queue</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 rounded bg-green-500" />
            <span>Knowledge Graph</span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
