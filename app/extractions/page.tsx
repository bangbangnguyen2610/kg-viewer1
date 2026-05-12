"use client"

import * as React from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import {
  GitBranch,
  Calendar,
  ChevronRight,
  CheckCircle,
  Clock,
  AlertCircle,
  Cpu,
} from "lucide-react"

interface Extraction {
  path: string
  relativePath: string
  filename: string
  frontmatter: {
    type: string
    run_id: string
    date: string
    source_meeting: string
    model?: string
    prompt_version?: string
    status: "pending" | "running" | "completed" | "failed"
    tags?: string[]
  }
  content: string
}

export default function ExtractionsPage() {
  const [extractions, setExtractions] = React.useState<Extraction[]>([])
  const [selectedExtraction, setSelectedExtraction] = React.useState<Extraction | null>(null)
  const [loading, setLoading] = React.useState(true)

  React.useEffect(() => {
    fetch("/api/vault/extractions")
      .then((r) => r.json())
      .then((data) => {
        setExtractions(data)
        if (data.length > 0) {
          setSelectedExtraction(data[0])
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case "running":
        return <Clock className="h-4 w-4 text-blue-500 animate-spin" />
      case "failed":
        return <AlertCircle className="h-4 w-4 text-red-500" />
      default:
        return <Clock className="h-4 w-4 text-yellow-500" />
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "completed":
        return "success"
      case "running":
        return "default"
      case "failed":
        return "destructive"
      default:
        return "warning"
    }
  }

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Loading extractions...</div>
      </div>
    )
  }

  return (
    <div className="flex h-full gap-6">
      {/* List */}
      <div className="w-96 flex-shrink-0">
        <Card className="h-full">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <GitBranch className="h-5 w-5" />
              <div>
                <CardTitle>Extraction Runs</CardTitle>
                <CardDescription>{extractions.length} runs found</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <ScrollArea className="h-[calc(100vh-240px)]">
              <div className="space-y-1 p-3">
                {extractions.map((extraction) => {
                  const isSelected = selectedExtraction?.relativePath === extraction.relativePath

                  return (
                    <div
                      key={extraction.relativePath}
                      className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 transition-colors ${
                        isSelected ? "border-primary bg-accent" : "hover:bg-accent/50"
                      }`}
                      onClick={() => setSelectedExtraction(extraction)}
                    >
                      {getStatusIcon(extraction.frontmatter.status)}
                      <div className="flex-1 min-w-0">
                        <div className="font-medium truncate text-sm">
                          {extraction.frontmatter.run_id}
                        </div>
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Calendar className="h-3 w-3" />
                          {extraction.frontmatter.date}
                        </div>
                      </div>
                      <Badge variant={getStatusBadge(extraction.frontmatter.status) as any} className="capitalize">
                        {extraction.frontmatter.status}
                      </Badge>
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    </div>
                  )
                })}
                {extractions.length === 0 && (
                  <div className="py-8 text-center text-sm text-muted-foreground">
                    No extraction runs found
                  </div>
                )}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      </div>

      {/* Detail */}
      <div className="flex-1">
        {selectedExtraction ? (
          <Card className="h-full">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle className="text-xl">{selectedExtraction.frontmatter.run_id}</CardTitle>
                  <CardDescription className="mt-1">
                    <Badge variant={getStatusBadge(selectedExtraction.frontmatter.status) as any} className="mr-2 capitalize">
                      {selectedExtraction.frontmatter.status}
                    </Badge>
                    <Badge variant="secondary">
                      <Calendar className="mr-1 h-3 w-3" />
                      {selectedExtraction.frontmatter.date}
                    </Badge>
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[calc(100vh-280px)]">
                <div className="space-y-4">
                  {/* Run Info */}
                  <div>
                    <h3 className="mb-2 font-semibold">Run Info</h3>
                    <div className="rounded-lg border">
                      <table className="w-full text-sm">
                        <tbody>
                          <tr className="border-b">
                            <td className="px-4 py-2 font-medium text-muted-foreground">Source Meeting</td>
                            <td className="px-4 py-2">
                              <code className="rounded bg-muted px-1 text-xs">
                                {selectedExtraction.frontmatter.source_meeting}
                              </code>
                            </td>
                          </tr>
                          {selectedExtraction.frontmatter.model && (
                            <tr className="border-b">
                              <td className="px-4 py-2 font-medium text-muted-foreground">Model</td>
                              <td className="px-4 py-2 flex items-center gap-2">
                                <Cpu className="h-4 w-4" />
                                {selectedExtraction.frontmatter.model}
                              </td>
                            </tr>
                          )}
                          {selectedExtraction.frontmatter.prompt_version && (
                            <tr className="border-b last:border-0">
                              <td className="px-4 py-2 font-medium text-muted-foreground">Prompt Version</td>
                              <td className="px-4 py-2">{selectedExtraction.frontmatter.prompt_version}</td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <Separator />

                  {/* Content/Log */}
                  <div>
                    <h3 className="mb-2 font-semibold">Extraction Log</h3>
                    <div className="rounded-lg border bg-muted/50 p-4 prose prose-sm dark:prose-invert max-w-none">
                      <pre className="whitespace-pre-wrap text-sm">{selectedExtraction.content || "No content"}</pre>
                    </div>
                  </div>

                  {/* Tags */}
                  {selectedExtraction.frontmatter.tags && selectedExtraction.frontmatter.tags.length > 0 && (
                    <>
                      <Separator />
                      <div>
                        <h3 className="mb-2 font-semibold">Tags</h3>
                        <div className="flex flex-wrap gap-2">
                          {(selectedExtraction.frontmatter.tags as string[]).map((tag) => (
                            <Badge key={tag} variant="outline">{tag}</Badge>
                          ))}
                        </div>
                      </div>
                    </>
                  )}

                  {/* File Info */}
                  <Separator />
                  <div>
                    <h3 className="mb-2 font-semibold">File Info</h3>
                    <div className="text-sm text-muted-foreground">
                      <div>Path: <code className="rounded bg-muted px-1">{selectedExtraction.relativePath}</code></div>
                    </div>
                  </div>
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        ) : (
          <div className="flex h-full items-center justify-center text-muted-foreground">
            Select an extraction run to view details
          </div>
        )}
      </div>
    </div>
  )
}
