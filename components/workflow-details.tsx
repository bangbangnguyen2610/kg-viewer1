"use client"

import * as React from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  FileText,
  Bot,
  User,
  Database,
  ChevronDown,
  ChevronRight,
  Copy,
  Check,
  Terminal,
  Sparkles,
  Eye,
  FolderOpen,
  ArrowDown,
} from "lucide-react"

interface WorkflowDetailsProps {
  className?: string
}

export function WorkflowDetails({ className }: WorkflowDetailsProps) {
  const [expandedSteps, setExpandedSteps] = React.useState<Set<number>>(new Set([1, 2]))
  const [copiedId, setCopiedId] = React.useState<string | null>(null)

  const toggleStep = (step: number) => {
    setExpandedSteps((prev) => {
      const next = new Set(prev)
      if (next.has(step)) {
        next.delete(step)
      } else {
        next.add(step)
      }
      return next
    })
  }

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const extractionPrompt = `Bạn là KG Extraction Agent. Nhiệm vụ: đọc transcript meeting và extract entities.

## Input
- Meeting transcript (markdown)
- Ontology types: person, product, brand, competitor, task, decision, issue

## Output Format
Với mỗi entity tìm được, tạo file markdown:
\`\`\`yaml
---
type: [entity_type]
name: [entity_name]
confidence: [0.0-1.0]
extracted_from: [[meeting_path]]
---
\`\`\`

## Rules
1. Confidence >= 0.95: Auto-approve
2. Confidence 0.85-0.94: Human review
3. Confidence < 0.85: Reject
4. Tìm relations giữa entities
5. Extract quotes làm evidence`

  const sampleInput = `---
title: Weekly Review - Overview Tuần
date: 2026-04-07
participants: [Huyền, Thắng, Tài, Anh Nam]
---

# Weekly Review

## Cập nhật từ Huyền
- Razer Viper V4 đang bán tốt
- Gigabyte A16 cần push thêm
- Thái Hà không bán được PC, cần rút

## Action Items
- [ ] Anh Nam: Fix BigQuery timeout
- [ ] Thắng: Check inventory Logitech`

  const sampleCommand = `# Claude Code command để chạy extraction

claude "Đọc file meeting và extract entities theo ontology"

# Hoặc dùng script:
npx ts-node scripts/extract-entities.ts \\
  --input "kg-vault/meetings/bo-meeting/2026-04-07_weekly-review.md" \\
  --output "kg-vault/review-queue/2026-05-07/" \\
  --model "claude-opus-4-5"`

  const steps = [
    {
      number: 1,
      title: "INPUT: Meeting Transcript",
      icon: FileText,
      color: "slate",
      actor: "Data",
      actorIcon: FolderOpen,
      description: "Meeting notes được lưu dưới dạng Markdown với YAML frontmatter trong Obsidian vault.",
      details: (
        <div className="space-y-3">
          <div>
            <div className="text-xs font-medium text-slate-600 mb-1">📁 Location:</div>
            <code className="text-xs bg-slate-100 px-2 py-1 rounded block">
              kg-vault/meetings/[category]/[date]_[title].md
            </code>
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-medium text-slate-600">📄 Sample Input:</span>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 text-xs"
                onClick={() => copyToClipboard(sampleInput, "input")}
              >
                {copiedId === "input" ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
              </Button>
            </div>
            <pre className="text-[11px] bg-slate-900 text-slate-100 p-3 rounded-lg overflow-x-auto max-h-48">
              {sampleInput}
            </pre>
          </div>
        </div>
      ),
    },
    {
      number: 2,
      title: "EXTRACT: Claude Agent",
      icon: Bot,
      color: "blue",
      actor: "Agent (Claude)",
      actorIcon: Sparkles,
      description: "Claude Code đọc transcript và extract entities theo ontology đã định nghĩa.",
      details: (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="text-xs font-medium text-slate-600 mb-1">🤖 Model:</div>
              <code className="text-xs bg-blue-50 text-blue-700 px-2 py-1 rounded">claude-opus-4-5</code>
            </div>
            <div>
              <div className="text-xs font-medium text-slate-600 mb-1">🛠 Tools:</div>
              <div className="flex gap-1 flex-wrap">
                <Badge variant="outline" className="text-[10px]">Read</Badge>
                <Badge variant="outline" className="text-[10px]">Grep</Badge>
                <Badge variant="outline" className="text-[10px]">Write</Badge>
                <Badge variant="outline" className="text-[10px]">Glob</Badge>
              </div>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-medium text-slate-600">📝 Prompt Template:</span>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 text-xs"
                onClick={() => copyToClipboard(extractionPrompt, "prompt")}
              >
                {copiedId === "prompt" ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
              </Button>
            </div>
            <pre className="text-[11px] bg-slate-900 text-slate-100 p-3 rounded-lg overflow-x-auto max-h-48">
              {extractionPrompt}
            </pre>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-medium text-slate-600">💻 Command:</span>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 text-xs"
                onClick={() => copyToClipboard(sampleCommand, "command")}
              >
                {copiedId === "command" ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
              </Button>
            </div>
            <pre className="text-[11px] bg-slate-900 text-slate-100 p-3 rounded-lg overflow-x-auto">
              {sampleCommand}
            </pre>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
            <div className="text-xs font-medium text-blue-800 mb-2">⚡ Output:</div>
            <ul className="text-xs text-blue-700 space-y-1">
              <li>• Entity files trong <code className="bg-blue-100 px-1 rounded">review-queue/</code></li>
              <li>• Extraction log trong <code className="bg-blue-100 px-1 rounded">extractions/</code></li>
              <li>• Relations được link qua Obsidian wiki-links</li>
            </ul>
          </div>
        </div>
      ),
    },
    {
      number: 3,
      title: "REVIEW: Human Verification",
      icon: Eye,
      color: "orange",
      actor: "Human",
      actorIcon: User,
      description: "Con người review entities có confidence thấp, check duplicates, và approve/reject.",
      details: (
        <div className="space-y-3">
          <div>
            <div className="text-xs font-medium text-slate-600 mb-2">🎯 Review Criteria:</div>
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-green-50 border border-green-200 rounded p-2">
                <div className="text-[10px] font-medium text-green-800">Auto-Approve</div>
                <div className="text-xs text-green-600">Confidence ≥ 0.95</div>
              </div>
              <div className="bg-orange-50 border border-orange-200 rounded p-2">
                <div className="text-[10px] font-medium text-orange-800">Need Review</div>
                <div className="text-xs text-orange-600">Confidence 0.85-0.94</div>
              </div>
              <div className="bg-red-50 border border-red-200 rounded p-2">
                <div className="text-[10px] font-medium text-red-800">Auto-Reject</div>
                <div className="text-xs text-red-600">Confidence &lt; 0.85</div>
              </div>
              <div className="bg-purple-50 border border-purple-200 rounded p-2">
                <div className="text-[10px] font-medium text-purple-800">Merge</div>
                <div className="text-xs text-purple-600">Duplicate entities</div>
              </div>
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-slate-600 mb-2">🖱 Actions trên UI:</div>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" className="h-7 text-xs bg-green-600 hover:bg-green-700">
                ✓ Approve
              </Button>
              <Button size="sm" variant="destructive" className="h-7 text-xs">
                ✗ Reject
              </Button>
              <Button size="sm" variant="outline" className="h-7 text-xs">
                ✎ Edit
              </Button>
              <Button size="sm" variant="outline" className="h-7 text-xs text-purple-600 border-purple-300">
                ⤵ Merge
              </Button>
            </div>
          </div>

          <div className="bg-orange-50 border border-orange-200 rounded-lg p-3">
            <div className="text-xs font-medium text-orange-800 mb-1">📍 Review Queue Location:</div>
            <code className="text-xs text-orange-700">kg-vault/review-queue/[date]/</code>
          </div>
        </div>
      ),
    },
    {
      number: 4,
      title: "STORAGE: Knowledge Graph",
      icon: Database,
      color: "green",
      actor: "System",
      actorIcon: Database,
      description: "Entities đã approve được move vào KG, có thể view trong Obsidian Graph View.",
      details: (
        <div className="space-y-3">
          <div>
            <div className="text-xs font-medium text-slate-600 mb-2">📂 Folder Structure:</div>
            <pre className="text-[11px] bg-slate-900 text-slate-100 p-3 rounded-lg">
{`kg-vault/
├── entities/
│   ├── person/
│   │   ├── Huyền.md
│   │   └── Thắng.md
│   ├── product/
│   │   └── Razer-Viper-V4.md
│   ├── brand/
│   │   └── Razer.md
│   └── ...
├── meetings/
├── extractions/
└── review-queue/`}
            </pre>
          </div>

          <div>
            <div className="text-xs font-medium text-slate-600 mb-2">🔗 Features:</div>
            <ul className="text-xs text-slate-600 space-y-1">
              <li>• <strong>Wiki-links:</strong> <code className="bg-slate-100 px-1 rounded">[[entity/person/Huyền]]</code></li>
              <li>• <strong>Graph View:</strong> Visualize relationships trong Obsidian</li>
              <li>• <strong>Backlinks:</strong> Xem tất cả mentions của entity</li>
              <li>• <strong>Tags:</strong> Filter by type, status, date</li>
            </ul>
          </div>

          <div className="bg-green-50 border border-green-200 rounded-lg p-3">
            <div className="text-xs font-medium text-green-800 mb-1">✅ After Approval:</div>
            <code className="text-xs text-green-700">
              review-queue/entity.md → entities/[type]/entity.md
            </code>
          </div>
        </div>
      ),
    },
  ]

  const colorClasses: Record<string, { bg: string; border: string; text: string; light: string }> = {
    slate: { bg: "bg-slate-100", border: "border-slate-300", text: "text-slate-700", light: "bg-slate-50" },
    blue: { bg: "bg-blue-100", border: "border-blue-300", text: "text-blue-700", light: "bg-blue-50" },
    orange: { bg: "bg-orange-100", border: "border-orange-300", text: "text-orange-700", light: "bg-orange-50" },
    green: { bg: "bg-green-100", border: "border-green-300", text: "text-green-700", light: "bg-green-50" },
  }

  return (
    <Card className={`bg-white border-slate-200 shadow-sm ${className}`}>
      <CardHeader className="pb-3 border-b border-slate-100">
        <CardTitle className="text-lg flex items-center gap-2 text-slate-800">
          <Terminal className="h-5 w-5 text-slate-600" />
          Workflow Details
        </CardTitle>
        <p className="text-xs text-slate-500">
          Chi tiết từng bước trong KG extraction pipeline
        </p>
      </CardHeader>
      <CardContent className="pt-4">
        <div className="space-y-4">
          {steps.map((step, index) => {
            const colors = colorClasses[step.color]
            const isExpanded = expandedSteps.has(step.number)
            const Icon = step.icon
            const ActorIcon = step.actorIcon

            return (
              <div key={step.number}>
                {/* Step Card */}
                <div
                  className={`rounded-lg border ${colors.border} overflow-hidden transition-all duration-200`}
                >
                  {/* Step Header - Always visible */}
                  <div
                    className={`${colors.light} p-3 cursor-pointer hover:bg-opacity-80`}
                    onClick={() => toggleStep(step.number)}
                  >
                    <div className="flex items-center gap-3">
                      {/* Step Number */}
                      <div className={`w-8 h-8 rounded-full ${colors.bg} flex items-center justify-center`}>
                        <span className={`text-sm font-bold ${colors.text}`}>{step.number}</span>
                      </div>

                      {/* Icon */}
                      <div className={`p-2 rounded-lg ${colors.bg}`}>
                        <Icon className={`h-4 w-4 ${colors.text}`} />
                      </div>

                      {/* Title & Description */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-800 text-sm">{step.title}</span>
                          <Badge variant="outline" className={`text-[10px] ${colors.text} ${colors.border}`}>
                            <ActorIcon className="h-2.5 w-2.5 mr-1" />
                            {step.actor}
                          </Badge>
                        </div>
                        <p className="text-xs text-slate-500 truncate">{step.description}</p>
                      </div>

                      {/* Expand/Collapse */}
                      <div className="text-slate-400">
                        {isExpanded ? (
                          <ChevronDown className="h-5 w-5" />
                        ) : (
                          <ChevronRight className="h-5 w-5" />
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Step Details - Expandable */}
                  {isExpanded && (
                    <div className="p-4 border-t border-slate-100 bg-white">
                      {step.details}
                    </div>
                  )}
                </div>

                {/* Arrow between steps */}
                {index < steps.length - 1 && (
                  <div className="flex justify-center py-2">
                    <ArrowDown className="h-5 w-5 text-slate-300" />
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}
