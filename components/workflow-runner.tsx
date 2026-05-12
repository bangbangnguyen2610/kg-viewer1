"use client"

import * as React from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Play,
  Loader2,
  CheckCircle2,
  XCircle,
  Clock,
  FileText,
  Bot,
  Eye,
  Database,
  AlertCircle,
  RefreshCw,
} from "lucide-react"
import { KG_EXTRACTION_WORKFLOW } from "@/lib/workflow/definitions"
import { WorkflowRun, StepResult, ExtractedEntity } from "@/lib/workflow/types"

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

interface WorkflowRunnerProps {
  meetings: Meeting[]
  onComplete?: (run: WorkflowRun) => void
  className?: string
}

const stepIcons: Record<string, React.ElementType> = {
  input: FileText,
  llm: Bot,
  validator: AlertCircle,
  checkpoint: Eye,
  output: Database,
}

const stepColors: Record<string, string> = {
  pending: "text-slate-400",
  running: "text-blue-500",
  completed: "text-green-500",
  failed: "text-red-500",
  waiting_approval: "text-orange-500",
}

export function WorkflowRunner({ meetings, onComplete, className }: WorkflowRunnerProps) {
  const [selectedMeeting, setSelectedMeeting] = React.useState<string>("")
  const [isRunning, setIsRunning] = React.useState(false)
  const [currentRun, setCurrentRun] = React.useState<WorkflowRun | null>(null)
  const [stepStatuses, setStepStatuses] = React.useState<Record<string, string>>({})
  const [extractedEntities, setExtractedEntities] = React.useState<ExtractedEntity[]>([])
  const [error, setError] = React.useState<string | null>(null)

  const workflow = KG_EXTRACTION_WORKFLOW

  const runWorkflow = async () => {
    if (!selectedMeeting) return

    setIsRunning(true)
    setError(null)
    setExtractedEntities([])

    // Initialize step statuses
    const initialStatuses: Record<string, string> = {}
    workflow.steps.forEach((step) => {
      initialStatuses[step.id] = "pending"
    })
    setStepStatuses(initialStatuses)

    try {
      // Step 1: Read meeting
      setStepStatuses((prev) => ({ ...prev, input: "running" }))
      const meetingRes = await fetch("/api/vault/meeting", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path: selectedMeeting }),
      })

      if (!meetingRes.ok) {
        throw new Error("Failed to read meeting")
      }

      const meetingData = await meetingRes.json()
      setStepStatuses((prev) => ({ ...prev, input: "completed" }))

      // Step 2: Extract entities
      setStepStatuses((prev) => ({ ...prev, extract: "running" }))
      const extractRes = await fetch("/api/workflow/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: meetingData,
          prompt: workflow.steps.find((s) => s.id === "extract")?.config.prompt,
          model: "claude-opus-4-5",
          temperature: 0.3,
          runId: `run-${Date.now()}`,
        }),
      })

      if (!extractRes.ok) {
        throw new Error("Extraction failed")
      }

      const extractionResult = await extractRes.json()
      setExtractedEntities(extractionResult.entities)
      setStepStatuses((prev) => ({ ...prev, extract: "completed" }))

      // Step 3: Validate
      setStepStatuses((prev) => ({ ...prev, validate: "running" }))
      await new Promise((resolve) => setTimeout(resolve, 500))

      const validEntities = extractionResult.entities.filter(
        (e: ExtractedEntity) => e.confidence >= 0.85
      )
      setStepStatuses((prev) => ({ ...prev, validate: "completed" }))

      // Step 4: Checkpoint - categorize by confidence
      setStepStatuses((prev) => ({ ...prev, checkpoint: "running" }))
      await new Promise((resolve) => setTimeout(resolve, 500))

      const autoApproved = validEntities.filter(
        (e: ExtractedEntity) => e.confidence >= 0.95
      )
      const needsReview = validEntities.filter(
        (e: ExtractedEntity) => e.confidence >= 0.85 && e.confidence < 0.95
      )

      setStepStatuses((prev) => ({ ...prev, checkpoint: "completed" }))

      // Step 5: Save
      setStepStatuses((prev) => ({ ...prev, output: "running" }))
      const saveRes = await fetch("/api/workflow/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          runId: `run-${Date.now()}`,
          meetingPath: selectedMeeting,
          autoApproved,
          needsReview,
          createLog: true,
        }),
      })

      if (!saveRes.ok) {
        throw new Error("Failed to save entities")
      }

      const saveResult = await saveRes.json()
      setStepStatuses((prev) => ({ ...prev, output: "completed" }))

      // Create run summary
      const completedRun: WorkflowRun = {
        id: `run-${Date.now()}`,
        workflowId: workflow.id,
        status: "completed",
        currentStepIndex: workflow.steps.length - 1,
        startedAt: new Date().toISOString(),
        completedAt: new Date().toISOString(),
        input: { meetingPath: selectedMeeting },
        stepResults: [],
      }

      setCurrentRun(completedRun)
      onComplete?.(completedRun)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error")
      const currentStepId = Object.entries(stepStatuses).find(
        ([, status]) => status === "running"
      )?.[0]
      if (currentStepId) {
        setStepStatuses((prev) => ({ ...prev, [currentStepId]: "failed" }))
      }
    } finally {
      setIsRunning(false)
    }
  }

  const completedSteps = Object.values(stepStatuses).filter(
    (s) => s === "completed"
  ).length
  const progress = (completedSteps / workflow.steps.length) * 100

  return (
    <Card className={`bg-white border-slate-200 shadow-sm ${className}`}>
      <CardHeader className="pb-3 border-b border-slate-100">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg flex items-center gap-2 text-slate-800">
              <Play className="h-5 w-5 text-blue-600" />
              Run Extraction
            </CardTitle>
            <p className="text-xs text-slate-500 mt-1">
              Chọn meeting và chạy workflow extraction
            </p>
          </div>
          <Badge variant="outline" className="text-xs">
            {workflow.version}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="pt-4 space-y-4">
        {/* Meeting Selector */}
        <div className="flex gap-3">
          <Select value={selectedMeeting} onValueChange={setSelectedMeeting}>
            <SelectTrigger className="flex-1">
              <SelectValue placeholder="Chọn meeting để extract..." />
            </SelectTrigger>
            <SelectContent>
              {meetings.map((meeting) => (
                <SelectItem key={meeting.relativePath} value={meeting.relativePath}>
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-slate-400" />
                    <span>{meeting.frontmatter?.title || meeting.filename}</span>
                    <span className="text-xs text-slate-400">
                      {meeting.frontmatter?.date || ""}
                    </span>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button
            onClick={runWorkflow}
            disabled={!selectedMeeting || isRunning}
            className="bg-blue-600 hover:bg-blue-700"
          >
            {isRunning ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Running...
              </>
            ) : (
              <>
                <Play className="h-4 w-4 mr-2" />
                Run
              </>
            )}
          </Button>
        </div>

        {/* Progress Bar */}
        {isRunning && (
          <div className="space-y-2">
            <div className="flex justify-between text-xs text-slate-500">
              <span>Progress</span>
              <span>{completedSteps}/{workflow.steps.length} steps</span>
            </div>
            <Progress value={progress} className="h-2" />
          </div>
        )}

        {/* Step Status */}
        <div className="grid grid-cols-5 gap-2">
          {workflow.steps.map((step) => {
            const Icon = stepIcons[step.type] || Clock
            const status = stepStatuses[step.id] || "pending"
            const colorClass = stepColors[status]

            return (
              <div
                key={step.id}
                className={`p-2 rounded-lg border text-center transition-all ${
                  status === "running"
                    ? "border-blue-300 bg-blue-50"
                    : status === "completed"
                    ? "border-green-300 bg-green-50"
                    : status === "failed"
                    ? "border-red-300 bg-red-50"
                    : "border-slate-200 bg-slate-50"
                }`}
              >
                <div className="flex justify-center mb-1">
                  {status === "running" ? (
                    <Loader2 className={`h-5 w-5 ${colorClass} animate-spin`} />
                  ) : status === "completed" ? (
                    <CheckCircle2 className={`h-5 w-5 ${colorClass}`} />
                  ) : status === "failed" ? (
                    <XCircle className={`h-5 w-5 ${colorClass}`} />
                  ) : (
                    <Icon className={`h-5 w-5 ${colorClass}`} />
                  )}
                </div>
                <div className="text-[10px] font-medium text-slate-600 truncate">
                  {step.name}
                </div>
              </div>
            )
          })}
        </div>

        {/* Error Display */}
        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-center gap-2 text-red-700">
              <XCircle className="h-4 w-4" />
              <span className="text-sm font-medium">Error</span>
            </div>
            <p className="text-xs text-red-600 mt-1">{error}</p>
            <Button
              variant="outline"
              size="sm"
              className="mt-2 text-red-600 border-red-300"
              onClick={() => {
                setError(null)
                setStepStatuses({})
              }}
            >
              <RefreshCw className="h-3 w-3 mr-1" />
              Reset
            </Button>
          </div>
        )}

        {/* Extracted Entities Preview */}
        {extractedEntities.length > 0 && !isRunning && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-700">
                Extracted Entities
              </span>
              <Badge variant="secondary">{extractedEntities.length} found</Badge>
            </div>
            <div className="max-h-48 overflow-y-auto space-y-1">
              {extractedEntities.slice(0, 10).map((entity, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between p-2 bg-slate-50 rounded text-sm"
                >
                  <div className="flex items-center gap-2">
                    <Badge
                      variant="outline"
                      className={`text-[10px] ${
                        entity.confidence >= 0.95
                          ? "bg-green-50 text-green-700 border-green-300"
                          : entity.confidence >= 0.85
                          ? "bg-orange-50 text-orange-700 border-orange-300"
                          : "bg-red-50 text-red-700 border-red-300"
                      }`}
                    >
                      {entity.type}
                    </Badge>
                    <span className="text-slate-700">{entity.name}</span>
                  </div>
                  <span
                    className={`text-xs font-mono ${
                      entity.confidence >= 0.95
                        ? "text-green-600"
                        : entity.confidence >= 0.85
                        ? "text-orange-600"
                        : "text-red-600"
                    }`}
                  >
                    {(entity.confidence * 100).toFixed(0)}%
                  </span>
                </div>
              ))}
              {extractedEntities.length > 10 && (
                <div className="text-xs text-center text-slate-400 py-1">
                  +{extractedEntities.length - 10} more entities
                </div>
              )}
            </div>
          </div>
        )}

        {/* Completion Summary */}
        {currentRun?.status === "completed" && !isRunning && (
          <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
            <div className="flex items-center gap-2 text-green-700">
              <CheckCircle2 className="h-4 w-4" />
              <span className="text-sm font-medium">Extraction Complete</span>
            </div>
            <p className="text-xs text-green-600 mt-1">
              Entities đã được lưu vào vault. Check Review Queue để approve.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
