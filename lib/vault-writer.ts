import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';
import { EntityFrontmatter, VaultFile } from './vault-reader';

export class VaultWriter {
  private vaultPath: string;

  constructor(vaultPath: string) {
    this.vaultPath = vaultPath;
  }

  // Approve an entity from review queue
  approveEntity(reviewPath: string, entityType: string): { success: boolean; newPath: string; error?: string } {
    try {
      const fullReviewPath = path.join(this.vaultPath, reviewPath);

      if (!fs.existsSync(fullReviewPath)) {
        return { success: false, newPath: '', error: 'Review file not found' };
      }

      const content = fs.readFileSync(fullReviewPath, 'utf-8');
      const { data, content: body } = matter(content);

      // Update frontmatter
      const updatedData = {
        ...data,
        verified: true,
        verified_date: new Date().toISOString().split('T')[0],
        status: 'approved',
      };

      // Determine target path
      const entityName = (data.name as string) || path.basename(reviewPath, '.md');
      const sanitizedName = entityName.replace(/[<>:"/\\|?*]/g, '-');
      const typeDir = path.join(this.vaultPath, 'entities', entityType);
      const newPath = path.join(typeDir, `${sanitizedName}.md`);

      // Ensure directory exists
      if (!fs.existsSync(typeDir)) {
        fs.mkdirSync(typeDir, { recursive: true });
      }

      // Write to new location
      const newContent = matter.stringify(body, updatedData);
      fs.writeFileSync(newPath, newContent, 'utf-8');

      // Remove from review queue
      fs.unlinkSync(fullReviewPath);

      return {
        success: true,
        newPath: path.relative(this.vaultPath, newPath),
      };
    } catch (error) {
      return {
        success: false,
        newPath: '',
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  // Reject an entity from review queue
  rejectEntity(reviewPath: string, reason?: string): { success: boolean; error?: string } {
    try {
      const fullReviewPath = path.join(this.vaultPath, reviewPath);

      if (!fs.existsSync(fullReviewPath)) {
        return { success: false, error: 'Review file not found' };
      }

      const content = fs.readFileSync(fullReviewPath, 'utf-8');
      const { data, content: body } = matter(content);

      // Move to rejected archive
      const archiveDir = path.join(this.vaultPath, 'archive', 'rejected');
      if (!fs.existsSync(archiveDir)) {
        fs.mkdirSync(archiveDir, { recursive: true });
      }

      const entityName = (data.name as string) || path.basename(reviewPath, '.md');
      const sanitizedName = entityName.replace(/[<>:"/\\|?*]/g, '-');
      const timestamp = new Date().toISOString().split('T')[0];
      const archivePath = path.join(archiveDir, `${timestamp}_${sanitizedName}.md`);

      // Update frontmatter
      const updatedData = {
        ...data,
        status: 'rejected',
        rejected_date: timestamp,
        rejection_reason: reason || 'Not specified',
      };

      // Write to archive
      const newContent = matter.stringify(body, updatedData);
      fs.writeFileSync(archivePath, newContent, 'utf-8');

      // Remove from review queue
      fs.unlinkSync(fullReviewPath);

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  // Update entity type
  updateEntityType(reviewPath: string, newType: string): { success: boolean; error?: string } {
    try {
      const fullPath = path.join(this.vaultPath, reviewPath);

      if (!fs.existsSync(fullPath)) {
        return { success: false, error: 'File not found' };
      }

      const content = fs.readFileSync(fullPath, 'utf-8');
      const { data, content: body } = matter(content);

      // Update type in frontmatter
      const updatedData = {
        ...data,
        type: newType,
        tags: [`entity`, `entity/${newType}`, ...(data.tags || []).filter((t: string) => !t.startsWith('entity/'))],
      };

      const newContent = matter.stringify(body, updatedData);
      fs.writeFileSync(fullPath, newContent, 'utf-8');

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  // Update entity confidence
  updateConfidence(reviewPath: string, confidence: number): { success: boolean; error?: string } {
    try {
      const fullPath = path.join(this.vaultPath, reviewPath);

      if (!fs.existsSync(fullPath)) {
        return { success: false, error: 'File not found' };
      }

      const content = fs.readFileSync(fullPath, 'utf-8');
      const { data, content: body } = matter(content);

      const updatedData = {
        ...data,
        confidence,
      };

      const newContent = matter.stringify(body, updatedData);
      fs.writeFileSync(fullPath, newContent, 'utf-8');

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  // Merge source entity into target entity
  mergeEntity(
    sourcePath: string,
    targetPath: string
  ): { success: boolean; error?: string } {
    try {
      const fullSourcePath = path.join(this.vaultPath, sourcePath);
      const fullTargetPath = path.join(this.vaultPath, targetPath);

      if (!fs.existsSync(fullSourcePath)) {
        return { success: false, error: 'Source file not found' };
      }
      if (!fs.existsSync(fullTargetPath)) {
        return { success: false, error: 'Target file not found' };
      }

      // Read both files
      const sourceContent = fs.readFileSync(fullSourcePath, 'utf-8');
      const targetContent = fs.readFileSync(fullTargetPath, 'utf-8');

      const { data: sourceData, content: sourceBody } = matter(sourceContent);
      const { data: targetData, content: targetBody } = matter(targetContent);

      // Merge aliases (combine unique values)
      const sourceAliases = (sourceData.aliases || []) as string[];
      const targetAliases = (targetData.aliases || []) as string[];
      const sourceName = sourceData.name as string;

      // Add source name and aliases to target aliases (if not already target name)
      const mergedAliases = [...new Set([
        ...targetAliases,
        ...sourceAliases,
        ...(sourceName && sourceName !== targetData.name ? [sourceName] : [])
      ])];

      // Merge mentions
      const sourceMentions = (sourceData.mentions || []) as string[];
      const targetMentions = (targetData.mentions || []) as string[];
      const mergedMentions = [...new Set([...targetMentions, ...sourceMentions])];

      // Update target frontmatter
      const updatedTargetData = {
        ...targetData,
        aliases: mergedAliases,
        mentions: mergedMentions,
        last_modified: new Date().toISOString().split('T')[0],
        merged_from: [
          ...((targetData.merged_from || []) as string[]),
          sourcePath
        ]
      };

      // Append source content to target if different
      let finalBody = targetBody;
      if (sourceBody.trim() && sourceBody.trim() !== targetBody.trim()) {
        finalBody = `${targetBody}\n\n---\n_Merged from ${sourceName}:_\n${sourceBody}`;
      }

      // Write updated target
      const newContent = matter.stringify(finalBody, updatedTargetData);
      fs.writeFileSync(fullTargetPath, newContent, 'utf-8');

      // Delete source file
      fs.unlinkSync(fullSourcePath);

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  // Update entity with multiple fields
  updateEntity(
    reviewPath: string,
    updates: {
      name?: string;
      type?: string;
      confidence?: number;
      department?: string;
      role?: string;
      content?: string;
      aliases?: string[];
    }
  ): { success: boolean; error?: string } {
    try {
      const fullPath = path.join(this.vaultPath, reviewPath);

      if (!fs.existsSync(fullPath)) {
        return { success: false, error: 'File not found' };
      }

      const fileContent = fs.readFileSync(fullPath, 'utf-8');
      const { data, content: body } = matter(fileContent);

      // Update frontmatter fields
      const updatedData = { ...data };

      if (updates.name !== undefined) {
        updatedData.name = updates.name;
      }
      if (updates.type !== undefined) {
        updatedData.type = updates.type;
        // Update entity tags
        const existingTags = (updatedData.tags || []) as string[];
        updatedData.tags = [
          'entity',
          `entity/${updates.type}`,
          'pending_review',
          ...existingTags.filter((t: string) => !t.startsWith('entity/') && t !== 'entity' && t !== 'pending_review'),
        ];
      }
      if (updates.confidence !== undefined) {
        updatedData.confidence = updates.confidence;
      }
      if (updates.department !== undefined) {
        updatedData.department = updates.department;
      }
      if (updates.role !== undefined) {
        updatedData.role = updates.role;
      }
      if (updates.aliases !== undefined) {
        updatedData.aliases = updates.aliases;
      }

      // Update markdown content if provided
      const finalContent = updates.content !== undefined ? updates.content : body;

      // Add last modified timestamp
      updatedData.last_modified = new Date().toISOString().split('T')[0];

      const newFileContent = matter.stringify(finalContent, updatedData);
      fs.writeFileSync(fullPath, newFileContent, 'utf-8');

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }
}

// Factory function to create VaultWriter with environment variable
export function createVaultWriter(): VaultWriter {
  const vaultPath = process.env.VAULT_PATH ||
    'C:/Users/admin/Downloads/bb-hub/bb-ai-automation/bb-gearvn-ai-automation/testknowledgehubv3/kg-workspace/kg-vault';
  return new VaultWriter(vaultPath);
}
