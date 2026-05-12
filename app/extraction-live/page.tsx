'use client'

import React, { useState, useEffect, useRef } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Play,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Clock,
  Zap,
  FileText,
  User,
  Package,
  Building,
  AlertTriangle,
  Loader2
} from 'lucide-react'

interface LogEntry {
  id: string
  timestamp: string
  type: 'info' | 'step' | 'entity' | 'success' | 'error' | 'complete'
  message: string
  data?: any
}

interface ExtractionSession {
  runId: string
  status: 'idle' | 'running' | 'completed' | 'error'
  meeting?: string
  startedAt?: string
  completedAt?: string
  logs: LogEntry[]
  entities: any[]
  stats: {
    totalEntities: number
    autoApproved: number
    needsReview: number
  }
}

const typeIcons: Record<string, React.ReactNode> = {
  person: <User className="h-4 w-4" />,
  product: <Package className="h-4 w-4" />,
  brand: <Building className="h-4 w-4" />,
  competitor: <AlertTriangle className="h-4 w-4" />,
  showroom: <Building className="h-4 w-4" />,
  issue: <AlertTriangle className="h-4 w-4" />,
  decision: <CheckCircle2 className="h-4 w-4" />,
  task: <FileText className="h-4 w-4" />,
}

const typeColors: Record<string, string> = {
  person: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  product: 'bg-green-500/20 text-green-400 border-green-500/30',
  brand: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
  competitor: 'bg-red-500/20 text-red-400 border-red-500/30',
  showroom: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
  issue: 'bg-orange-500/20 text-orange-400 border-orange-500/30',
  decision: 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30',
  task: 'bg-pink-500/20 text-pink-400 border-pink-500/30',
}

export default function ExtractionLivePage() {
  const [session, setSession] = useState<ExtractionSession>({
    runId: '',
    status: 'idle',
    logs: [],
    entities: [],
    stats: { totalEntities: 0, autoApproved: 0, needsReview: 0 }
  })
  const [isPolling, setIsPolling] = useState(false) // Start with polling disabled
  const logsEndRef = useRef<HTMLDivElement>(null)

  // Initial fetch on mount
  useEffect(() => {
    const fetchInitial = async () => {
      try {
        const res = await fetch('/api/extraction-logs')
        const data = await res.json()
        setSession(data)
        // Only start polling if extraction is running
        if (data.status === 'running') {
          setIsPolling(true)
        }
      } catch (error) {
        console.error('Failed to fetch logs:', error)
      }
    }
    fetchInitial()
  }, [])

  // Poll for updates only when running
  useEffect(() => {
    if (!isPolling) return

    const interval = setInterval(async () => {
      try {
        const res = await fetch('/api/extraction-logs')
        const data = await res.json()
        setSession(data)
        // Stop polling if completed or error
        if (data.status === 'completed' || data.status === 'error') {
          setIsPolling(false)
        }
      } catch (error) {
        console.error('Failed to fetch logs:', error)
      }
    }, 1000) // Poll every 1 second (was 500ms)

    return () => clearInterval(interval)
  }, [isPolling])

  // Auto-scroll to bottom when new logs arrive
  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [session.logs])

  const handleReset = async () => {
    await fetch('/api/extraction-logs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'reset' })
    })
  }

  const getStatusBadge = () => {
    switch (session.status) {
      case 'idle':
        return <Badge variant="secondary" className="bg-gray-500/20 text-gray-400">Waiting...</Badge>
      case 'running':
        return <Badge className="bg-blue-500/20 text-blue-400 animate-pulse"><Loader2 className="h-3 w-3 mr-1 animate-spin" />Running</Badge>
      case 'completed':
        return <Badge className="bg-green-500/20 text-green-400"><CheckCircle2 className="h-3 w-3 mr-1" />Completed</Badge>
      case 'error':
        return <Badge variant="destructive"><XCircle className="h-3 w-3 mr-1" />Error</Badge>
    }
  }

  const getLogIcon = (type: string) => {
    switch (type) {
      case 'info': return <Zap className="h-4 w-4 text-blue-400" />
      case 'step': return <Play className="h-4 w-4 text-yellow-400" />
      case 'entity': return <Package className="h-4 w-4 text-green-400" />
      case 'success': return <CheckCircle2 className="h-4 w-4 text-green-400" />
      case 'error': return <XCircle className="h-4 w-4 text-red-400" />
      case 'complete': return <CheckCircle2 className="h-4 w-4 text-green-400" />
      default: return <FileText className="h-4 w-4 text-gray-400" />
    }
  }

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Zap className="h-6 w-6 text-yellow-400" />
              Live Extraction Monitor
            </h1>
            <p className="text-gray-400 mt-1">
              Realtime view of Claude's entity extraction process
            </p>
          </div>
          <div className="flex items-center gap-3">
            {getStatusBadge()}
            <Button
              variant="outline"
              size="sm"
              onClick={handleReset}
              className="border-gray-700 hover:bg-gray-800"
            >
              <RotateCcw className="h-4 w-4 mr-1" />
              Reset
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-4 gap-4">
          <Card className="bg-[#12121a] border-gray-800">
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-white">{session.stats.totalEntities}</div>
              <div className="text-sm text-gray-400">Total Entities</div>
            </CardContent>
          </Card>
          <Card className="bg-[#12121a] border-gray-800">
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-green-400">{session.stats.autoApproved}</div>
              <div className="text-sm text-gray-400">Auto-Approved (95%+)</div>
            </CardContent>
          </Card>
          <Card className="bg-[#12121a] border-gray-800">
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-yellow-400">{session.stats.needsReview}</div>
              <div className="text-sm text-gray-400">Needs Review</div>
            </CardContent>
          </Card>
          <Card className="bg-[#12121a] border-gray-800">
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-blue-400">{session.logs.length}</div>
              <div className="text-sm text-gray-400">Log Entries</div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-2 gap-6">
          {/* Live Logs */}
          <Card className="bg-[#12121a] border-gray-800">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Live Logs
                {session.status === 'running' && (
                  <span className="ml-2 h-2 w-2 bg-green-500 rounded-full animate-pulse" />
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[500px] overflow-y-auto space-y-2 font-mono text-sm bg-black/30 rounded-lg p-3">
                {session.logs.length === 0 ? (
                  <div className="text-gray-500 text-center py-8">
                    <Clock className="h-8 w-8 mx-auto mb-2 opacity-50" />
                    <p>Waiting for extraction to start...</p>
                    <p className="text-xs mt-1">Claude will push logs here in realtime</p>
                  </div>
                ) : (
                  session.logs.map((log) => (
                    <div
                      key={log.id}
                      className={`flex items-start gap-2 p-2 rounded ${
                        log.type === 'error' ? 'bg-red-500/10' :
                        log.type === 'complete' ? 'bg-green-500/10' :
                        log.type === 'entity' ? 'bg-blue-500/5' :
                        'bg-transparent'
                      }`}
                    >
                      {getLogIcon(log.type)}
                      <div className="flex-1">
                        <span className="text-gray-500 text-xs">
                          {new Date(log.timestamp).toLocaleTimeString()}
                        </span>
                        <p className="text-gray-200">{log.message}</p>
                      </div>
                    </div>
                  ))
                )}
                <div ref={logsEndRef} />
              </div>
            </CardContent>
          </Card>

          {/* Extracted Entities */}
          <Card className="bg-[#12121a] border-gray-800">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <Package className="h-5 w-5" />
                Extracted Entities
                <Badge variant="secondary" className="ml-2">{session.entities.length}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[500px] overflow-y-auto space-y-2">
                {session.entities.length === 0 ? (
                  <div className="text-gray-500 text-center py-8">
                    <Package className="h-8 w-8 mx-auto mb-2 opacity-50" />
                    <p>No entities extracted yet</p>
                  </div>
                ) : (
                  session.entities.map((entity, idx) => (
                    <div
                      key={idx}
                      className={`p-3 rounded-lg border ${typeColors[entity.type] || 'bg-gray-500/20 text-gray-400 border-gray-500/30'}`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          {typeIcons[entity.type] || <FileText className="h-4 w-4" />}
                          <span className="font-medium">{entity.name}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="text-xs">
                            {entity.type}
                          </Badge>
                          <span className={`text-xs font-mono ${
                            entity.confidence >= 0.95 ? 'text-green-400' : 'text-yellow-400'
                          }`}>
                            {(entity.confidence * 100).toFixed(0)}%
                          </span>
                        </div>
                      </div>
                      {entity.mentions?.[0] && (
                        <p className="text-xs text-gray-400 mt-1 truncate">
                          "{entity.mentions[0]}"
                        </p>
                      )}
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Session Info */}
        {session.runId && (
          <Card className="bg-[#12121a] border-gray-800">
            <CardContent className="p-4">
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-4">
                  <span className="text-gray-400">Run ID:</span>
                  <code className="text-blue-400">{session.runId}</code>
                </div>
                {session.meeting && (
                  <div className="flex items-center gap-4">
                    <span className="text-gray-400">Meeting:</span>
                    <code className="text-green-400">{session.meeting}</code>
                  </div>
                )}
                {session.startedAt && (
                  <div className="flex items-center gap-4">
                    <span className="text-gray-400">Started:</span>
                    <code className="text-gray-300">{new Date(session.startedAt).toLocaleTimeString()}</code>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
