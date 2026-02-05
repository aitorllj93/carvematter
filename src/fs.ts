import fs from 'node:fs/promises';

import { parse, separate } from './parse';
import { serialize } from './serialize';

async function writeFile(filePath: string, frontmatter: string, body: string): Promise<void> {
  const content = `---\n${frontmatter}\n---\n${body}`;
  await fs.writeFile(filePath, content, 'utf8');
}

/**
 * Read the data from the source file
 * @param source - The source file path
 * @returns The data
 */
export async function read<T extends Record<string, unknown>>(source: string): Promise<T | null> {
  const content = await fs.readFile(source, 'utf8');
  const { data, hasFrontmatter } = parse<T>(content);

  if (!hasFrontmatter || data === null || data === undefined) {
    return null;
  }

  return data;
}

/**
 * Write the data to the source file
 * @param source - The source file path
 * @param data - The data to write
 */
export async function write<T extends Record<string, unknown>>(source: string, data: T): Promise<void> {
  let body = '';
  try {
    const existing = await fs.readFile(source, 'utf8');
    body = separate(existing)?.[0];
  } catch {
    // File doesn't exist, use empty body
    body = '';
  }
  const frontmatter = serialize(data);

  await writeFile(source, frontmatter, body);
}

/**
 *
 * @param source - The source file path
 * @param data - The data to merge
 * @param target - The target file path (default: source)
 */
export async function merge<T extends Record<string, unknown>>(source: string, data: T, target: string = source): Promise<void> {
  const existing = await fs.readFile(source, 'utf8');
  const { data: existingData, body } = parse<T>(existing);

  const newData = { ...existingData, ...data };
  const frontmatter = serialize(newData);

  await writeFile(target, frontmatter, body);
}
