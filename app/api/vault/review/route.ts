import { NextResponse } from "next/server"
import { createVaultReader } from "@/lib/vault-reader"

export async function GET() {
  try {
    const reader = createVaultReader()
    const pendingReview = reader.getPendingReview()
    return NextResponse.json(pendingReview)
  } catch (error) {
    console.error("Error fetching review queue:", error)
    return NextResponse.json(
      { error: "Failed to fetch review queue" },
      { status: 500 }
    )
  }
}
