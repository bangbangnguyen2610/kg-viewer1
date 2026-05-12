"use client"

import * as React from "react"
import {
  ReactFlow,
  Node,
  Edge,
  Background,
  Controls,
  useNodesState,
  useEdgesState,
  MarkerType,
  Position,
  Handle,
} from "@xyflow/react"
import "@xyflow/react/dist/style.css"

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

interface ExtractionGraphProps {
  history: ExtractionHistory[]
  onNodeClick?: (nodeId: string, nodeType: string) => void
}

// Color mapping for entity types
const typeColors: Record<string, string> = {
  person: "#3b82f6",
  brand: "#8b5cf6",
  product: "#10b981",
  competitor: "#f59e0b",
  showroom: "#06b6d4",
  issue: "#ef4444",
  task: "#84cc16",
  decision: "#ec4899",
  category: "#6366f1",
  channel: "#14b8a6",
  kpi: "#f472b6",
}

// Custom node with Handles for edges
const SourceNode = ({ data }: { data: any }) => (
  <div
    className="px-4 py-3 rounded-xl shadow-xl text-center cursor-pointer transition-transform hover:scale-105 relative"
    style={{
      background: "linear-gradient(135deg, #1e3a5f 0%, #2d5a87 100%)",
      border: "3px solid #60a5fa",
      minWidth: "160px",
    }}
  >
    <Handle type="target" position={Position.Left} style={{ background: "#60a5fa" }} />
    <div className="text-lg mb-1">📄</div>
    <div className="text-xs text-blue-300 mb-1">SOURCE DOCUMENT</div>
    <div className="text-sm font-bold text-white truncate max-w-[150px]">{data.label}</div>
    <Handle type="source" position={Position.Right} style={{ background: "#60a5fa" }} />
  </div>
)

const ExtractionNode = ({ data }: { data: any }) => (
  <div
    className="px-4 py-3 rounded-xl shadow-xl text-center cursor-pointer transition-transform hover:scale-105 relative"
    style={{
      background: "linear-gradient(135deg, #7c2d12 0%, #c2410c 100%)",
      border: "3px solid #fb923c",
      minWidth: "140px",
    }}
  >
    <Handle type="target" position={Position.Left} style={{ background: "#fb923c" }} />
    <div className="text-lg mb-1">⚡</div>
    <div className="text-xs text-orange-300 mb-1">EXTRACTION RUN</div>
    <div className="text-sm font-bold text-white">{data.label}</div>
    <div className="text-xs text-orange-200 mt-1">{data.date}</div>
    <Handle type="source" position={Position.Right} style={{ background: "#fb923c" }} />
  </div>
)

const EntityNode = ({ data }: { data: any }) => {
  const confColor = data.confidence >= 0.95 ? "#22c55e" :
                    data.confidence >= 0.90 ? "#eab308" : "#ef4444"

  return (
    <div
      className="px-3 py-2 rounded-lg shadow-lg text-center cursor-pointer transition-transform hover:scale-105 relative"
      style={{
        background: `linear-gradient(135deg, ${data.color}40 0%, ${data.color}60 100%)`,
        border: `2px solid ${data.color}`,
        minWidth: "100px",
        maxWidth: "140px",
      }}
    >
      <Handle type="target" position={Position.Left} style={{ background: data.color }} />
      <div className="text-xs font-bold text-white truncate">{data.label}</div>
      <div className="flex items-center justify-center gap-1 mt-1">
        <span className="text-[10px] text-slate-300 capitalize">{data.type}</span>
        <span
          className="text-[10px] font-bold px-1 rounded"
          style={{ backgroundColor: confColor, color: "#000" }}
        >
          {(data.confidence * 100).toFixed(0)}%
        </span>
      </div>
      <Handle type="source" position={Position.Right} style={{ background: data.color }} />
    </div>
  )
}

const nodeTypes = {
  source: SourceNode,
  extraction: ExtractionNode,
  entity: EntityNode,
}

export function ExtractionGraph({ history, onNodeClick }: ExtractionGraphProps) {
  const [nodes, setNodes, onNodesChange] = useNodesState([] as Node[])
  const [edges, setEdges, onEdgesChange] = useEdgesState([] as Edge[])

  React.useEffect(() => {
    if (!history || history.length === 0) return

    const newNodes: Node[] = []
    const newEdges: Edge[] = []

    const sourceX = 50
    const extractionX = 300
    const entityStartX = 550
    const entitySpacingX = 180
    const entityRowHeight = 55

    let currentY = 50

    history.forEach((run, runIdx) => {
      const runStartY = currentY

      // Source node
      const sourceId = `source-${runIdx}`
      newNodes.push({
        id: sourceId,
        type: "source",
        data: { label: run.sourceTitle },
        position: { x: sourceX, y: currentY },
      })

      // Extraction node
      const extractionId = `extraction-${runIdx}`
      newNodes.push({
        id: extractionId,
        type: "extraction",
        data: {
          label: run.runId.split("_").pop() || run.runId,
          date: run.date,
          count: run.totalEntities,
        },
        position: { x: extractionX, y: currentY },
      })

      // Edge: Source → Extraction (THICK LINE)
      newEdges.push({
        id: `e-s-e-${runIdx}`,
        source: sourceId,
        target: extractionId,
        animated: true,
        style: {
          stroke: "#60a5fa",
          strokeWidth: 4,
        },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: "#60a5fa",
          width: 25,
          height: 25,
        },
      })

      // Entity nodes
      const entitiesPerRow = 3
      const entities = run.entitiesExtracted.slice(0, 12)

      entities.forEach((entity, entityIdx) => {
        const col = entityIdx % entitiesPerRow
        const row = Math.floor(entityIdx / entitiesPerRow)

        const entityId = `entity-${runIdx}-${entityIdx}`
        const entityX = entityStartX + col * entitySpacingX
        const entityY = runStartY + row * entityRowHeight

        newNodes.push({
          id: entityId,
          type: "entity",
          data: {
            label: entity.name,
            type: entity.type,
            confidence: entity.confidence,
            color: typeColors[entity.type] || "#64748b",
          },
          position: { x: entityX, y: entityY },
        })

        // Edge: Extraction → Entity (COLORED LINE)
        newEdges.push({
          id: `e-e-ent-${runIdx}-${entityIdx}`,
          source: extractionId,
          target: entityId,
          style: {
            stroke: typeColors[entity.type] || "#64748b",
            strokeWidth: 2,
          },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: typeColors[entity.type] || "#64748b",
            width: 15,
            height: 15,
          },
        })
      })

      const entityRows = Math.ceil(entities.length / entitiesPerRow)
      const runHeight = Math.max(80, entityRows * entityRowHeight) + 60
      currentY += runHeight
    })

    setNodes(newNodes)
    setEdges(newEdges)
  }, [history])

  const handleNodeClick = React.useCallback(
    (_: React.MouseEvent, node: Node) => {
      if (onNodeClick) {
        onNodeClick(node.id, node.type || "unknown")
      }
    },
    [onNodeClick]
  )

  if (!history || history.length === 0) {
    return (
      <div className="flex items-center justify-center h-[500px] text-muted-foreground border rounded-lg bg-slate-950">
        Chưa có extraction history
      </div>
    )
  }

  return (
    <div className="h-[600px] w-full rounded-lg border bg-slate-950">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeClick={handleNodeClick}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: 0.3 }}
        minZoom={0.3}
        maxZoom={1.5}
      >
        <Background color="#334155" gap={20} size={1} />
        <Controls className="bg-slate-800 border-slate-600 rounded-lg" showInteractive={false} />
      </ReactFlow>
    </div>
  )
}
