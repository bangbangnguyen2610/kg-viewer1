import { NextResponse } from "next/server"
import { createVaultReader } from "@/lib/vault-reader"

export async function GET() {
  try {
    const reader = createVaultReader()
    const extractions = reader.getExtractions()
    return NextResponse.json(extractions)
  } catch (error) {
    console.error("Error fetching extractions:", error)
    return NextResponse.json(
      { error: "Failed to fetch extractions" },
      { status: 500 }
    )
  }
}
