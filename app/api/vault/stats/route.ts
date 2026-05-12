import { NextResponse } from "next/server"
import { getStats } from "@/lib/d1-client"

export async function GET() {
  try {
    const stats = await getStats()

    // Transform to match old format for backward compatibility
    const transformed = {
      meetings: stats.meetings,
      extractions: stats.recentExtractions,
      entities: stats.entities,
      pendingReview: 0, // No pending review in D1 schema yet
      entityTypes: stats.entityTypes,
      relations: stats.relations,
      relationTypes: stats.relationTypes,
    }

    return NextResponse.json(transformed)
  } catch (error) {
    console.error("Error fetching stats:", error)
    return NextResponse.json(
      { error: "Failed to fetch stats", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    )
  }
}
