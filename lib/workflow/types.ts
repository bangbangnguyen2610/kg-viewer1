// Workflow Types - Based on Agent Brain Agentic Workflow Architecture

export type StepType =
  | 'input'      // Read data (meeting transcript)
  | 'llm'        // Call LLM for extraction
  | 'validator'  // Check output quality
  | 'checkpoint' // Human review gate
  | 'output'     // Save results

export type StepStatus =
  | 'pending'
  | 'running'
  | 'completed'
  | 'failed'
  | 'waiting_approval' // For checkpoint steps

export interface WorkflowStep {
  id: string
  name: string
  type: StepType
  description: string
  config: StepConfig
}

export interface StepConfig {
  // For 'input' step
  sourceType?: 'meeting' | 'file' | 'api'

  // For 'llm' step
  prompt?: string
  model?: string
  temperature?: number

  // For 'validator' step
  validators?: ValidatorConfig[]

  // For 'checkpoint' step
  approvalType?: 'manual' | 'auto'
  autoApproveThreshold?: number // confidence >= this -> auto approve
  timeout?: number // in seconds

  // For 'output' step
  outputPath?: string
  createExtractionLog?: boolean
}

export interface ValidatorConfig {
  type: 'confidence' | 'struct' | 'regex' | 'required_fields'
  threshold?: number
  pattern?: string
  fields?: string[]
}

export interface WorkflowDefinition {
  id: string
  name: string
  description: string
  version: string
  steps: WorkflowStep[]
}

export interface WorkflowRun {
  id: string
  workflowId: string
  status: 'pending' | 'running' | 'completed' | 'failed' | 'paused'
  currentStepIndex: number
  startedAt: string
  completedAt?: string
  input: WorkflowInput
  stepResults: StepResult[]
  error?: string
}

export interface WorkflowInput {
  meetingPath?: string
  meetingTitle?: string
  options?: Record<string, unknown>
}

export interface StepResult {
  stepId: string
  status: StepStatus
  startedAt: string
  completedAt?: string
  input?: unknown
  output?: unknown
  error?: string
  metrics?: {
    durationMs: number
    tokensUsed?: number
  }
}

// Events emitted during workflow execution
export type WorkflowEventType =
  | 'workflow.started'
  | 'workflow.completed'
  | 'workflow.failed'
  | 'workflow.paused'
  | 'step.started'
  | 'step.completed'
  | 'step.failed'
  | 'checkpoint.raised'
  | 'checkpoint.approved'
  | 'checkpoint.rejected'
  | 'entities.extracted'

export interface WorkflowEvent {
  type: WorkflowEventType
  runId: string
  timestamp: string
  stepId?: string
  data?: unknown
}

// Extracted entity from LLM step
export interface ExtractedEntity {
  type: string
  name: string
  aliases?: string[]
  confidence: number
  properties?: Record<string, unknown>
  mentions?: string[]
  relations?: EntityRelation[]
}

export interface EntityRelation {
  type: string
  target: string
  confidence: number
}

export interface ExtractionResult {
  entities: ExtractedEntity[]
  relations: EntityRelation[]
  metadata: {
    model: string
    promptVersion: string
    tokensUsed: number
    extractedAt: string
  }
}
