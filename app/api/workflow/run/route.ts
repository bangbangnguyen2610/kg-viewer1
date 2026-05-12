// POST /api/workflow/run - Start a workflow execution
import { NextRequest, NextResponse } from 'next/server'
import { KG_EXTRACTION_WORKFLOW } from '@/lib/workflow/definitions'
import { WorkflowRun, WorkflowEvent } from '@/lib/workflow/types'

// Store active runs in memory (in production, use Redis/DB)
const activeRuns = new Map<string, WorkflowRun>()
const runEvents = new Map<string, WorkflowEvent[]>()

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { meetingPath, meetingTitle } = body

    if (!meetingPath) {
      return NextResponse.json(
        { error: 'meetingPath is required' },
        { status: 400 }
      )
    }

    // Create new run
    const runId = `run-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
    const run: WorkflowRun = {
      id: runId,
      workflowId: KG_EXTRACTION_WORKFLOW.id,
      status: 'pending',
      currentStepIndex: 0,
      startedAt: new Date().toISOString(),
      input: { meetingPath, meetingTitle },
      stepResults: [],
    }

    activeRuns.set(runId, run)
    runEvents.set(runId, [])

    // Return immediately, client will poll for status
    return NextResponse.json({
      runId,
      status: 'pending',
      workflow: {
        id: KG_EXTRACTION_WORKFLOW.id,
        name: KG_EXTRACTION_WORKFLOW.name,
        steps: KG_EXTRACTION_WORKFLOW.steps.map((s) => ({
          id: s.id,
          name: s.name,
          type: s.type,
        })),
      },
    })
  } catch (error) {
    console.error('Error starting workflow:', error)
    return NextResponse.json(
      { error: 'Failed to start workflow' },
      { status: 500 }
    )
  }
}

// GET /api/workflow/run?id=xxx - Get run status
export async function GET(request: NextRequest) {
  const runId = request.nextUrl.searchParams.get('id')

  if (!runId) {
    // List all runs
    const runs = Array.from(activeRuns.values())
    return NextResponse.json({ runs })
  }

  const run = activeRuns.get(runId)
  if (!run) {
    return NextResponse.json({ error: 'Run not found' }, { status: 404 })
  }

  const events = runEvents.get(runId) || []

  return NextResponse.json({ run, events })
}

// Helper to update run (called from other endpoints)
export function updateRun(runId: string, updates: Partial<WorkflowRun>) {
  const run = activeRuns.get(runId)
  if (run) {
    Object.assign(run, updates)
    activeRuns.set(runId, run)
  }
}

export function addEvent(runId: string, event: WorkflowEvent) {
  const events = runEvents.get(runId) || []
  events.push(event)
  runEvents.set(runId, events)
}

export function getRun(runId: string): WorkflowRun | undefined {
  return activeRuns.get(runId)
}
