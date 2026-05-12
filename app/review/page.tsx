"use client"

import * as React from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Check,
  X,
  GitMerge,
  ChevronRight,
  Clock,
  AlertCircle,
  User,
  Building2,
  ShoppingBag,
  Tag,
  RefreshCw,
  Save,
  Edit3,
  Undo,
  Search,
} from "lucide-react"

interface MergeTarget {
  path: string
  relativePath: string
  frontmatter: {
    name: string
    type: string
    confidence: number
    aliases?: string[]
  }
}

interface ReviewItem {
  path: string
  relativePath: string
  filename: string
  frontmatter: {
    type: string
    name: string
    confidence: number
    verified?: boolean
    extracted_from?: string
    department?: string
    role?: string
    aliases?: string[]
    [key: string]: unknown
  }
  content: string
}

const typeIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  person: User,
  organization: Building2,
  product: ShoppingBag,
  brand: Tag,
  competitor: Building2,
  issue: AlertCircle,
}

const entityTypes = [
  "person",
  "brand",
  "product",
  "competitor",
  "issue",
  "task",
  "decision",
  "category",
  "channel",
  "showroom",
  "kpi",
]

export default function ReviewPage() {
  const [items, setItems] = React.useState<ReviewItem[]>([])
  const [selectedItem, setSelectedItem] = React.useState<ReviewItem | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [actionLoading, setActionLoading] = React.useState<string | null>(null)

  // Edit state
  const [isEditing, setIsEditing] = React.useState(false)
  const [editedName, setEditedName] = React.useState("")
  const [editedType, setEditedType] = React.useState("")
  const [editedConfidence, setEditedConfidence] = React.useState(0)
  const [editedDepartment, setEditedDepartment] = React.useState("")
  const [editedRole, setEditedRole] = React.useState("")
  const [editedContent, setEditedContent] = React.useState("")
  const [hasChanges, setHasChanges] = React.useState(false)

  // Merge state
  const [showMergeDialog, setShowMergeDialog] = React.useState(false)
  const [mergeTargets, setMergeTargets] = React.useState<MergeTarget[]>([])
  const [mergeSearchTerm, setMergeSearchTerm] = React.useState("")
  const [loadingMergeTargets, setLoadingMergeTargets] = React.useState(false)

  const fetchItems = React.useCallback(() => {
    setLoading(true)
    fetch("/api/vault/review")
      .then((r) => r.json())
      .then((data) => {
        setItems(data)
        if (data.length > 0 && !selectedItem) {
          setSelectedItem(data[0])
          initEditState(data[0])
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  React.useEffect(() => {
    fetchItems()
  }, [fetchItems])

  const initEditState = (item: ReviewItem) => {
    setEditedName(item.frontmatter.name || "")
    setEditedType(item.frontmatter.type || "")
    setEditedConfidence(item.frontmatter.confidence || 0)
    setEditedDepartment(item.frontmatter.department || "")
    setEditedRole(item.frontmatter.role || "")
    setEditedContent(item.content || "")
    setHasChanges(false)
    setIsEditing(false)
  }

  const handleSelectItem = (item: ReviewItem) => {
    if (hasChanges) {
      if (!confirm("Bạn có thay đổi chưa lưu. Bỏ qua?")) {
        return
      }
    }
    setSelectedItem(item)
    initEditState(item)
  }

  const handleEdit = () => {
    setIsEditing(true)
  }

  const handleCancelEdit = () => {
    if (selectedItem) {
      initEditState(selectedItem)
    }
  }

  const checkChanges = () => {
    if (!selectedItem) return false
    return (
      editedName !== selectedItem.frontmatter.name ||
      editedType !== selectedItem.frontmatter.type ||
      editedConfidence !== selectedItem.frontmatter.confidence ||
      editedDepartment !== (selectedItem.frontmatter.department || "") ||
      editedRole !== (selectedItem.frontmatter.role || "") ||
      editedContent !== selectedItem.content
    )
  }

  React.useEffect(() => {
    setHasChanges(checkChanges())
  }, [editedName, editedType, editedConfidence, editedDepartment, editedRole, editedContent])

  const handleSave = async () => {
    if (!selectedItem) return

    setActionLoading("save")
    try {
      const res = await fetch("/api/vault/actions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update",
          path: selectedItem.relativePath,
          updates: {
            name: editedName,
            type: editedType,
            confidence: editedConfidence,
            department: editedDepartment || undefined,
            role: editedRole || undefined,
            content: editedContent,
          },
        }),
      })

      if (res.ok) {
        // Update local state
        const updatedItem = {
          ...selectedItem,
          frontmatter: {
            ...selectedItem.frontmatter,
            name: editedName,
            type: editedType,
            confidence: editedConfidence,
            department: editedDepartment,
            role: editedRole,
          },
          content: editedContent,
        }
        setSelectedItem(updatedItem)
        setItems(prev => prev.map(i =>
          i.relativePath === selectedItem.relativePath ? updatedItem : i
        ))
        setHasChanges(false)
        setIsEditing(false)
      } else {
        const error = await res.json()
        alert(`Lỗi: ${error.error}`)
      }
    } catch (error) {
      console.error("Error saving:", error)
      alert("Lỗi khi lưu")
    } finally {
      setActionLoading(null)
    }
  }

  const handleApprove = async () => {
    if (!selectedItem) return

    // Save changes first if any
    if (hasChanges) {
      await handleSave()
    }

    setActionLoading("approve")
    try {
      const res = await fetch("/api/vault/actions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "approve",
          path: selectedItem.relativePath,
          entityType: editedType || selectedItem.frontmatter.type,
        }),
      })

      if (res.ok) {
        setItems((prev) => prev.filter((i) => i.relativePath !== selectedItem.relativePath))
        const remaining = items.filter(i => i.relativePath !== selectedItem.relativePath)
        if (remaining.length > 0) {
          setSelectedItem(remaining[0])
          initEditState(remaining[0])
        } else {
          setSelectedItem(null)
        }
      } else {
        const error = await res.json()
        alert(`Lỗi approve: ${error.error}`)
      }
    } catch (error) {
      console.error("Error approving:", error)
      alert("Lỗi khi approve")
    } finally {
      setActionLoading(null)
    }
  }

  const handleReject = async () => {
    if (!selectedItem) return

    const reason = window.prompt("Lý do reject (không bắt buộc):")
    setActionLoading("reject")
    try {
      const res = await fetch("/api/vault/actions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "reject",
          path: selectedItem.relativePath,
          reason,
        }),
      })

      if (res.ok) {
        setItems((prev) => prev.filter((i) => i.relativePath !== selectedItem.relativePath))
        const remaining = items.filter(i => i.relativePath !== selectedItem.relativePath)
        if (remaining.length > 0) {
          setSelectedItem(remaining[0])
          initEditState(remaining[0])
        } else {
          setSelectedItem(null)
        }
      } else {
        const error = await res.json()
        alert(`Lỗi reject: ${error.error}`)
      }
    } catch (error) {
      console.error("Error rejecting:", error)
      alert("Lỗi khi reject")
    } finally {
      setActionLoading(null)
    }
  }

  const openMergeDialog = async () => {
    if (!selectedItem) return

    setShowMergeDialog(true)
    setLoadingMergeTargets(true)
    setMergeSearchTerm("")

    try {
      // Fetch existing entities of the same type
      const entityType = editedType || selectedItem.frontmatter.type
      const res = await fetch(`/api/vault/entities?type=${entityType}`)
      const entities = await res.json()

      // Filter out current item
      const filtered = entities.filter(
        (e: MergeTarget) => e.relativePath !== selectedItem.relativePath
      )
      setMergeTargets(filtered)
    } catch (error) {
      console.error("Error fetching merge targets:", error)
      setMergeTargets([])
    } finally {
      setLoadingMergeTargets(false)
    }
  }

  const handleMerge = async (targetPath: string, targetName: string) => {
    if (!selectedItem) return

    if (!confirm(`Merge "${selectedItem.frontmatter.name}" vào "${targetName}"?\n\nThao tác này sẽ:\n- Gộp aliases và mentions vào entity đích\n- Xóa entity hiện tại`)) {
      return
    }

    setActionLoading("merge")
    try {
      const res = await fetch("/api/vault/actions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "merge",
          path: selectedItem.relativePath,
          targetPath: targetPath,
        }),
      })

      if (res.ok) {
        setShowMergeDialog(false)
        setItems((prev) => prev.filter((i) => i.relativePath !== selectedItem.relativePath))
        const remaining = items.filter(i => i.relativePath !== selectedItem.relativePath)
        if (remaining.length > 0) {
          setSelectedItem(remaining[0])
          initEditState(remaining[0])
        } else {
          setSelectedItem(null)
        }
      } else {
        const error = await res.json()
        alert(`Lỗi merge: ${error.error}`)
      }
    } catch (error) {
      console.error("Error merging:", error)
      alert("Lỗi khi merge")
    } finally {
      setActionLoading(null)
    }
  }

  const filteredMergeTargets = mergeTargets.filter((t) =>
    t.frontmatter.name.toLowerCase().includes(mergeSearchTerm.toLowerCase()) ||
    t.frontmatter.aliases?.some(a => a.toLowerCase().includes(mergeSearchTerm.toLowerCase()))
  )

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.95) return "text-green-500"
    if (confidence >= 0.9) return "text-blue-500"
    if (confidence >= 0.85) return "text-yellow-500"
    return "text-red-500"
  }

  const getConfidenceBadge = (confidence: number) => {
    if (confidence >= 0.95) return "success"
    if (confidence >= 0.9) return "default"
    if (confidence >= 0.85) return "warning"
    return "destructive"
  }

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Loading review queue...</div>
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4">
        <Check className="h-16 w-16 text-green-500" />
        <h2 className="text-2xl font-bold">All caught up!</h2>
        <p className="text-muted-foreground">Không có items cần review</p>
        <Button onClick={fetchItems} variant="outline">
          <RefreshCw className="mr-2 h-4 w-4" />
          Refresh
        </Button>
      </div>
    )
  }

  return (
    <div className="flex h-full gap-6">
      {/* List */}
      <div className="w-80 flex-shrink-0">
        <Card className="h-full">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Review Queue</CardTitle>
                <CardDescription>{items.length} items cần duyệt</CardDescription>
              </div>
              <Button size="sm" variant="outline" onClick={fetchItems}>
                <RefreshCw className="h-4 w-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <ScrollArea className="h-[calc(100vh-240px)]">
              <div className="space-y-1 p-3">
                {items.map((item) => {
                  const Icon = typeIcons[item.frontmatter.type] || AlertCircle
                  const isSelected = selectedItem?.relativePath === item.relativePath

                  return (
                    <div
                      key={item.relativePath}
                      className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 transition-colors ${
                        isSelected ? "border-primary bg-accent" : "hover:bg-accent/50"
                      }`}
                      onClick={() => handleSelectItem(item)}
                    >
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-muted">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-medium truncate text-sm">{item.frontmatter.name}</div>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <span className="capitalize">{item.frontmatter.type}</span>
                          <span className={getConfidenceColor(item.frontmatter.confidence)}>
                            {(item.frontmatter.confidence * 100).toFixed(0)}%
                          </span>
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    </div>
                  )
                })}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      </div>

      {/* Detail & Edit */}
      <div className="flex-1">
        {selectedItem ? (
          <Card className="h-full">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  {isEditing ? (
                    <input
                      type="text"
                      value={editedName}
                      onChange={(e) => setEditedName(e.target.value)}
                      className="text-2xl font-bold bg-transparent border-b-2 border-primary focus:outline-none w-full"
                    />
                  ) : (
                    <CardTitle className="text-2xl">{selectedItem.frontmatter.name}</CardTitle>
                  )}
                  <CardDescription className="mt-2 flex items-center gap-2 flex-wrap">
                    {isEditing ? (
                      <select
                        value={editedType}
                        onChange={(e) => setEditedType(e.target.value)}
                        className="rounded border bg-background px-2 py-1 text-sm"
                      >
                        {entityTypes.map(t => (
                          <option key={t} value={t}>{t}</option>
                        ))}
                      </select>
                    ) : (
                      <Badge variant="secondary" className="capitalize">
                        {selectedItem.frontmatter.type}
                      </Badge>
                    )}
                    {isEditing ? (
                      <div className="flex items-center gap-1">
                        <span className="text-xs">Confidence:</span>
                        <input
                          type="number"
                          min="0"
                          max="1"
                          step="0.01"
                          value={editedConfidence}
                          onChange={(e) => setEditedConfidence(parseFloat(e.target.value))}
                          className="w-16 rounded border bg-background px-2 py-1 text-sm"
                        />
                      </div>
                    ) : (
                      <Badge variant={getConfidenceBadge(selectedItem.frontmatter.confidence) as any}>
                        Confidence: {(selectedItem.frontmatter.confidence * 100).toFixed(0)}%
                      </Badge>
                    )}
                    {hasChanges && (
                      <Badge variant="outline" className="text-orange-500 border-orange-500">
                        Chưa lưu
                      </Badge>
                    )}
                  </CardDescription>
                </div>
                <div className="flex gap-2">
                  {isEditing ? (
                    <>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleCancelEdit}
                        disabled={actionLoading !== null}
                      >
                        <Undo className="mr-1 h-4 w-4" />
                        Hủy
                      </Button>
                      <Button
                        size="sm"
                        onClick={handleSave}
                        disabled={actionLoading !== null || !hasChanges}
                      >
                        {actionLoading === "save" ? (
                          <RefreshCw className="mr-1 h-4 w-4 animate-spin" />
                        ) : (
                          <Save className="mr-1 h-4 w-4" />
                        )}
                        Lưu
                      </Button>
                    </>
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleEdit}
                    >
                      <Edit3 className="mr-1 h-4 w-4" />
                      Sửa
                    </Button>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[calc(100vh-380px)]">
                <div className="space-y-4">
                  {/* Properties */}
                  <div>
                    <h3 className="mb-2 font-semibold">Properties</h3>
                    <div className="rounded-lg border">
                      <table className="w-full text-sm">
                        <tbody>
                          {(selectedItem.frontmatter.type === "person" || editedType === "person") && (
                            <>
                              <tr className="border-b">
                                <td className="px-4 py-2 font-medium text-muted-foreground w-32">Department</td>
                                <td className="px-4 py-2">
                                  {isEditing ? (
                                    <input
                                      type="text"
                                      value={editedDepartment}
                                      onChange={(e) => setEditedDepartment(e.target.value)}
                                      className="w-full rounded border bg-background px-2 py-1"
                                      placeholder="VD: Sales, Marketing..."
                                    />
                                  ) : (
                                    selectedItem.frontmatter.department || "-"
                                  )}
                                </td>
                              </tr>
                              <tr className="border-b">
                                <td className="px-4 py-2 font-medium text-muted-foreground">Role</td>
                                <td className="px-4 py-2">
                                  {isEditing ? (
                                    <input
                                      type="text"
                                      value={editedRole}
                                      onChange={(e) => setEditedRole(e.target.value)}
                                      className="w-full rounded border bg-background px-2 py-1"
                                      placeholder="VD: Manager, Developer..."
                                    />
                                  ) : (
                                    selectedItem.frontmatter.role || "-"
                                  )}
                                </td>
                              </tr>
                            </>
                          )}
                          <tr className="border-b">
                            <td className="px-4 py-2 font-medium text-muted-foreground">Extracted from</td>
                            <td className="px-4 py-2">
                              <code className="text-xs bg-muted px-1 rounded">
                                {selectedItem.frontmatter.extracted_from || "-"}
                              </code>
                            </td>
                          </tr>
                          <tr>
                            <td className="px-4 py-2 font-medium text-muted-foreground">Aliases</td>
                            <td className="px-4 py-2">
                              {selectedItem.frontmatter.aliases?.join(", ") || "-"}
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <Separator />

                  {/* Content */}
                  <div>
                    <h3 className="mb-2 font-semibold">Content</h3>
                    {isEditing ? (
                      <textarea
                        value={editedContent}
                        onChange={(e) => setEditedContent(e.target.value)}
                        className="w-full h-48 rounded-lg border bg-muted/50 p-4 text-sm font-mono resize-none focus:outline-none focus:ring-2 focus:ring-ring"
                      />
                    ) : (
                      <div className="rounded-lg border bg-muted/50 p-4">
                        <pre className="whitespace-pre-wrap text-sm">{selectedItem.content || "No content"}</pre>
                      </div>
                    )}
                  </div>

                  {/* File Info */}
                  <Separator />
                  <div>
                    <h3 className="mb-2 font-semibold">File Info</h3>
                    <div className="text-sm text-muted-foreground">
                      <code className="rounded bg-muted px-1">{selectedItem.relativePath}</code>
                    </div>
                  </div>
                </div>
              </ScrollArea>

              {/* Action buttons */}
              <Separator className="my-4" />
              <div className="flex justify-between">
                <Button
                  variant="destructive"
                  onClick={handleReject}
                  disabled={actionLoading !== null}
                >
                  <X className="mr-1 h-4 w-4" />
                  Reject
                </Button>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={openMergeDialog}
                    disabled={actionLoading !== null}
                  >
                    <GitMerge className="mr-1 h-4 w-4" />
                    Merge
                  </Button>
                  <Button
                    onClick={handleApprove}
                    disabled={actionLoading !== null}
                    className="bg-green-600 hover:bg-green-700"
                  >
                    {actionLoading === "approve" ? (
                      <RefreshCw className="mr-1 h-4 w-4 animate-spin" />
                    ) : (
                      <Check className="mr-1 h-4 w-4" />
                    )}
                    Approve
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="flex h-full items-center justify-center text-muted-foreground">
            Chọn một item để review
          </div>
        )}
      </div>

      {/* Merge Dialog */}
      <Dialog open={showMergeDialog} onOpenChange={setShowMergeDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <GitMerge className="h-5 w-5" />
              Merge Entity
            </DialogTitle>
            <DialogDescription>
              Chọn entity đích để merge "{selectedItem?.frontmatter.name}" vào.
              Aliases và mentions sẽ được gộp lại.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Tìm entity..."
                value={mergeSearchTerm}
                onChange={(e) => setMergeSearchTerm(e.target.value)}
                className="w-full rounded-lg border bg-background pl-10 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            {/* Targets list */}
            <ScrollArea className="h-[300px]">
              {loadingMergeTargets ? (
                <div className="flex items-center justify-center py-8">
                  <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              ) : filteredMergeTargets.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  {mergeTargets.length === 0
                    ? `Không có entity "${selectedItem?.frontmatter.type}" nào khác để merge`
                    : "Không tìm thấy entity phù hợp"}
                </div>
              ) : (
                <div className="space-y-2 pr-4">
                  {filteredMergeTargets.map((target) => (
                    <div
                      key={target.relativePath}
                      className="flex items-center justify-between p-3 rounded-lg border hover:bg-accent cursor-pointer transition-colors"
                      onClick={() => handleMerge(target.relativePath, target.frontmatter.name)}
                    >
                      <div className="flex-1 min-w-0">
                        <div className="font-medium">{target.frontmatter.name}</div>
                        <div className="text-xs text-muted-foreground">
                          {target.frontmatter.aliases?.length
                            ? `Aliases: ${target.frontmatter.aliases.join(", ")}`
                            : "No aliases"}
                        </div>
                        <div className="text-xs text-muted-foreground mt-1">
                          <code>{target.relativePath}</code>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-xs">
                          {(target.frontmatter.confidence * 100).toFixed(0)}%
                        </Badge>
                        <GitMerge className="h-4 w-4 text-muted-foreground" />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
