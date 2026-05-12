import { NextResponse } from "next/server"
import { createVaultReader } from "@/lib/vault-reader"

interface ExtractedEntity {
  type: string
  name: string
  confidence: number
  file?: string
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
  highConfidence: number
  mediumConfidence: number
  lowConfidence: number
}

function parseEntitiesFromContent(content: string): ExtractedEntity[] {
  const entities: ExtractedEntity[] = []

  // Parse list format: - **Name** (type) - 98.0%
  const listRegex = /- \*\*([^*]+)\*\* \(([^)]+)\) - ([\d.]+)%/g
  let match

  while ((match = listRegex.exec(content)) !== null) {
    const [, name, type, confidence] = match

    entities.push({
      type: type.trim().toLowerCase(),
      name: name.trim(),
      confidence: parseFloat(confidence) / 100,
    })
  }

  return entities
}

function extractSourceTitle(sourceMeeting: string): string {
  // Extract title from [[folder/filename]] format
  const match = sourceMeeting.match(/\[\[([^\]]+)\]\]/)
  if (match) {
    const path = match[1]
    const filename = path.split('/').pop() || path
    // Convert filename to readable title
    return filename
      .replace(/_/g, ' ')
      .replace(/^\d{4}-\d{2}-\d{2}\s*/, '') // Remove date prefix
  }
  return sourceMeeting
}

export async function GET() {
  try {
    const reader = createVaultReader()
    const extractions = reader.getExtractions()

    const history: ExtractionHistory[] = extractions.map(ext => {
      const entities = parseEntitiesFromContent(ext.content)
      const sourceMeeting = String(ext.frontmatter.source_meeting || '')

      // Count by confidence levels
      const highConfidence = entities.filter(e => e.confidence >= 0.95).length
      const mediumConfidence = entities.filter(e => e.confidence >= 0.90 && e.confidence < 0.95).length
      const lowConfidence = entities.filter(e => e.confidence < 0.90).length

      return {
        runId: ext.frontmatter.run_id || ext.filename,
        date: String(ext.frontmatter.date || ''),
        sourceMeeting,
        sourceTitle: extractSourceTitle(sourceMeeting),
        model: String(ext.frontmatter.model || 'Unknown'),
        status: ext.frontmatter.status || 'unknown',
        entitiesExtracted: entities,
        totalEntities: entities.length,
        highConfidence,
        mediumConfidence,
        lowConfidence,
      }
    })

    return NextResponse.json(history)
  } catch (error) {
    console.error("Error fetching history:", error)
    return NextResponse.json({ error: "Failed to fetch history" }, { status: 500 })
  }
}
