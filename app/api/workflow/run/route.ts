// POST /api/workflow/run - Start a workflow execution
import { NextRequest, NextResponse } from 'next/server'
import { KG_EXTRACTION_WORKFLOW } from '@/lib/workflow/definitions'
import { WorkflowRun } from '@/lib/workflow/types'
import { setRun, getRun, getAllRuns, setEvents, getEvents } from '@/lib/workflow/run-store'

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

    setRun(runId, run)
    setEvents(runId, [])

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
    const runs = getAllRuns()
    return NextResponse.json({ runs })
  }

  const run = getRun(runId)
  if (!run) {
    return NextResponse.json({ error: 'Run not found' }, { status: 404 })
  }

  const events = getEvents(runId)

  return NextResponse.json({ run, events })
}
