// Workflow Runner Engine
// Executes workflow steps sequentially, emits events for UI

import {
  WorkflowDefinition,
  WorkflowRun,
  WorkflowStep,
  StepResult,
  WorkflowEvent,
  WorkflowEventType,
  ExtractionResult,
  ExtractedEntity,
} from './types'

type EventCallback = (event: WorkflowEvent) => void

export class WorkflowRunner {
  private definition: WorkflowDefinition
  private run: WorkflowRun
  private eventCallbacks: EventCallback[] = []
  private abortController: AbortController | null = null

  constructor(definition: WorkflowDefinition) {
    this.definition = definition
    this.run = this.createRun()
  }

  private createRun(): WorkflowRun {
    return {
      id: `run-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      workflowId: this.definition.id,
      status: 'pending',
      currentStepIndex: 0,
      startedAt: new Date().toISOString(),
      input: {},
      stepResults: [],
    }
  }

  onEvent(callback: EventCallback): void {
    this.eventCallbacks.push(callback)
  }

  private emit(type: WorkflowEventType, stepId?: string, data?: unknown): void {
    const event: WorkflowEvent = {
      type,
      runId: this.run.id,
      timestamp: new Date().toISOString(),
      stepId,
      data,
    }
    this.eventCallbacks.forEach((cb) => cb(event))
  }

  async execute(input: { meetingPath: string; meetingTitle?: string }): Promise<WorkflowRun> {
    this.run.input = input
    this.run.status = 'running'
    this.abortController = new AbortController()

    this.emit('workflow.started', undefined, { input })

    try {
      for (let i = 0; i < this.definition.steps.length; i++) {
        if (this.abortController.signal.aborted) {
          throw new Error('Workflow aborted')
        }

        this.run.currentStepIndex = i
        const step = this.definition.steps[i]

        const result = await this.executeStep(step, i)
        this.run.stepResults.push(result)

        if (result.status === 'failed') {
          throw new Error(result.error || `Step ${step.id} failed`)
        }

        // If checkpoint needs approval, pause workflow
        if (result.status === 'waiting_approval') {
          this.run.status = 'paused'
          this.emit('workflow.paused', step.id, { reason: 'waiting_approval' })
          return this.run
        }
      }

      this.run.status = 'completed'
      this.run.completedAt = new Date().toISOString()
      this.emit('workflow.completed', undefined, { run: this.run })
    } catch (error) {
      this.run.status = 'failed'
      this.run.error = error instanceof Error ? error.message : 'Unknown error'
      this.emit('workflow.failed', undefined, { error: this.run.error })
    }

    return this.run
  }

  abort(): void {
    this.abortController?.abort()
  }

  private async executeStep(step: WorkflowStep, index: number): Promise<StepResult> {
    const startedAt = new Date().toISOString()
    this.emit('step.started', step.id, { step })

    try {
      let output: unknown
      const previousOutput = index > 0 ? this.run.stepResults[index - 1]?.output : this.run.input

      switch (step.type) {
        case 'input':
          output = await this.executeInputStep(step, this.run.input)
          break
        case 'llm':
          output = await this.executeLLMStep(step, previousOutput)
          break
        case 'validator':
          output = await this.executeValidatorStep(step, previousOutput)
          break
        case 'checkpoint':
          return await this.executeCheckpointStep(step, previousOutput, startedAt)
        case 'output':
          output = await this.executeOutputStep(step, previousOutput)
          break
        default:
          throw new Error(`Unknown step type: ${step.type}`)
      }

      const result: StepResult = {
        stepId: step.id,
        status: 'completed',
        startedAt,
        completedAt: new Date().toISOString(),
        input: previousOutput,
        output,
        metrics: {
          durationMs: Date.now() - new Date(startedAt).getTime(),
        },
      }

      this.emit('step.completed', step.id, { result })
      return result
    } catch (error) {
      const result: StepResult = {
        stepId: step.id,
        status: 'failed',
        startedAt,
        completedAt: new Date().toISOString(),
        error: error instanceof Error ? error.message : 'Unknown error',
        metrics: {
          durationMs: Date.now() - new Date(startedAt).getTime(),
        },
      }

      this.emit('step.failed', step.id, { result })
      return result
    }
  }

  // Step Executors

  private async executeInputStep(
    step: WorkflowStep,
    input: { meetingPath?: string }
  ): Promise<{ content: string; metadata: Record<string, unknown> }> {
    if (!input.meetingPath) {
      throw new Error('Meeting path is required')
    }

    // Call API to read meeting content
    const response = await fetch('/api/vault/meeting', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: input.meetingPath }),
    })

    if (!response.ok) {
      throw new Error(`Failed to read meeting: ${response.statusText}`)
    }

    return response.json()
  }

  private async executeLLMStep(
    step: WorkflowStep,
    input: unknown
  ): Promise<ExtractionResult> {
    const { prompt, model = 'claude-opus-4-5', temperature = 0.3 } = step.config

    // Call extraction API which will use Claude
    const response = await fetch('/api/workflow/extract', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        content: input,
        prompt,
        model,
        temperature,
        runId: this.run.id,
      }),
    })

    if (!response.ok) {
      const error = await response.text()
      throw new Error(`LLM extraction failed: ${error}`)
    }

    const result: ExtractionResult = await response.json()
    this.emit('entities.extracted', step.id, {
      count: result.entities.length,
      entities: result.entities
    })

    return result
  }

  private async executeValidatorStep(
    step: WorkflowStep,
    input: unknown
  ): Promise<{ valid: boolean; issues: string[]; data: unknown }> {
    const extractionResult = input as ExtractionResult
    const { validators = [] } = step.config
    const issues: string[] = []

    for (const validator of validators) {
      switch (validator.type) {
        case 'struct':
          // Check required fields exist
          if (validator.fields) {
            for (const field of validator.fields) {
              if (!(field in extractionResult)) {
                issues.push(`Missing required field: ${field}`)
              }
            }
          }
          break

        case 'confidence':
          // Filter out low confidence entities
          const threshold = validator.threshold || 0.85
          const lowConfidence = extractionResult.entities.filter(
            (e) => e.confidence < threshold
          )
          if (lowConfidence.length > 0) {
            issues.push(
              `${lowConfidence.length} entities below confidence threshold ${threshold}`
            )
          }
          break
      }
    }

    return {
      valid: issues.length === 0,
      issues,
      data: extractionResult,
    }
  }

  private async executeCheckpointStep(
    step: WorkflowStep,
    input: unknown,
    startedAt: string
  ): Promise<StepResult> {
    const { approvalType = 'manual', autoApproveThreshold = 0.95 } = step.config
    const validationResult = input as { valid: boolean; issues: string[]; data: ExtractionResult }
    const extractionResult = validationResult.data

    // Categorize entities by confidence
    const autoApproved: ExtractedEntity[] = []
    const needsReview: ExtractedEntity[] = []
    const rejected: ExtractedEntity[] = []

    for (const entity of extractionResult.entities) {
      if (entity.confidence >= autoApproveThreshold) {
        autoApproved.push(entity)
      } else if (entity.confidence >= 0.85) {
        needsReview.push(entity)
      } else {
        rejected.push(entity)
      }
    }

    this.emit('checkpoint.raised', step.id, {
      autoApproved: autoApproved.length,
      needsReview: needsReview.length,
      rejected: rejected.length,
    })

    // If all entities are auto-approved, continue
    if (approvalType === 'auto' && needsReview.length === 0) {
      return {
        stepId: step.id,
        status: 'completed',
        startedAt,
        completedAt: new Date().toISOString(),
        input,
        output: {
          autoApproved,
          needsReview,
          rejected,
          decision: 'auto_approved',
        },
        metrics: {
          durationMs: Date.now() - new Date(startedAt).getTime(),
        },
      }
    }

    // Need human review
    return {
      stepId: step.id,
      status: 'waiting_approval',
      startedAt,
      input,
      output: {
        autoApproved,
        needsReview,
        rejected,
        decision: 'pending_review',
      },
      metrics: {
        durationMs: Date.now() - new Date(startedAt).getTime(),
      },
    }
  }

  private async executeOutputStep(
    step: WorkflowStep,
    input: unknown
  ): Promise<{ savedEntities: string[]; logPath: string }> {
    const checkpointResult = input as {
      autoApproved: ExtractedEntity[]
      needsReview: ExtractedEntity[]
      rejected: ExtractedEntity[]
    }

    // Save entities via API
    const response = await fetch('/api/workflow/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        runId: this.run.id,
        meetingPath: this.run.input.meetingPath,
        autoApproved: checkpointResult.autoApproved,
        needsReview: checkpointResult.needsReview,
        createLog: step.config.createExtractionLog,
      }),
    })

    if (!response.ok) {
      throw new Error(`Failed to save entities: ${response.statusText}`)
    }

    return response.json()
  }

  // Resume workflow after checkpoint approval
  async resume(approvedEntities: ExtractedEntity[]): Promise<WorkflowRun> {
    if (this.run.status !== 'paused') {
      throw new Error('Workflow is not paused')
    }

    // Update checkpoint result with approved entities
    const checkpointResult = this.run.stepResults[this.run.currentStepIndex]
    if (checkpointResult) {
      checkpointResult.status = 'completed'
      checkpointResult.completedAt = new Date().toISOString()
      checkpointResult.output = {
        ...(checkpointResult.output as object),
        approvedEntities,
        decision: 'manually_approved',
      }
    }

    this.emit('checkpoint.approved', this.definition.steps[this.run.currentStepIndex].id, {
      approvedCount: approvedEntities.length,
    })

    // Continue with remaining steps
    this.run.status = 'running'
    this.run.currentStepIndex++

    for (let i = this.run.currentStepIndex; i < this.definition.steps.length; i++) {
      this.run.currentStepIndex = i
      const step = this.definition.steps[i]
      const result = await this.executeStep(step, i)
      this.run.stepResults.push(result)

      if (result.status === 'failed') {
        this.run.status = 'failed'
        this.run.error = result.error
        this.emit('workflow.failed', undefined, { error: this.run.error })
        return this.run
      }
    }

    this.run.status = 'completed'
    this.run.completedAt = new Date().toISOString()
    this.emit('workflow.completed', undefined, { run: this.run })

    return this.run
  }

  getRun(): WorkflowRun {
    return this.run
  }
}

// Factory function
export function createWorkflowRunner(definition: WorkflowDefinition): WorkflowRunner {
  return new WorkflowRunner(definition)
}
