import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';

export interface EntityFrontmatter {
  type: string;
  name: string;
  aliases?: string[];
  department?: string;
  role?: string;
  confidence: number;
  verified?: boolean;
  extracted_from?: string;
  extraction_date?: string;
  tags?: string[];
  // Single source (backward compatible)
  source_run?: string;
  source_meeting?: string;
  // Multiple sources (for merged entities)
  source_runs?: string[];
  source_meetings?: string[];
  // Merge history
  merged_from?: string[];  // filenames of entities that were merged into this one
  merge_date?: string;
  [key: string]: unknown;
}

export interface ExtractionFrontmatter {
  type: string;
  run_id: string;
  date: string;
  source_meeting: string;
  model?: string;
  prompt_version?: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  tags?: string[];
  [key: string]: unknown;
}

export interface MeetingFrontmatter {
  type?: string;
  title?: string;
  date?: string;
  participants?: string[];
  tags?: string[];
}

export interface VaultFile<T = Record<string, unknown>> {
  path: string;
  relativePath: string;
  filename: string;
  frontmatter: T;
  content: string;
}

export interface VaultStats {
  meetings: number;
  extractions: number;
  entities: number;
  pendingReview: number;
  entityTypes: Record<string, number>;
}

export class VaultReader {
  private vaultPath: string;

  constructor(vaultPath: string) {
    this.vaultPath = vaultPath;
  }

  private readMarkdownFile<T>(filePath: string): VaultFile<T> | null {
    try {
      const content = fs.readFileSync(filePath, 'utf-8');
      const { data, content: body } = matter(content);
      return {
        path: filePath,
        relativePath: path.relative(this.vaultPath, filePath),
        filename: path.basename(filePath, '.md'),
        frontmatter: data as T,
        content: body,
      };
    } catch (error) {
      console.error(`Error reading file ${filePath}:`, error);
      return null;
    }
  }

  private getMarkdownFiles(dir: string, recursive = true): string[] {
    const files: string[] = [];

    if (!fs.existsSync(dir)) {
      return files;
    }

    const entries = fs.readdirSync(dir, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);

      if (entry.isDirectory() && recursive && !entry.name.startsWith('.')) {
        files.push(...this.getMarkdownFiles(fullPath, recursive));
      } else if (entry.isFile() && entry.name.endsWith('.md') && !entry.name.startsWith('_')) {
        files.push(fullPath);
      }
    }

    return files;
  }

  // Get all meetings
  getMeetings(): VaultFile<MeetingFrontmatter>[] {
    const meetingsDir = path.join(this.vaultPath, 'meetings');
    const files = this.getMarkdownFiles(meetingsDir);

    return files
      .map(f => this.readMarkdownFile<MeetingFrontmatter>(f))
      .filter((f): f is VaultFile<MeetingFrontmatter> => f !== null);
  }

  // Get all extractions
  getExtractions(): VaultFile<ExtractionFrontmatter>[] {
    const extractionsDir = path.join(this.vaultPath, 'extractions');
    const files = this.getMarkdownFiles(extractionsDir, false);

    return files
      .map(f => this.readMarkdownFile<ExtractionFrontmatter>(f))
      .filter((f): f is VaultFile<ExtractionFrontmatter> => f !== null)
      .sort((a, b) => {
        const dateA = String(a.frontmatter.date || '');
        const dateB = String(b.frontmatter.date || '');
        return dateB.localeCompare(dateA);
      });
  }

  // Get all approved entities
  getEntities(): VaultFile<EntityFrontmatter>[] {
    const entitiesDir = path.join(this.vaultPath, 'entities');
    const files = this.getMarkdownFiles(entitiesDir);

    return files
      .map(f => this.readMarkdownFile<EntityFrontmatter>(f))
      .filter((f): f is VaultFile<EntityFrontmatter> => f !== null);
  }

  // Get entities by type
  getEntitiesByType(type: string): VaultFile<EntityFrontmatter>[] {
    const typeDir = path.join(this.vaultPath, 'entities', type);
    const files = this.getMarkdownFiles(typeDir);

    return files
      .map(f => this.readMarkdownFile<EntityFrontmatter>(f))
      .filter((f): f is VaultFile<EntityFrontmatter> => f !== null);
  }

  // Get all entity types
  getEntityTypes(): string[] {
    const entitiesDir = path.join(this.vaultPath, 'entities');

    if (!fs.existsSync(entitiesDir)) {
      return [];
    }

    return fs.readdirSync(entitiesDir, { withFileTypes: true })
      .filter(entry => entry.isDirectory() && !entry.name.startsWith('_'))
      .map(entry => entry.name);
  }

  // Get pending review items
  getPendingReview(): VaultFile<EntityFrontmatter>[] {
    const reviewDir = path.join(this.vaultPath, 'review-queue');
    const files = this.getMarkdownFiles(reviewDir);

    return files
      .map(f => this.readMarkdownFile<EntityFrontmatter>(f))
      .filter((f): f is VaultFile<EntityFrontmatter> => f !== null);
  }

  // Get vault statistics
  getStats(): VaultStats {
    const meetings = this.getMeetings();
    const extractions = this.getExtractions();
    const entities = this.getEntities();
    const pendingReview = this.getPendingReview();
    const entityTypes = this.getEntityTypes();

    const entityTypeCounts: Record<string, number> = {};
    for (const type of entityTypes) {
      entityTypeCounts[type] = this.getEntitiesByType(type).length;
    }

    return {
      meetings: meetings.length,
      extractions: extractions.length,
      entities: entities.length,
      pendingReview: pendingReview.length,
      entityTypes: entityTypeCounts,
    };
  }

  // Get a single entity by path
  getEntity(relativePath: string): VaultFile<EntityFrontmatter> | null {
    const fullPath = path.join(this.vaultPath, relativePath);
    return this.readMarkdownFile<EntityFrontmatter>(fullPath);
  }

  // Get recent activity
  getRecentActivity(limit = 10): { type: string; name: string; date: string; action: string }[] {
    const entities = this.getEntities();
    const extractions = this.getExtractions();

    const activities: { type: string; name: string; date: string; action: string }[] = [];

    // Add recent extractions
    for (const ext of extractions.slice(0, limit)) {
      activities.push({
        type: 'extraction',
        name: ext.frontmatter.run_id || 'Unknown',
        date: String(ext.frontmatter.date || ''),
        action: ext.frontmatter.status === 'completed' ? 'completed' : ext.frontmatter.status,
      });
    }

    // Add recent entities
    for (const entity of entities.slice(0, limit)) {
      activities.push({
        type: entity.frontmatter.type || 'unknown',
        name: entity.frontmatter.name || 'Unknown',
        date: String(entity.frontmatter.extraction_date || ''),
        action: entity.frontmatter.verified ? 'verified' : 'approved',
      });
    }

    return activities
      .sort((a, b) => String(b.date).localeCompare(String(a.date)))
      .slice(0, limit);
  }
}

// Factory function to create VaultReader with environment variable
export function createVaultReader(): VaultReader {
  const vaultPath = process.env.VAULT_PATH ||
    'C:/Users/admin/Downloads/bb-hub/bb-ai-automation/bb-gearvn-ai-automation/testknowledgehubv3/kg-workspace/kg-vault';
  return new VaultReader(vaultPath);
}
