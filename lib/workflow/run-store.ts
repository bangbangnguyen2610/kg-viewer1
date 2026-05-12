// Store for workflow runs (moved from route.ts to avoid export issues)
import { WorkflowRun, WorkflowEvent } from './types'

// Store active runs in memory (in production, use Redis/DB)
const activeRuns = new Map<string, WorkflowRun>()
const runEvents = new Map<string, WorkflowEvent[]>()

export function setRun(runId: string, run: WorkflowRun) {
  activeRuns.set(runId, run)
}

export function getRun(runId: string): WorkflowRun | undefined {
  return activeRuns.get(runId)
}

export function getAllRuns(): WorkflowRun[] {
  return Array.from(activeRuns.values())
}

export function updateRun(runId: string, updates: Partial<WorkflowRun>) {
  const run = activeRuns.get(runId)
  if (run) {
    Object.assign(run, updates)
    activeRuns.set(runId, run)
  }
}

export function setEvents(runId: string, events: WorkflowEvent[]) {
  runEvents.set(runId, events)
}

export function getEvents(runId: string): WorkflowEvent[] {
  return runEvents.get(runId) || []
}

export function addEvent(runId: string, event: WorkflowEvent) {
  const events = runEvents.get(runId) || []
  events.push(event)
  runEvents.set(runId, events)
}
