// POST /api/workflow/extract - LLM extraction step
// This endpoint calls Gemini to extract entities from meeting content

import { NextRequest, NextResponse } from 'next/server'
import { GoogleGenerativeAI } from '@google/generative-ai'
import { ExtractionResult, ExtractedEntity } from '@/lib/workflow/types'

const GEMINI_API_KEY = process.env.GEMINI_API_KEY

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { content, prompt, model, temperature, runId } = body

    console.log(`[Extract] Run ${runId}: Starting extraction`)

    const meetingContent = typeof content === 'object' ? content.content : content

    if (!meetingContent) {
      return NextResponse.json({ error: 'No content to extract' }, { status: 400 })
    }

    let result: ExtractionResult

    // Use Gemini if API key is available, otherwise fallback to pattern matching
    if (GEMINI_API_KEY) {
      console.log(`[Extract] Using Gemini API`)
      result = await extractWithGemini(meetingContent, prompt, runId)
    } else {
      console.log(`[Extract] No GEMINI_API_KEY, using pattern matching`)
      result = extractWithPatterns(meetingContent, runId)
    }

    console.log(`[Extract] Run ${runId}: Extracted ${result.entities.length} entities`)

    return NextResponse.json(result)
  } catch (error) {
    console.error('Extraction error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Extraction failed' },
      { status: 500 }
    )
  }
}

async function extractWithGemini(
  content: string,
  systemPrompt: string,
  runId: string
): Promise<ExtractionResult> {
  const genAI = new GoogleGenerativeAI(GEMINI_API_KEY!)
  const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' })

  const extractionPrompt = `${systemPrompt || getDefaultPrompt()}

## Meeting Transcript:
${content}

## Instructions:
Extract entities and return ONLY valid JSON (no markdown, no code blocks). Format:
{
  "entities": [
    {
      "type": "person|product|brand|competitor|task|decision|issue|showroom",
      "name": "Entity name",
      "aliases": [],
      "confidence": 0.0-1.0,
      "properties": {},
      "mentions": ["Quote from transcript"]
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
}`

  const result = await model.generateContent(extractionPrompt)
  const response = result.response
  const text = response.text()

  // Parse JSON from response
  let parsed: { entities: ExtractedEntity[]; relations: any[] }
  try {
    // Try to extract JSON from the response (handle markdown code blocks)
    const jsonMatch = text.match(/\{[\s\S]*\}/)
    if (jsonMatch) {
      parsed = JSON.parse(jsonMatch[0])
    } else {
      throw new Error('No JSON found in response')
    }
  } catch (parseError) {
    console.error('Failed to parse Gemini response:', text)
    // Fallback to pattern matching if parsing fails
    return extractWithPatterns(content, runId)
  }

  return {
    entities: parsed.entities || [],
    relations: parsed.relations || [],
    metadata: {
      model: 'gemini-1.5-flash',
      promptVersion: '1.0.0',
      tokensUsed: text.length, // Approximate
      extractedAt: new Date().toISOString(),
    },
  }
}

function getDefaultPrompt(): string {
  return `Bạn là KG Extraction Agent. Nhiệm vụ: đọc transcript meeting và extract entities.

## Ontology Types
- person: Người được nhắc đến (tên, vai trò, department)
- product: Sản phẩm cụ thể (tên, brand, category)
- brand: Thương hiệu (tên, country, categories)
- competitor: Đối thủ cạnh tranh
- task: Công việc cần làm (action item)
- decision: Quyết định được đưa ra
- issue: Vấn đề được nêu ra
- showroom: Cửa hàng/chi nhánh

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
4. Extract relations giữa entities nếu rõ ràng`
}

// Fallback pattern-based extraction
function extractWithPatterns(content: string, runId: string): ExtractionResult {
  const entities: ExtractedEntity[] = []

  if (!content) {
    return {
      entities: [],
      relations: [],
      metadata: {
        model: 'pattern-matching',
        promptVersion: '1.0.0',
        tokensUsed: 0,
        extractedAt: new Date().toISOString(),
      },
    }
  }

  // Extract products (tech product patterns)
  const productPatterns = [
    /(?:Razer|Logitech|Gigabyte|ASUS|MSI|Dell|HP|Lenovo)\s+[A-Za-z0-9\-\s]+(?:V\d+)?/gi,
    /(?:RTX|GTX|RX)\s*\d{4}(?:\s*Ti)?/gi,
    /(?:Core\s*i[3579]|Ryzen\s*[3579])\s*\d{4,5}[A-Z]*/gi,
  ]

  const foundProducts = new Set<string>()
  for (const pattern of productPatterns) {
    const matches = content.matchAll(pattern)
    for (const match of matches) {
      const product = match[0]?.trim()
      if (product && product.length > 3) {
        foundProducts.add(product)
      }
    }
  }

  foundProducts.forEach((name) => {
    entities.push({
      type: 'product',
      name,
      confidence: 0.90 + Math.random() * 0.10,
      mentions: findMentions(content, name).slice(0, 2),
      properties: { brand: name.split(' ')[0] },
    })
  })

  // Extract brands
  const brandKeywords = ['Razer', 'Logitech', 'Gigabyte', 'ASUS', 'MSI', 'Dell', 'HP', 'Lenovo', 'Apple', 'Samsung']
  brandKeywords.forEach((brand) => {
    if (content.includes(brand)) {
      entities.push({
        type: 'brand',
        name: brand,
        confidence: 0.95 + Math.random() * 0.05,
        mentions: findMentions(content, brand).slice(0, 2),
        properties: {},
      })
    }
  })

  // Extract showrooms
  const locationPatterns = [/(?:Hoàng Hoa Thám|Kha Vạn Cân|Nguyễn Cửu Vân|Trần Hưng Đạo|Thái Hà)/gi]
  const foundLocations = new Set<string>()
  for (const pattern of locationPatterns) {
    const matches = content.matchAll(pattern)
    for (const match of matches) {
      foundLocations.add(match[0].trim())
    }
  }

  foundLocations.forEach((name) => {
    entities.push({
      type: 'showroom',
      name,
      confidence: 0.92 + Math.random() * 0.08,
      mentions: findMentions(content, name).slice(0, 1),
      properties: {},
    })
  })

  return {
    entities,
    relations: [],
    metadata: {
      model: 'pattern-matching',
      promptVersion: '1.0.0',
      tokensUsed: 0,
      extractedAt: new Date().toISOString(),
    },
  }
}

function findMentions(content: string, term: string): string[] {
  const mentions: string[] = []
  const lines = content.split('\n')

  for (const line of lines) {
    if (line.toLowerCase().includes(term.toLowerCase())) {
      mentions.push(line.trim().substring(0, 100))
    }
  }

  return mentions
}
