// POST /api/workflow/save - Save extracted entities to D1 database
import { NextRequest, NextResponse } from 'next/server'
import { ExtractedEntity, EntityRelation } from '@/lib/workflow/types'
import { insertEntity, insertRelation, executeD1, escapeString } from '@/lib/d1-client'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { runId, meetingId, meetingPath, autoApproved, needsReview, createLog, relations } = body

    const savedEntityIds: string[] = []
    const savedRelationIds: string[] = []
    const now = new Date().toISOString()

    // Map to store entity names to IDs for relation linking
    const entityNameToId: Record<string, string> = {}

    // Save all entities (both auto-approved and needs-review)
    const allEntities = [
      ...(autoApproved as ExtractedEntity[]).map(e => ({ ...e, status: 'approved' })),
      ...(needsReview as ExtractedEntity[]).map(e => ({ ...e, status: 'pending_review' })),
    ]

    for (const entity of allEntities) {
      const entityId = await insertEntity({
        id: crypto.randomUUID(),
        type_slug: entity.type,
        name: entity.name,
        name_normalized: entity.name.toLowerCase().replace(/\s+/g, '-'),
        description: entity.mentions?.join('\n') || '',
        properties: entity.properties ? JSON.stringify(entity.properties) : undefined,
        tags: undefined,
        aliases: entity.aliases ? JSON.stringify(entity.aliases) : undefined,
        source_type: 'meeting',
        source_id: meetingId || runId,
        extracted_at: now,
        confidence: entity.confidence,
        extraction_model: 'gemini-1.5-flash',
        is_verified: entity.confidence >= 0.95 ? 1 : 0,
        is_active: 1,
        created_by: 'extraction-workflow',
      })
      savedEntityIds.push(entityId)
      entityNameToId[entity.name] = entityId

      // Extract inline relations from entity
      if (entity.relations) {
        for (const rel of entity.relations) {
          // We'll link these after all entities are saved
          savedRelationIds.push(`pending:${entity.name}:${rel.type}:${rel.target}`)
        }
      }
    }

    // Save standalone relations
    if (relations && Array.isArray(relations)) {
      for (const rel of relations as EntityRelation[]) {
        const srcId = entityNameToId[(rel as any).source] || (rel as any).source
        const tgtId = entityNameToId[rel.target] || rel.target

        const relationId = await insertRelation({
          id: crypto.randomUUID(),
          src_entity_id: srcId,
          tgt_entity_id: tgtId,
          relation_slug: rel.type,
          properties: undefined,
          source_type: 'meeting',
          source_id: meetingId || runId,
          confidence: rel.confidence,
          extracted_at: now,
          is_active: 1,
        })
        savedRelationIds.push(relationId)
      }
    }

    // Create extraction log in D1
    if (createLog) {
      await executeD1(`
        INSERT INTO extraction_logs (
          id, run_id, meeting_id, source_file, model_used, prompt_version,
          entities_count, relations_count, status, created_at, completed_at
        ) VALUES (
          '${crypto.randomUUID()}',
          '${escapeString(runId)}',
          ${meetingId ? `'${escapeString(meetingId)}'` : 'NULL'},
          ${meetingPath ? `'${escapeString(meetingPath)}'` : 'NULL'},
          'gemini-1.5-flash',
          '1.0.0',
          ${savedEntityIds.length},
          ${savedRelationIds.length},
          'completed',
          '${now}',
          '${now}'
        )
      `)
    }

    console.log(`[Save] Run ${runId}: Saved ${savedEntityIds.length} entities, ${savedRelationIds.length} relations`)

    return NextResponse.json({
      success: true,
      savedEntities: savedEntityIds,
      savedRelations: savedRelationIds,
      summary: {
        total: savedEntityIds.length,
        autoApproved: (autoApproved as ExtractedEntity[]).length,
        needsReview: (needsReview as ExtractedEntity[]).length,
        relations: savedRelationIds.length,
      },
    })
  } catch (error) {
    console.error('Save error:', error)
    return NextResponse.json(
      { error: 'Failed to save entities', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}

// Old filesystem functions removed - now using D1 database via AI Hub API
