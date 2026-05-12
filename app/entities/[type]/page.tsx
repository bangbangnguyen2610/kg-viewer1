"use client"

import * as React from "react"
import { useParams } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import {
  User,
  Building2,
  ShoppingBag,
  Tag,
  ChevronRight,
  CheckCircle,
  Search,
  Package,
} from "lucide-react"

interface Entity {
  path: string
  relativePath: string
  filename: string
  frontmatter: {
    type: string
    name: string
    confidence: number
    verified?: boolean
    department?: string
    role?: string
    extraction_date?: string
    tags?: string[]
    [key: string]: string | number | boolean | string[] | undefined
  }
  content: string
}

const typeIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  person: User,
  organization: Building2,
  product: ShoppingBag,
  brand: Tag,
  competitor: Building2,
}

export default function EntityTypePage() {
  const params = useParams()
  const type = params.type as string
  const [entities, setEntities] = React.useState<Entity[]>([])
  const [selectedEntity, setSelectedEntity] = React.useState<Entity | null>(null)
  const [searchQuery, setSearchQuery] = React.useState("")
  const [loading, setLoading] = React.useState(true)

  React.useEffect(() => {
    fetch(`/api/vault/entities?type=${type}`)
      .then((r) => r.json())
      .then((data) => {
        setEntities(data)
        if (data.length > 0) {
          setSelectedEntity(data[0])
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [type])

  const filteredEntities = entities.filter((e) =>
    e.frontmatter.name.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const Icon = typeIcons[type] || Package

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Loading entities...</div>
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
              <Icon className="h-5 w-5" />
              <div>
                <CardTitle className="capitalize">{type}</CardTitle>
                <CardDescription>{entities.length} entities</CardDescription>
              </div>
            </div>
            <div className="relative mt-2">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-9 w-full rounded-md border bg-background pl-9 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <ScrollArea className="h-[calc(100vh-280px)]">
              <div className="space-y-1 p-3">
                {filteredEntities.map((entity) => {
                  const isSelected = selectedEntity?.relativePath === entity.relativePath

                  return (
                    <div
                      key={entity.relativePath}
                      className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 transition-colors ${
                        isSelected ? "border-primary bg-accent" : "hover:bg-accent/50"
                      }`}
                      onClick={() => setSelectedEntity(entity)}
                    >
                      <div className="flex-1 min-w-0">
                        <div className="font-medium truncate">{entity.frontmatter.name}</div>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          {entity.frontmatter.verified && (
                            <>
                              <CheckCircle className="h-3 w-3 text-green-500" />
                              <span>Verified</span>
                            </>
                          )}
                          {entity.frontmatter.department && (
                            <span>{entity.frontmatter.department}</span>
                          )}
                        </div>
                      </div>
                      <Badge variant="outline" className="text-xs">
                        {(entity.frontmatter.confidence * 100).toFixed(0)}%
                      </Badge>
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    </div>
                  )
                })}
                {filteredEntities.length === 0 && (
                  <div className="py-8 text-center text-sm text-muted-foreground">
                    {searchQuery ? "No matching entities" : "No entities found"}
                  </div>
                )}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      </div>

      {/* Detail */}
      <div className="flex-1">
        {selectedEntity ? (
          <Card className="h-full">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle className="text-2xl">{selectedEntity.frontmatter.name}</CardTitle>
                  <CardDescription className="mt-1">
                    <Badge variant="secondary" className="mr-2 capitalize">
                      {selectedEntity.frontmatter.type}
                    </Badge>
                    {selectedEntity.frontmatter.verified && (
                      <Badge variant="success">
                        <CheckCircle className="mr-1 h-3 w-3" />
                        Verified
                      </Badge>
                    )}
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[calc(100vh-280px)]">
                <div className="space-y-4">
                  {/* Properties */}
                  <div>
                    <h3 className="mb-2 font-semibold">Properties</h3>
                    <div className="rounded-lg border">
                      <table className="w-full text-sm">
                        <tbody>
                          {Object.entries(selectedEntity.frontmatter)
                            .filter(([key]) => !["tags", "type", "name"].includes(key))
                            .map(([key, value]) => (
                              <tr key={key} className="border-b last:border-0">
                                <td className="px-4 py-2 font-medium text-muted-foreground capitalize">
                                  {key.replace(/_/g, " ")}
                                </td>
                                <td className="px-4 py-2">
                                  {typeof value === "boolean" ? (
                                    value ? "Yes" : "No"
                                  ) : typeof value === "number" ? (
                                    value.toFixed(2)
                                  ) : Array.isArray(value) ? (
                                    value.join(", ")
                                  ) : (
                                    String(value || "-")
                                  )}
                                </td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <Separator />

                  {/* Content */}
                  <div>
                    <h3 className="mb-2 font-semibold">Content</h3>
                    <div className="rounded-lg border bg-muted/50 p-4">
                      <pre className="whitespace-pre-wrap text-sm">{selectedEntity.content || "No content"}</pre>
                    </div>
                  </div>

                  {/* Tags */}
                  {selectedEntity.frontmatter.tags && selectedEntity.frontmatter.tags.length > 0 && (
                    <>
                      <Separator />
                      <div>
                        <h3 className="mb-2 font-semibold">Tags</h3>
                        <div className="flex flex-wrap gap-2">
                          {(selectedEntity.frontmatter.tags as string[]).map((tag) => (
                            <Badge key={tag} variant="outline">
                              {tag}
                            </Badge>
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
                      <div>Path: <code className="rounded bg-muted px-1">{selectedEntity.relativePath}</code></div>
                    </div>
                  </div>
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        ) : (
          <div className="flex h-full items-center justify-center text-muted-foreground">
            Select an entity to view details
          </div>
        )}
      </div>
    </div>
  )
}
