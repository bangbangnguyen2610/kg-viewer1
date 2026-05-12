import { NextRequest, NextResponse } from "next/server"
import { createVaultWriter } from "@/lib/vault-writer"

interface ActionRequestBody {
  action: string
  path?: string
  entityType?: string
  reason?: string
  updates?: Record<string, unknown>
  targetPath?: string
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json() as ActionRequestBody
    const { action, path, entityType, reason, updates } = body

    const writer = createVaultWriter()

    switch (action) {
      case "approve": {
        if (!path || !entityType) {
          return NextResponse.json(
            { error: "Missing path or entityType" },
            { status: 400 }
          )
        }
        const result = writer.approveEntity(path, entityType)
        if (!result.success) {
          return NextResponse.json(
            { error: result.error },
            { status: 500 }
          )
        }
        return NextResponse.json({
          success: true,
          newPath: result.newPath,
        })
      }

      case "reject": {
        if (!path) {
          return NextResponse.json(
            { error: "Missing path" },
            { status: 400 }
          )
        }
        const result = writer.rejectEntity(path, reason)
        if (!result.success) {
          return NextResponse.json(
            { error: result.error },
            { status: 500 }
          )
        }
        return NextResponse.json({ success: true })
      }

      case "updateType": {
        if (!path || !entityType) {
          return NextResponse.json(
            { error: "Missing path or entityType" },
            { status: 400 }
          )
        }
        const result = writer.updateEntityType(path, entityType)
        if (!result.success) {
          return NextResponse.json(
            { error: result.error },
            { status: 500 }
          )
        }
        return NextResponse.json({ success: true })
      }

      case "update": {
        if (!path) {
          return NextResponse.json(
            { error: "Missing path" },
            { status: 400 }
          )
        }
        if (!updates || typeof updates !== 'object') {
          return NextResponse.json(
            { error: "Missing or invalid updates object" },
            { status: 400 }
          )
        }
        const result = writer.updateEntity(path, updates)
        if (!result.success) {
          return NextResponse.json(
            { error: result.error },
            { status: 500 }
          )
        }
        return NextResponse.json({ success: true })
      }

      case "merge": {
        const { targetPath } = body
        if (!path || !targetPath) {
          return NextResponse.json(
            { error: "Missing path or targetPath" },
            { status: 400 }
          )
        }
        const mergeResult = writer.mergeEntity(path, targetPath)
        if (!mergeResult.success) {
          return NextResponse.json(
            { error: mergeResult.error },
            { status: 500 }
          )
        }
        return NextResponse.json({ success: true })
      }

      default:
        return NextResponse.json(
          { error: "Unknown action" },
          { status: 400 }
        )
    }
  } catch (error) {
    console.error("Error performing action:", error)
    return NextResponse.json(
      { error: "Failed to perform action" },
      { status: 500 }
    )
  }
}
