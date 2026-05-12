import { NextRequest, NextResponse } from "next/server"
import { getEntities, getEntityById, searchEntities, KGEntity } from "@/lib/d1-client"

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const type = searchParams.get("type")
    const id = searchParams.get("id")
    const search = searchParams.get("search")
    const limit = searchParams.get("limit")
    const offset = searchParams.get("offset")

    // Get single entity by ID
    if (id) {
      const entity = await getEntityById(id)
      if (!entity) {
        return NextResponse.json(
          { error: "Entity not found" },
          { status: 404 }
        )
      }
      return NextResponse.json(entity)
    }

    // Search entities
    if (search) {
      const entities = await searchEntities(search, limit ? parseInt(limit) : 20)
      return NextResponse.json(entities)
    }

    // Get entities by type or all
    const entities = await getEntities({
      type: type || undefined,
      limit: limit ? parseInt(limit) : undefined,
      offset: offset ? parseInt(offset) : undefined,
      isActive: true,
    })

    // Transform to match old format for backward compatibility
    const transformed = entities.map((e: KGEntity) => ({
      id: e.id,
      path: `/entities/${e.type_slug}/${e.name}`,
      relativePath: `entities/${e.type_slug}/${e.name}.md`,
      filename: e.name,
      frontmatter: {
        type: e.type_slug,
        name: e.name,
        description: e.description,
        aliases: e.aliases ? JSON.parse(e.aliases) : [],
        tags: e.tags ? JSON.parse(e.tags) : [],
        confidence: e.confidence,
        verified: e.is_verified === 1,
        extraction_date: e.extracted_at,
        source_type: e.source_type,
        source_id: e.source_id,
        ...(e.properties ? JSON.parse(e.properties) : {}),
      },
      content: e.description || "",
    }))

    return NextResponse.json(transformed)
  } catch (error) {
    console.error("Error fetching entities:", error)
    return NextResponse.json(
      { error: "Failed to fetch entities", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    )
  }
}
