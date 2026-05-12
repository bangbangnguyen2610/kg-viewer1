// Predefined Workflow Definitions

import { WorkflowDefinition } from './types'

/**
 * KG Extraction Workflow
 *
 * Flow: Input → Extract (LLM) → Validate → Checkpoint → Output
 *
 * This workflow extracts entities from meeting transcripts using Claude,
 * validates the results, and routes to human review or auto-approve.
 */
export const KG_EXTRACTION_WORKFLOW: WorkflowDefinition = {
  id: 'kg-extraction-v1',
  name: 'KG Entity Extraction',
  description: 'Extract entities from meeting transcript using Claude, validate, and save to KG',
  version: '1.0.0',
  steps: [
    {
      id: 'input',
      name: 'Read Meeting',
      type: 'input',
      description: 'Đọc meeting transcript từ vault',
      config: {
        sourceType: 'meeting',
      },
    },
    {
      id: 'extract',
      name: 'Extract Entities',
      type: 'llm',
      description: 'Gọi Claude để extract entities theo ontology',
      config: {
        model: 'claude-opus-4-5',
        temperature: 0.3,
        prompt: `Bạn là KG Extraction Agent. Nhiệm vụ: đọc transcript meeting và extract entities.

## Ontology Types
- person: Người được nhắc đến (tên, vai trò, department)
- product: Sản phẩm cụ thể (tên, brand, category)
- brand: Thương hiệu (tên, country, categories)
- competitor: Đối thủ cạnh tranh
- task: Công việc cần làm (action item)
- decision: Quyết định được đưa ra
- issue: Vấn đề được nêu ra
- showroom: Cửa hàng/chi nhánh

## Output Format (JSON)
{
  "entities": [
    {
      "type": "person|product|brand|...",
      "name": "Tên entity",
      "aliases": ["Tên khác nếu có"],
      "confidence": 0.0-1.0,
      "properties": { "key": "value" },
      "mentions": ["Quote từ transcript làm evidence"]
    }
  ],
  "relations": [
    {
      "type": "relation_type",
      "source": "entity_name",
      "target": "entity_name",
      "confidence": 0.0-1.0
    }
  ]
}

## Confidence Guidelines
- 1.0: Tên rõ ràng, được nhắc nhiều lần
- 0.95+: Tên rõ, context đầy đủ
- 0.90-0.94: Có thể suy luận từ context
- 0.85-0.89: Cần human review
- <0.85: Không chắc chắn, skip

## Rules
1. Chỉ extract entities có trong transcript
2. Mỗi entity cần ít nhất 1 mention làm evidence
3. Không hallucinate - nếu không chắc thì đặt confidence thấp
4. Extract relations giữa entities nếu rõ ràng`,
      },
    },
    {
      id: 'validate',
      name: 'Validate Results',
      type: 'validator',
      description: 'Kiểm tra kết quả extraction',
      config: {
        validators: [
          {
            type: 'struct',
            fields: ['entities'],
          },
          {
            type: 'confidence',
            threshold: 0.85,
          },
        ],
      },
    },
    {
      id: 'checkpoint',
      name: 'Review Gate',
      type: 'checkpoint',
      description: 'Route entities theo confidence threshold',
      config: {
        approvalType: 'auto',
        autoApproveThreshold: 0.95, // >= 0.95 auto approve, < 0.95 cần review
        timeout: 86400, // 24 hours
      },
    },
    {
      id: 'output',
      name: 'Save to KG',
      type: 'output',
      description: 'Lưu entities vào review-queue hoặc entities folder',
      config: {
        outputPath: 'kg-vault',
        createExtractionLog: true,
      },
    },
  ],
}

// Export all workflows
export const WORKFLOWS: Record<string, WorkflowDefinition> = {
  'kg-extraction-v1': KG_EXTRACTION_WORKFLOW,
}

export function getWorkflow(id: string): WorkflowDefinition | undefined {
  return WORKFLOWS[id]
}

export function listWorkflows(): WorkflowDefinition[] {
  return Object.values(WORKFLOWS)
}
