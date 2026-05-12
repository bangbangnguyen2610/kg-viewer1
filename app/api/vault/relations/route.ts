import { NextRequest, NextResponse } from "next/server"
import { getRelations, getRelationsForEntity, KGRelation } from "@/lib/d1-client"

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const type = searchParams.get("type")
    const entityId = searchParams.get("entityId")
    const srcId = searchParams.get("srcId")
    const tgtId = searchParams.get("tgtId")
    const limit = searchParams.get("limit")

    // Get relations for a specific entity (both incoming and outgoing)
    if (entityId) {
      const { outgoing, incoming } = await getRelationsForEntity(entityId)
      return NextResponse.json({
        outgoing: transformRelations(outgoing),
        incoming: transformRelations(incoming),
      })
    }

    // Get relations with filters
    const relations = await getRelations({
      type: type || undefined,
      srcId: srcId || undefined,
      tgtId: tgtId || undefined,
      limit: limit ? parseInt(limit) : undefined,
    })

    return NextResponse.json(transformRelations(relations))
  } catch (error) {
    console.error("Error fetching relations:", error)
    return NextResponse.json(
      { error: "Failed to fetch relations", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    )
  }
}

function transformRelations(relations: KGRelation[]) {
  return relations.map((r) => ({
    id: r.id,
    src_entity_id: r.src_entity_id,
    tgt_entity_id: r.tgt_entity_id,
    relation_type: r.relation_slug,
    properties: r.properties ? JSON.parse(r.properties) : {},
    source_type: r.source_type,
    source_id: r.source_id,
    confidence: r.confidence,
    extracted_at: r.extracted_at,
    is_active: r.is_active === 1,
    created_at: r.created_at,
  }))
}
