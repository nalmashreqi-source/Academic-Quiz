import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { isAbsolute, join, resolve, sep } from 'node:path';
import type { LearningFileStorage } from '../../application/interfaces/learning-file-storage.interface.js';

@Injectable()
export class LocalLearningFileStorage implements LearningFileStorage {
  private readonly root: string;

  constructor(config: ConfigService) {
    const configured = config.getOrThrow<string>('LEARNING_FILES_STORAGE_DIR');
    this.root = isAbsolute(configured) ? resolve(configured) : resolve(process.cwd(), configured);
  }

  async save(storageKey: string, content: Buffer): Promise<void> {
    const filePath = this.getPath(storageKey);
    await mkdir(this.root, { recursive: true });
    await writeFile(filePath, content, { flag: 'wx' });
  }

  async remove(storageKey: string): Promise<void> {
    try {
      await unlink(this.getPath(storageKey));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    }
  }

  getPath(storageKey: string): string {
    if (!storageKey || storageKey.includes('..') || storageKey.includes('/') || storageKey.includes('\\')) {
      throw new Error('Invalid storage key');
    }
    const filePath = resolve(join(this.root, storageKey));
    if (filePath !== this.root && !filePath.startsWith(`${this.root}${sep}`)) {
      throw new Error('Storage key is outside the configured storage directory');
    }
    return filePath;
  }
}
