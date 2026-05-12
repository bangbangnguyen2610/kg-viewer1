// POST /api/vault/meeting - Read meeting content
import { NextRequest, NextResponse } from 'next/server'
import * as fs from 'fs/promises'
import * as path from 'path'
import matter from 'gray-matter'

const VAULT_PATH = process.env.VAULT_PATH || 'C:/Users/admin/Downloads/bb-hub/bb-ai-automation/bb-gearvn-ai-automation/testknowledgehubv3/kg-workspace/kg-vault'

export async function POST(request: NextRequest) {
  try {
    const { path: meetingPath } = await request.json()

    if (!meetingPath) {
      return NextResponse.json(
        { error: 'path is required' },
        { status: 400 }
      )
    }

    // Resolve full path
    const fullPath = path.isAbsolute(meetingPath)
      ? meetingPath
      : path.join(VAULT_PATH, meetingPath)

    // Security check - ensure path is within vault
    const normalizedPath = path.normalize(fullPath)
    if (!normalizedPath.startsWith(path.normalize(VAULT_PATH))) {
      return NextResponse.json(
        { error: 'Invalid path - must be within vault' },
        { status: 403 }
      )
    }

    // Check if file exists
    try {
      await fs.access(fullPath)
    } catch {
      return NextResponse.json(
        { error: 'Meeting file not found' },
        { status: 404 }
      )
    }

    // Read and parse file
    const fileContent = await fs.readFile(fullPath, 'utf-8')
    const { data: frontmatter, content } = matter(fileContent)

    return NextResponse.json({
      path: meetingPath,
      content,
      metadata: frontmatter,
    })
  } catch (error) {
    console.error('Error reading meeting:', error)
    return NextResponse.json(
      { error: 'Failed to read meeting' },
      { status: 500 }
    )
  }
}
