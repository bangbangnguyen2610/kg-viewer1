/**
 * D1 Client Library for Knowledge Graph
 *
 * On Cloudflare Pages: Uses D1 binding directly (env.DB)
 * On local/fallback: Uses AI Hub API
 *
 * Resource: d1-gvn
 * Database: ab713775-ea2f-44fc-9cd2-991a21b7817f (gvn-knowledge-graph)
 */

import { getRequestContext } from '@cloudflare/next-on-pages'

// Configuration for AI Hub fallback
const AI_HUB_BASE_URL = process.env.AI_HUB_BASE_URL || 'https://ai-hub.gearvn.com/api'
const AI_HUB_API_KEY = process.env.AI_HUB_API_KEY || ''
const D1_RESOURCE_SLUG = process.env.D1_RESOURCE_SLUG || 'd1-gvn'
const D1_DATABASE_UUID = process.env.D1_DATABASE_UUID || 'ab713775-ea2f-44fc-9cd2-991a21b7817f'

// Get D1 binding from Cloudflare context
function getD1Binding(): D1Database | null {
  try {
    const ctx = getRequestContext()
    return ctx.env?.DB || null
  } catch {
    return null
  }
}

// D1Database type for Cloudflare
interface D1Database {
  prepare(query: string): D1PreparedStatement
  exec(query: string): Promise<D1ExecResult>
}

interface D1PreparedStatement {
  all<T>(): Promise<D1Result<T>>
  run(): Promise<D1Result<unknown>>
}

interface D1Result<T> {
  results: T[]
  success: boolean
  meta: {
    changes: number
    last_row_id: number
    duration: number
  }
}

interface D1ExecResult {
  count: number
  duration: number
}

// Types
export interface KGEntity {
  id: string
  type_slug: string
  name: string
  name_normalized?: string
  description?: string
  properties?: string // JSON string
  tags?: string // JSON array string
  aliases?: string // JSON array string
  source_type: string
  source_id?: string
  extracted_at?: string
  confidence?: number
  extraction_model?: string
  is_verified?: number // 0 or 1
  is_active?: number // 0 or 1
  created_at?: string
  updated_at?: string
  created_by?: string
}

export interface KGRelation {
  id: string
  src_entity_id: string
  tgt_entity_id: string
  relation_slug: string
  properties?: string // JSON string
  source_type: string
  source_id?: string
  confidence?: number
  extracted_at?: string
  is_active?: number // 0 or 1
  created_at?: string
}

export interface Meeting {
  id: string
  slug: string
  title: string
  meeting_type: string
  department?: string
  showroom_code?: string
  meeting_date: string
  raw_transcript?: string
  summary?: string
  source_file?: string
  source_media_id?: string
  extraction_status?: string
  entities_count?: number
  relations_count?: number
  created_at?: string
  processed_at?: string
}

export interface EntityType {
  slug: string
  name: string
  description?: string
  icon?: string
  color?: string
  is_active?: number
  display_order?: number
}

export interface RelationType {
  slug: string
  name: string
  description?: string
  src_types?: string
  tgt_types?: string
  is_active?: number
}

export interface KGStats {
  entities: number
  relations: number
  meetings: number
  entityTypes: Record<string, number>
  relationTypes: Record<string, number>
  recentExtractions: number
}

// API Response types
interface AIHubQueryResponse<T> {
  success: boolean
  data: T[]
  meta?: {
    changes?: number
    duration?: number
    lastRowId?: number
    rowsAffected?: number
  }
  error?: string
}

// Query function - for SELECT
// Uses D1 binding if available, falls back to AI Hub API
async function queryD1<T>(sql: string): Promise<T[]> {
  const db = getD1Binding()

  // Use D1 binding directly if available
  if (db) {
    const result = await db.prepare(sql).all<T>()
    return result.results || []
  }

  // Fallback to AI Hub API
  const response = await fetch(`${AI_HUB_BASE_URL}/v1/query/execute`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-API-Key': AI_HUB_API_KEY,
    },
    body: JSON.stringify({
      resourceSlug: D1_RESOURCE_SLUG,
      database: D1_DATABASE_UUID,
      sql: sql,
    }),
  })

  if (!response.ok) {
    const errorText = await response.text()
    throw new Error(`AI Hub API error: ${response.status} - ${errorText}`)
  }

  const result: AIHubQueryResponse<T> = await response.json()

  if (!result.success && result.error) {
    throw new Error(`Query error: ${result.error}`)
  }

  return result.data || []
}

// Execute function - for INSERT/UPDATE/DELETE
// Uses D1 binding if available, falls back to AI Hub API
async function executeD1(sql: string): Promise<{ changes: number; lastRowId: number }> {
  const db = getD1Binding()

  // Use D1 binding directly if available
  if (db) {
    const result = await db.prepare(sql).run()
    return {
      changes: result.meta?.changes || 0,
      lastRowId: result.meta?.last_row_id || 0,
    }
  }

  // Fallback to AI Hub API
  const response = await fetch(`${AI_HUB_BASE_URL}/v1/query/command`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-API-Key': AI_HUB_API_KEY,
    },
    body: JSON.stringify({
      resourceSlug: D1_RESOURCE_SLUG,
      database: D1_DATABASE_UUID,
      sql: sql,
    }),
  })

  if (!response.ok) {
    const errorText = await response.text()
    throw new Error(`AI Hub API error: ${response.status} - ${errorText}`)
  }

  const result = await response.json()

  if (!result.success && result.error) {
    throw new Error(`Execute error: ${result.error}`)
  }

  return {
    changes: result.meta?.changes || 0,
    lastRowId: result.meta?.lastRowId || 0,
  }
}

// Escape function to prevent SQL injection
function escapeString(str: string): string {
  return str.replace(/'/g, "''")
}

// ============ Entity Functions ============

export async function getEntities(options?: {
  type?: string
  limit?: number
  offset?: number
  isActive?: boolean
}): Promise<KGEntity[]> {
  let sql = 'SELECT * FROM kg_entities WHERE 1=1'

  if (options?.type) {
    sql += ` AND type_slug = '${escapeString(options.type)}'`
  }

  if (options?.isActive !== undefined) {
    sql += ` AND is_active = ${options.isActive ? 1 : 0}`
  }

  sql += ' ORDER BY created_at DESC'

  if (options?.limit) {
    sql += ` LIMIT ${options.limit}`
  }

  if (options?.offset) {
    sql += ` OFFSET ${options.offset}`
  }

  return queryD1<KGEntity>(sql)
}

export async function getEntityById(id: string): Promise<KGEntity | null> {
  const sql = `SELECT * FROM kg_entities WHERE id = '${escapeString(id)}' LIMIT 1`
  const results = await queryD1<KGEntity>(sql)
  return results[0] || null
}

export async function searchEntities(query: string, limit = 20): Promise<KGEntity[]> {
  const escaped = escapeString(query)
  const sql = `
    SELECT * FROM kg_entities
    WHERE name LIKE '%${escaped}%'
       OR name_normalized LIKE '%${escaped}%'
       OR aliases LIKE '%${escaped}%'
    ORDER BY confidence DESC, created_at DESC
    LIMIT ${limit}
  `
  return queryD1<KGEntity>(sql)
}

// ============ Relation Functions ============

export async function getRelations(options?: {
  type?: string
  srcId?: string
  tgtId?: string
  limit?: number
}): Promise<KGRelation[]> {
  let sql = 'SELECT * FROM kg_relations WHERE 1=1'

  if (options?.type) {
    sql += ` AND relation_slug = '${escapeString(options.type)}'`
  }

  if (options?.srcId) {
    sql += ` AND src_entity_id = '${escapeString(options.srcId)}'`
  }

  if (options?.tgtId) {
    sql += ` AND tgt_entity_id = '${escapeString(options.tgtId)}'`
  }

  sql += ' ORDER BY created_at DESC'

  if (options?.limit) {
    sql += ` LIMIT ${options.limit}`
  }

  return queryD1<KGRelation>(sql)
}

export async function getRelationsForEntity(entityId: string): Promise<{
  outgoing: KGRelation[]
  incoming: KGRelation[]
}> {
  const escaped = escapeString(entityId)

  const outgoing = await queryD1<KGRelation>(
    `SELECT * FROM kg_relations WHERE src_entity_id = '${escaped}' ORDER BY created_at DESC`
  )

  const incoming = await queryD1<KGRelation>(
    `SELECT * FROM kg_relations WHERE tgt_entity_id = '${escaped}' ORDER BY created_at DESC`
  )

  return { outgoing, incoming }
}

// ============ Meeting Functions ============

export async function getMeetings(options?: {
  type?: string
  status?: string
  limit?: number
  offset?: number
}): Promise<Meeting[]> {
  let sql = 'SELECT * FROM meetings WHERE 1=1'

  if (options?.type) {
    sql += ` AND meeting_type = '${escapeString(options.type)}'`
  }

  if (options?.status) {
    sql += ` AND extraction_status = '${escapeString(options.status)}'`
  }

  sql += ' ORDER BY meeting_date DESC'

  if (options?.limit) {
    sql += ` LIMIT ${options.limit}`
  }

  if (options?.offset) {
    sql += ` OFFSET ${options.offset}`
  }

  return queryD1<Meeting>(sql)
}

export async function getMeetingById(id: string): Promise<Meeting | null> {
  const sql = `SELECT * FROM meetings WHERE id = '${escapeString(id)}' LIMIT 1`
  const results = await queryD1<Meeting>(sql)
  return results[0] || null
}

// ============ Stats Functions ============

export async function getStats(): Promise<KGStats> {
  // Get counts
  const entityCount = await queryD1<{ cnt: number }>(
    'SELECT COUNT(*) as cnt FROM kg_entities WHERE is_active = 1'
  )

  const relationCount = await queryD1<{ cnt: number }>(
    'SELECT COUNT(*) as cnt FROM kg_relations WHERE is_active = 1'
  )

  const meetingCount = await queryD1<{ cnt: number }>(
    'SELECT COUNT(*) as cnt FROM meetings'
  )

  // Get entity type counts
  const entityTypeCounts = await queryD1<{ type_slug: string; cnt: number }>(
    'SELECT type_slug, COUNT(*) as cnt FROM kg_entities WHERE is_active = 1 GROUP BY type_slug'
  )

  // Get relation type counts
  const relationTypeCounts = await queryD1<{ relation_slug: string; cnt: number }>(
    'SELECT relation_slug, COUNT(*) as cnt FROM kg_relations WHERE is_active = 1 GROUP BY relation_slug'
  )

  // Get recent extractions (last 7 days)
  const recentExtractions = await queryD1<{ cnt: number }>(
    `SELECT COUNT(*) as cnt FROM extraction_logs
     WHERE created_at >= date('now', '-7 days')`
  )

  const entityTypes: Record<string, number> = {}
  for (const et of entityTypeCounts) {
    entityTypes[et.type_slug] = et.cnt
  }

  const relationTypes: Record<string, number> = {}
  for (const rt of relationTypeCounts) {
    relationTypes[rt.relation_slug] = rt.cnt
  }

  return {
    entities: entityCount[0]?.cnt || 0,
    relations: relationCount[0]?.cnt || 0,
    meetings: meetingCount[0]?.cnt || 0,
    entityTypes,
    relationTypes,
    recentExtractions: recentExtractions[0]?.cnt || 0,
  }
}

// ============ Type Functions ============

export async function getEntityTypes(): Promise<EntityType[]> {
  return queryD1<EntityType>(
    'SELECT * FROM entity_types WHERE is_active = 1 ORDER BY display_order, name'
  )
}

export async function getRelationTypes(): Promise<RelationType[]> {
  return queryD1<RelationType>(
    'SELECT * FROM relation_types WHERE is_active = 1 ORDER BY name'
  )
}

// ============ Write Functions ============

export async function insertEntity(entity: Omit<KGEntity, 'created_at' | 'updated_at'>): Promise<string> {
  const id = entity.id || crypto.randomUUID()
  const now = new Date().toISOString()

  const sql = `
    INSERT INTO kg_entities (
      id, type_slug, name, name_normalized, description, properties,
      tags, aliases, source_type, source_id, extracted_at, confidence,
      extraction_model, is_verified, is_active, created_at, updated_at, created_by
    ) VALUES (
      '${escapeString(id)}',
      '${escapeString(entity.type_slug)}',
      '${escapeString(entity.name)}',
      '${escapeString(entity.name_normalized || entity.name.toLowerCase())}',
      ${entity.description ? `'${escapeString(entity.description)}'` : 'NULL'},
      ${entity.properties ? `'${escapeString(entity.properties)}'` : 'NULL'},
      ${entity.tags ? `'${escapeString(entity.tags)}'` : 'NULL'},
      ${entity.aliases ? `'${escapeString(entity.aliases)}'` : 'NULL'},
      '${escapeString(entity.source_type)}',
      ${entity.source_id ? `'${escapeString(entity.source_id)}'` : 'NULL'},
      ${entity.extracted_at ? `'${escapeString(entity.extracted_at)}'` : `'${now}'`},
      ${entity.confidence ?? 0.8},
      ${entity.extraction_model ? `'${escapeString(entity.extraction_model)}'` : 'NULL'},
      ${entity.is_verified ?? 0},
      ${entity.is_active ?? 1},
      '${now}',
      '${now}',
      ${entity.created_by ? `'${escapeString(entity.created_by)}'` : 'NULL'}
    )
  `

  await executeD1(sql)
  return id
}

export async function insertRelation(relation: Omit<KGRelation, 'created_at'>): Promise<string> {
  const id = relation.id || crypto.randomUUID()
  const now = new Date().toISOString()

  const sql = `
    INSERT INTO kg_relations (
      id, src_entity_id, tgt_entity_id, relation_slug, properties,
      source_type, source_id, confidence, extracted_at, is_active, created_at
    ) VALUES (
      '${escapeString(id)}',
      '${escapeString(relation.src_entity_id)}',
      '${escapeString(relation.tgt_entity_id)}',
      '${escapeString(relation.relation_slug)}',
      ${relation.properties ? `'${escapeString(relation.properties)}'` : 'NULL'},
      '${escapeString(relation.source_type)}',
      ${relation.source_id ? `'${escapeString(relation.source_id)}'` : 'NULL'},
      ${relation.confidence ?? 0.8},
      ${relation.extracted_at ? `'${escapeString(relation.extracted_at)}'` : `'${now}'`},
      ${relation.is_active ?? 1},
      '${now}'
    )
  `

  await executeD1(sql)
  return id
}

export async function insertMeeting(meeting: Omit<Meeting, 'created_at'>): Promise<string> {
  const id = meeting.id || crypto.randomUUID()
  const now = new Date().toISOString()

  const sql = `
    INSERT INTO meetings (
      id, slug, title, meeting_type, department, showroom_code,
      meeting_date, raw_transcript, summary, source_file, source_media_id,
      extraction_status, entities_count, relations_count, created_at, processed_at
    ) VALUES (
      '${escapeString(id)}',
      '${escapeString(meeting.slug)}',
      '${escapeString(meeting.title)}',
      '${escapeString(meeting.meeting_type)}',
      ${meeting.department ? `'${escapeString(meeting.department)}'` : 'NULL'},
      ${meeting.showroom_code ? `'${escapeString(meeting.showroom_code)}'` : 'NULL'},
      '${escapeString(meeting.meeting_date)}',
      ${meeting.raw_transcript ? `'${escapeString(meeting.raw_transcript)}'` : 'NULL'},
      ${meeting.summary ? `'${escapeString(meeting.summary)}'` : 'NULL'},
      ${meeting.source_file ? `'${escapeString(meeting.source_file)}'` : 'NULL'},
      ${meeting.source_media_id ? `'${escapeString(meeting.source_media_id)}'` : 'NULL'},
      ${meeting.extraction_status ? `'${escapeString(meeting.extraction_status)}'` : "'pending'"},
      ${meeting.entities_count ?? 0},
      ${meeting.relations_count ?? 0},
      '${now}',
      ${meeting.processed_at ? `'${escapeString(meeting.processed_at)}'` : 'NULL'}
    )
  `

  await executeD1(sql)
  return id
}

// Export raw query for flexibility
export { queryD1, executeD1, escapeString }
