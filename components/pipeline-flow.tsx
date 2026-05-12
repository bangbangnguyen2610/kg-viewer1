"use client"

import * as React from "react"
import {
  ReactFlow,
  Background,
  Controls,
  Handle,
  Position,
  type Node,
  type Edge,
} from "@xyflow/react"
import "@xyflow/react/dist/style.css"
import { FileText, GitBranch, Inbox, Package } from "lucide-react"

interface PipelineStats {
  meetings: number
  extractions: number
  pendingReview: number
  entities: number
}

interface CustomNodeData extends Record<string, unknown> {
  label: string
  count: number
  icon: React.ComponentType<{ className?: string }>
  color: string
  href: string
}

function CustomNode({ data }: { data: CustomNodeData }) {
  const Icon = data.icon

  return (
    <div
      className={`rounded-lg border-2 bg-card p-4 shadow-md transition-shadow hover:shadow-lg cursor-pointer min-w-[120px] ${data.color}`}
    >
      <Handle type="target" position={Position.Left} className="!bg-primary" />
      <div className="flex flex-col items-center gap-2">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
          <Icon className="h-5 w-5" />
        </div>
        <div className="text-sm font-medium">{data.label}</div>
        <div className="text-2xl font-bold">{data.count}</div>
      </div>
      <Handle type="source" position={Position.Right} className="!bg-primary" />
    </div>
  )
}

const nodeTypes = {
  custom: CustomNode,
}

interface PipelineFlowProps {
  stats: PipelineStats
  onNodeClick?: (nodeId: string) => void
}

export function PipelineFlow({ stats, onNodeClick }: PipelineFlowProps) {
  const nodes: Node<CustomNodeData>[] = [
    {
      id: "sources",
      type: "custom",
      position: { x: 0, y: 100 },
      data: {
        label: "Sources",
        count: stats.meetings,
        icon: FileText,
        color: "border-blue-500",
        href: "/meetings",
      },
    },
    {
      id: "extract",
      type: "custom",
      position: { x: 200, y: 100 },
      data: {
        label: "Extractions",
        count: stats.extractions,
        icon: GitBranch,
        color: "border-purple-500",
        href: "/extractions",
      },
    },
    {
      id: "review",
      type: "custom",
      position: { x: 400, y: 100 },
      data: {
        label: "Review",
        count: stats.pendingReview,
        icon: Inbox,
        color: stats.pendingReview > 0 ? "border-orange-500" : "border-green-500",
        href: "/review",
      },
    },
    {
      id: "kg",
      type: "custom",
      position: { x: 600, y: 100 },
      data: {
        label: "KG",
        count: stats.entities,
        icon: Package,
        color: "border-green-500",
        href: "/entities",
      },
    },
  ]

  const edges: Edge[] = [
    {
      id: "e1-2",
      source: "sources",
      target: "extract",
      animated: true,
      style: { stroke: "hsl(var(--primary))" },
    },
    {
      id: "e2-3",
      source: "extract",
      target: "review",
      animated: true,
      style: { stroke: "hsl(var(--primary))" },
    },
    {
      id: "e3-4",
      source: "review",
      target: "kg",
      animated: true,
      style: { stroke: "hsl(var(--primary))" },
    },
  ]

  return (
    <div className="h-[250px] w-full rounded-lg border bg-card">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodeClick={(_, node) => onNodeClick?.(node.id)}
        fitView
        fitViewOptions={{ padding: 0.3 }}
        proOptions={{ hideAttribution: true }}
        nodesDraggable={false}
        nodesConnectable={false}
        zoomOnScroll={false}
        panOnScroll={false}
        panOnDrag={false}
        zoomOnPinch={false}
        zoomOnDoubleClick={false}
      >
        <Background color="hsl(var(--muted-foreground))" gap={20} size={1} />
      </ReactFlow>
    </div>
  )
}
