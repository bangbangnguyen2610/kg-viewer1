// API endpoint for live extraction logs
// GET - retrieve logs, POST - add new log

import { NextRequest, NextResponse } from 'next/server'

// In-memory store for logs (resets on server restart)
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

// Global state
let currentSession: ExtractionSession = {
  runId: '',
  status: 'idle',
  logs: [],
  entities: [],
  stats: { totalEntities: 0, autoApproved: 0, needsReview: 0 }
}

export async function GET() {
  return NextResponse.json(currentSession)
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { action, ...data } = body

    switch (action) {
      case 'start':
        // Start new extraction session
        currentSession = {
          runId: `run-${Date.now()}`,
          status: 'running',
          meeting: data.meeting,
          startedAt: new Date().toISOString(),
          logs: [{
            id: `log-${Date.now()}`,
            timestamp: new Date().toISOString(),
            type: 'info',
            message: `🚀 Extraction started for: ${data.meeting}`
          }],
          entities: [],
          stats: { totalEntities: 0, autoApproved: 0, needsReview: 0 }
        }
        break

      case 'log':
        // Add log entry
        currentSession.logs.push({
          id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
          timestamp: new Date().toISOString(),
          type: data.type || 'info',
          message: data.message,
          data: data.data
        })
        break

      case 'entity':
        // Add extracted entity
        currentSession.entities.push(data.entity)
        currentSession.stats.totalEntities++
        if (data.entity.confidence >= 0.95) {
          currentSession.stats.autoApproved++
        } else {
          currentSession.stats.needsReview++
        }
        currentSession.logs.push({
          id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
          timestamp: new Date().toISOString(),
          type: 'entity',
          message: `📦 Extracted: ${data.entity.name} (${data.entity.type}) - ${(data.entity.confidence * 100).toFixed(0)}%`,
          data: data.entity
        })
        break

      case 'complete':
        // Mark session as complete
        currentSession.status = 'completed'
        currentSession.completedAt = new Date().toISOString()
        currentSession.logs.push({
          id: `log-${Date.now()}`,
          timestamp: new Date().toISOString(),
          type: 'complete',
          message: `✅ Extraction completed! Total: ${currentSession.stats.totalEntities} entities (${currentSession.stats.autoApproved} auto-approved, ${currentSession.stats.needsReview} needs review)`
        })
        break

      case 'error':
        currentSession.status = 'error'
        currentSession.logs.push({
          id: `log-${Date.now()}`,
          timestamp: new Date().toISOString(),
          type: 'error',
          message: `❌ Error: ${data.message}`
        })
        break

      case 'reset':
        currentSession = {
          runId: '',
          status: 'idle',
          logs: [],
          entities: [],
          stats: { totalEntities: 0, autoApproved: 0, needsReview: 0 }
        }
        break
    }

    return NextResponse.json({ success: true, session: currentSession })
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to process log' },
      { status: 500 }
    )
  }
}
