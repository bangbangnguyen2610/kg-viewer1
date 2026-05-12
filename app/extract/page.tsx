"use client"

import * as React from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import {
  Sparkles,
  Save,
  RefreshCw,
  CheckCircle,
  AlertCircle,
  Loader2,
  FileText,
  Link2,
  User,
  Building2,
  ShoppingBag,
  Tag,
  Package,
} from "lucide-react"

interface ExtractedEntity {
  type: string
  name: string
  aliases?: string[]
  confidence: number
  properties?: Record<string, unknown>
  mentions?: string[]
  relations?: { type: string; target: string; confidence: number }[]
}

interface ExtractionResult {
  entities: ExtractedEntity[]
  relations: { type: string; source: string; target: string; confidence: number }[]
  metadata: {
    model: string
    promptVersion: string
    tokensUsed: number
    extractedAt: string
  }
}

const typeIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  person: User,
  organization: Building2,
  product: ShoppingBag,
  brand: Tag,
  competitor: Building2,
}

export default function ExtractPage() {
  const [transcript, setTranscript] = React.useState("")
  const [meetingTitle, setMeetingTitle] = React.useState("")
  const [meetingType, setMeetingType] = React.useState("bo-meeting")
  const [isExtracting, setIsExtracting] = React.useState(false)
  const [isSaving, setIsSaving] = React.useState(false)
  const [result, setResult] = React.useState<ExtractionResult | null>(null)
  const [error, setError] = React.useState<string | null>(null)
  const [saveSuccess, setSaveSuccess] = React.useState(false)

  const handleExtract = async () => {
    if (!transcript.trim()) {
      setError("Please enter a transcript to extract from")
      return
    }

    setIsExtracting(true)
    setError(null)
    setResult(null)
    setSaveSuccess(false)

    try {
      const runId = `extract-${Date.now()}`

      const response = await fetch("/api/workflow/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: transcript,
          runId,
        }),
      })

      if (!response.ok) {
        throw new Error(`Extraction failed: ${response.statusText}`)
      }

      const data = await response.json()
      setResult(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Extraction failed")
    } finally {
      setIsExtracting(false)
    }
  }

  const handleSave = async () => {
    if (!result) return

    setIsSaving(true)
    setError(null)

    try {
      const runId = `save-${Date.now()}`

      // Separate entities by confidence
      const autoApproved = result.entities.filter((e) => e.confidence >= 0.95)
      const needsReview = result.entities.filter((e) => e.confidence < 0.95 && e.confidence >= 0.85)

      const response = await fetch("/api/workflow/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          runId,
          meetingPath: meetingTitle || "manual-extraction",
          autoApproved,
          needsReview,
          relations: result.relations,
          createLog: true,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.details || errorData.error || "Save failed")
      }

      const saveResult = await response.json()
      console.log("Saved:", saveResult)
      setSaveSuccess(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed")
    } finally {
      setIsSaving(false)
    }
  }

  const totalEntities = result?.entities.length || 0
  const autoApproved = result?.entities.filter((e) => e.confidence >= 0.95).length || 0
  const needsReview = result?.entities.filter((e) => e.confidence < 0.95 && e.confidence >= 0.85).length || 0

  return (
    <div className="h-full p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Sparkles className="h-6 w-6 text-primary" />
          Extract Knowledge
        </h1>
        <p className="text-muted-foreground mt-1">
          Paste a meeting transcript or text to extract entities and relations
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-[calc(100vh-180px)]">
        {/* Input Panel */}
        <Card className="flex flex-col">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Input Transcript
            </CardTitle>
            <CardDescription>Paste meeting transcript or text content</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col gap-4">
            {/* Meeting metadata */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-muted-foreground">Meeting Title</label>
                <input
                  type="text"
                  placeholder="e.g., Weekly Review 2026-05-12"
                  value={meetingTitle}
                  onChange={(e) => setMeetingTitle(e.target.value)}
                  className="mt-1 h-9 w-full rounded-md border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">Meeting Type</label>
                <select
                  value={meetingType}
                  onChange={(e) => setMeetingType(e.target.value)}
                  className="mt-1 h-9 w-full rounded-md border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  <option value="bo-meeting">BO Meeting</option>
                  <option value="fo-meeting">FO Meeting</option>
                  <option value="weekly-review">Weekly Review</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>

            {/* Transcript textarea */}
            <div className="flex-1">
              <textarea
                placeholder="Paste your meeting transcript here...

Example:
Băng: Tuần này KVC có vấn đề về Razer DeathAdder V3, khách phản hồi không tốt.
Tùng: Đúng rồi, cần nói chuyện với Gigabyte về monitor gaming.
..."
                value={transcript}
                onChange={(e) => setTranscript(e.target.value)}
                className="h-full w-full rounded-md border bg-background p-4 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            {/* Action buttons */}
            <div className="flex items-center gap-2">
              <Button
                onClick={handleExtract}
                disabled={isExtracting || !transcript.trim()}
                className="flex-1"
              >
                {isExtracting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Extracting...
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-2 h-4 w-4" />
                    Extract Entities
                  </>
                )}
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setTranscript("")
                  setResult(null)
                  setError(null)
                  setSaveSuccess(false)
                }}
              >
                <RefreshCw className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Results Panel */}
        <Card className="flex flex-col">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Link2 className="h-5 w-5" />
                Extracted Results
              </div>
              {result && (
                <Button
                  size="sm"
                  onClick={handleSave}
                  disabled={isSaving || saveSuccess}
                  variant={saveSuccess ? "outline" : "default"}
                >
                  {isSaving ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : saveSuccess ? (
                    <>
                      <CheckCircle className="mr-2 h-4 w-4 text-green-500" />
                      Saved!
                    </>
                  ) : (
                    <>
                      <Save className="mr-2 h-4 w-4" />
                      Save to D1
                    </>
                  )}
                </Button>
              )}
            </CardTitle>
            {result && (
              <CardDescription className="flex gap-4">
                <span>{totalEntities} entities</span>
                <span className="text-green-600">{autoApproved} auto-approved</span>
                <span className="text-yellow-600">{needsReview} need review</span>
                <span>{result.relations.length} relations</span>
              </CardDescription>
            )}
          </CardHeader>
          <CardContent className="flex-1 overflow-hidden">
            {error && (
              <div className="mb-4 flex items-center gap-2 rounded-md bg-destructive/10 p-3 text-sm text-destructive">
                <AlertCircle className="h-4 w-4" />
                {error}
              </div>
            )}

            {!result && !isExtracting && (
              <div className="flex h-full items-center justify-center text-muted-foreground">
                Extract a transcript to see results here
              </div>
            )}

            {isExtracting && (
              <div className="flex h-full flex-col items-center justify-center gap-4">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <div className="text-muted-foreground">Analyzing transcript...</div>
              </div>
            )}

            {result && (
              <ScrollArea className="h-full pr-4">
                <div className="space-y-4">
                  {/* Entities */}
                  <div>
                    <h3 className="mb-2 font-semibold">Entities ({result.entities.length})</h3>
                    <div className="space-y-2">
                      {result.entities.map((entity, idx) => {
                        const Icon = typeIcons[entity.type] || Package
                        const confidenceColor =
                          entity.confidence >= 0.95
                            ? "text-green-600"
                            : entity.confidence >= 0.85
                            ? "text-yellow-600"
                            : "text-red-600"

                        return (
                          <div
                            key={`${entity.type}-${entity.name}-${idx}`}
                            className="rounded-lg border p-3"
                          >
                            <div className="flex items-start justify-between">
                              <div className="flex items-center gap-2">
                                <Icon className="h-4 w-4 text-muted-foreground" />
                                <span className="font-medium">{entity.name}</span>
                                <Badge variant="outline" className="text-xs capitalize">
                                  {entity.type}
                                </Badge>
                              </div>
                              <Badge variant="outline" className={`text-xs ${confidenceColor}`}>
                                {(entity.confidence * 100).toFixed(0)}%
                              </Badge>
                            </div>

                            {entity.mentions && entity.mentions.length > 0 && (
                              <div className="mt-2 text-xs text-muted-foreground">
                                <span className="font-medium">Mentions:</span>{" "}
                                {entity.mentions.slice(0, 2).join(" | ")}
                              </div>
                            )}

                            {entity.relations && entity.relations.length > 0 && (
                              <div className="mt-2 flex flex-wrap gap-1">
                                {entity.relations.map((rel, relIdx) => (
                                  <Badge key={relIdx} variant="secondary" className="text-xs">
                                    {rel.type}: {rel.target}
                                  </Badge>
                                ))}
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  </div>

                  <Separator />

                  {/* Relations */}
                  {result.relations.length > 0 && (
                    <div>
                      <h3 className="mb-2 font-semibold">Relations ({result.relations.length})</h3>
                      <div className="space-y-2">
                        {result.relations.map((rel, idx) => (
                          <div
                            key={idx}
                            className="flex items-center gap-2 rounded-lg border p-2 text-sm"
                          >
                            <span className="font-medium">{rel.source}</span>
                            <Badge variant="outline" className="text-xs">
                              {rel.type}
                            </Badge>
                            <span className="font-medium">{rel.target}</span>
                            <span className="ml-auto text-xs text-muted-foreground">
                              {(rel.confidence * 100).toFixed(0)}%
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <Separator />

                  {/* Metadata */}
                  <div>
                    <h3 className="mb-2 font-semibold">Extraction Info</h3>
                    <div className="rounded-lg border bg-muted/30 p-3 text-xs">
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <span className="text-muted-foreground">Model:</span>{" "}
                          {result.metadata.model}
                        </div>
                        <div>
                          <span className="text-muted-foreground">Prompt Version:</span>{" "}
                          {result.metadata.promptVersion}
                        </div>
                        <div>
                          <span className="text-muted-foreground">Tokens Used:</span>{" "}
                          ~{result.metadata.tokensUsed}
                        </div>
                        <div>
                          <span className="text-muted-foreground">Extracted At:</span>{" "}
                          {new Date(result.metadata.extractedAt).toLocaleString()}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </ScrollArea>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
