import { NextRequest, NextResponse } from "next/server"
import { getMeetings, getMeetingById, Meeting } from "@/lib/d1-client"

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const type = searchParams.get("type")
    const id = searchParams.get("id")
    const status = searchParams.get("status")
    const limit = searchParams.get("limit")
    const offset = searchParams.get("offset")

    // Get single meeting by ID
    if (id) {
      const meeting = await getMeetingById(id)
      if (!meeting) {
        return NextResponse.json(
          { error: "Meeting not found" },
          { status: 404 }
        )
      }
      return NextResponse.json(meeting)
    }

    // Get meetings with filters
    const meetings = await getMeetings({
      type: type || undefined,
      status: status || undefined,
      limit: limit ? parseInt(limit) : undefined,
      offset: offset ? parseInt(offset) : undefined,
    })

    // Transform to match old format for backward compatibility
    const transformed = meetings.map((m: Meeting) => ({
      id: m.id,
      path: `/meetings/${m.meeting_type}/${m.slug}`,
      relativePath: `meetings/${m.meeting_type}/${m.slug}.md`,
      filename: m.slug,
      frontmatter: {
        type: m.meeting_type,
        title: m.title,
        date: m.meeting_date,
        department: m.department,
        showroom: m.showroom_code,
        extraction_status: m.extraction_status,
        entities_count: m.entities_count,
        relations_count: m.relations_count,
      },
      content: m.summary || "",
    }))

    return NextResponse.json(transformed)
  } catch (error) {
    console.error("Error fetching meetings:", error)
    return NextResponse.json(
      { error: "Failed to fetch meetings", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    )
  }
}
