import { NextResponse } from "next/server"
import { createVaultReader } from "@/lib/vault-reader"

export async function GET() {
  try {
    const reader = createVaultReader()
    const activity = reader.getRecentActivity(10)
    return NextResponse.json(activity)
  } catch (error) {
    console.error("Error fetching activity:", error)
    return NextResponse.json(
      { error: "Failed to fetch activity" },
      { status: 500 }
    )
  }
}
