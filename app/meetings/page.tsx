"use client"

import * as React from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { FileText, Calendar, ChevronRight, Search } from "lucide-react"

interface Meeting {
  path: string
  relativePath: string
  filename: string
  frontmatter: {
    title?: string
    date?: string
    participants?: string[]
    tags?: string[]
    [key: string]: unknown
  }
  content: string
}

export default function MeetingsPage() {
  const [meetings, setMeetings] = React.useState<Meeting[]>([])
  const [selectedMeeting, setSelectedMeeting] = React.useState<Meeting | null>(null)
  const [searchQuery, setSearchQuery] = React.useState("")
  const [loading, setLoading] = React.useState(true)

  React.useEffect(() => {
    fetch("/api/vault/meetings")
      .then((r) => r.json())
      .then((data) => {
        setMeetings(data)
        if (data.length > 0) {
          setSelectedMeeting(data[0])
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  const filteredMeetings = meetings.filter((m) => {
    const title = m.frontmatter.title || m.filename
    return title.toLowerCase().includes(searchQuery.toLowerCase())
  })

  // Group by folder (meeting type)
  const groupedMeetings = filteredMeetings.reduce((acc, meeting) => {
    const folder = meeting.relativePath.split("/")[1] || "other"
    if (!acc[folder]) acc[folder] = []
    acc[folder].push(meeting)
    return acc
  }, {} as Record<string, Meeting[]>)

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Loading meetings...</div>
      </div>
    )
  }

  return (
    <div className="flex h-full gap-6">
      {/* List */}
      <div className="w-96 flex-shrink-0">
        <Card className="h-full">
          <CardHeader className="pb-3">
            <CardTitle>Meetings</CardTitle>
            <CardDescription>{meetings.length} meetings found</CardDescription>
            <div className="relative mt-2">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search meetings..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-9 w-full rounded-md border bg-background pl-9 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <ScrollArea className="h-[calc(100vh-280px)]">
              <div className="space-y-4 p-3">
                {Object.entries(groupedMeetings).map(([folder, folderMeetings]) => (
                  <div key={folder}>
                    <div className="mb-2 text-xs font-semibold uppercase text-muted-foreground">
                      {folder.replace(/-/g, " ")}
                    </div>
                    <div className="space-y-1">
                      {folderMeetings.map((meeting) => {
                        const isSelected = selectedMeeting?.relativePath === meeting.relativePath
                        const title = meeting.frontmatter.title || meeting.filename

                        return (
                          <div
                            key={meeting.relativePath}
                            className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 transition-colors ${
                              isSelected ? "border-primary bg-accent" : "hover:bg-accent/50"
                            }`}
                            onClick={() => setSelectedMeeting(meeting)}
                          >
                            <FileText className="h-4 w-4 text-muted-foreground" />
                            <div className="flex-1 min-w-0">
                              <div className="font-medium truncate text-sm">{title}</div>
                              {meeting.frontmatter.date && (
                                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                  <Calendar className="h-3 w-3" />
                                  {meeting.frontmatter.date}
                                </div>
                              )}
                            </div>
                            <ChevronRight className="h-4 w-4 text-muted-foreground" />
                          </div>
                        )
                      })}
                    </div>
                  </div>
                ))}
                {Object.keys(groupedMeetings).length === 0 && (
                  <div className="py-8 text-center text-sm text-muted-foreground">
                    {searchQuery ? "No matching meetings" : "No meetings found"}
                  </div>
                )}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      </div>

      {/* Detail */}
      <div className="flex-1">
        {selectedMeeting ? (
          <Card className="h-full">
            <CardHeader>
              <CardTitle className="text-xl">
                {selectedMeeting.frontmatter.title || selectedMeeting.filename}
              </CardTitle>
              <CardDescription>
                {selectedMeeting.frontmatter.date && (
                  <Badge variant="secondary" className="mr-2">
                    <Calendar className="mr-1 h-3 w-3" />
                    {selectedMeeting.frontmatter.date}
                  </Badge>
                )}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[calc(100vh-280px)]">
                <div className="space-y-4">
                  {/* Participants */}
                  {selectedMeeting.frontmatter.participants && (
                    <>
                      <div>
                        <h3 className="mb-2 font-semibold">Participants</h3>
                        <div className="flex flex-wrap gap-2">
                          {(selectedMeeting.frontmatter.participants as string[]).map((p) => (
                            <Badge key={p} variant="outline">{p}</Badge>
                          ))}
                        </div>
                      </div>
                      <Separator />
                    </>
                  )}

                  {/* Content */}
                  <div>
                    <h3 className="mb-2 font-semibold">Content</h3>
                    <div className="rounded-lg border bg-muted/50 p-4 prose prose-sm dark:prose-invert max-w-none">
                      <pre className="whitespace-pre-wrap text-sm">{selectedMeeting.content || "No content"}</pre>
                    </div>
                  </div>

                  {/* Tags */}
                  {selectedMeeting.frontmatter.tags && selectedMeeting.frontmatter.tags.length > 0 && (
                    <>
                      <Separator />
                      <div>
                        <h3 className="mb-2 font-semibold">Tags</h3>
                        <div className="flex flex-wrap gap-2">
                          {(selectedMeeting.frontmatter.tags as string[]).map((tag) => (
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
                      <div>Path: <code className="rounded bg-muted px-1">{selectedMeeting.relativePath}</code></div>
                    </div>
                  </div>
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        ) : (
          <div className="flex h-full items-center justify-center text-muted-foreground">
            Select a meeting to view details
          </div>
        )}
      </div>
    </div>
  )
}
