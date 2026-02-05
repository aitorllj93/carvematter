import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { read, write, merge } from '../fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { tmpdir } from 'node:os';

describe('fs operations', () => {
  let tempDir: string;
  let testFile: string;

  beforeEach(async () => {
    tempDir = await fs.mkdtemp(path.join(tmpdir(), 'carvematter-test-'));
    testFile = path.join(tempDir, 'test.md');
  });

  afterEach(async () => {
    await fs.rm(tempDir, { recursive: true, force: true });
  });

  describe('read', () => {
    it('should read frontmatter from file', async () => {
      const content = `---
title: Hello World
date: 2024-01-01
---
Body content`;

      await fs.writeFile(testFile, content, 'utf8');
      const data = await read(testFile);

      expect(data).toEqual({
        title: 'Hello World',
        date: '2024-01-01',
      });
    });

    it('should return null for file without frontmatter', async () => {
      await fs.writeFile(testFile, 'Body content', 'utf8');
      const data = await read(testFile);

      expect(data).toBeNull();
    });

    it('should return null for empty frontmatter', async () => {
      const content = `---
---
Body content`;

      await fs.writeFile(testFile, content, 'utf8');
      const data = await read(testFile);

      expect(data).toEqual({});
    });
  });

  describe('write', () => {
    it('should write frontmatter to file', async () => {
      const data = {
        title: 'Hello World',
        date: '2024-01-01',
      };

      await write(testFile, data);
      const content = await fs.readFile(testFile, 'utf8');

      expect(content).toContain('title: Hello World');
      expect(content).toContain('date: 2024-01-01');
      expect(content).toContain('---');
    });

    it('should preserve existing body when writing', async () => {
      const initialContent = `---
title: Old
---
Old body`;

      await fs.writeFile(testFile, initialContent, 'utf8');

      await write(testFile, { title: 'New' });
      const content = await fs.readFile(testFile, 'utf8');

      expect(content).toContain('title: New');
      expect(content).toContain('Old body');
    });
  });

  describe('merge', () => {
    it('should merge data into existing frontmatter', async () => {
      const initialContent = `---
title: Hello
date: 2024-01-01
---
Body content`;

      await fs.writeFile(testFile, initialContent, 'utf8');

      await merge(testFile, { title: 'Hello Updated', tags: ['new'] });
      const data = await read(testFile);

      expect(data).toEqual({
        title: 'Hello Updated',
        date: '2024-01-01',
        tags: ['new'],
      });
    });

    it('should write to target file when specified', async () => {
      const targetFile = path.join(tempDir, 'target.md');
      const initialContent = `---
title: Hello
---
Body content`;

      await fs.writeFile(testFile, initialContent, 'utf8');

      await merge(testFile, { title: 'Updated' }, targetFile);
      const data = await read(targetFile);

      expect(data).toEqual({
        title: 'Updated',
      });
    });

    it('should preserve body when merging', async () => {
      const initialContent = `---
title: Hello
---
Original body`;

      await fs.writeFile(testFile, initialContent, 'utf8');

      await merge(testFile, { title: 'Updated' });
      const content = await fs.readFile(testFile, 'utf8');

      expect(content).toContain('Original body');
    });
  });
});
