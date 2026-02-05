import fs from 'node:fs/promises';
import { parse, separate } from '../../parse';
import { serialize } from '../../serialize';
import { format } from '../../format';
import type { Rules } from '../../rules';
import pc from 'picocolors';

export async function formatCommand(files: string[], rules: Rules): Promise<number> {
  let errorCount = 0;
  let formattedCount = 0;

  for (const file of files) {
    try {
      const content = await fs.readFile(file, 'utf8');
      const result = parse(content);

      if (!result.hasFrontmatter) {
        console.log(pc.yellow(`⚠ ${file}: No frontmatter found, skipping`));
        continue;
      }

      if (result.parseError) {
        console.error(pc.red(`✗ ${file}: Parse error - ${result.parseError.message}`));
        errorCount++;
        continue;
      }

      if (!result.data) {
        console.log(pc.yellow(`⚠ ${file}: Empty frontmatter, skipping`));
        continue;
      }

      const formatted = format(result.data, rules);
      const formattedYaml = serialize(formatted);
      const [, body] = separate(content);

      const newContent = `---\n${formattedYaml}\n---\n${body}`;

      // Only write if content changed
      if (content !== newContent) {
        await fs.writeFile(file, newContent, 'utf8');
        console.log(pc.green(`✓ ${file}: Formatted`));
        formattedCount++;
      } else {
        console.log(pc.gray(`○ ${file}: No changes needed`));
      }
    } catch (error) {
      console.error(pc.red(`✗ ${file}: ${error instanceof Error ? error.message : String(error)}`));
      errorCount++;
    }
  }

  if (formattedCount > 0) {
    console.log(pc.cyan(`\n${formattedCount} file(s) formatted`));
  }

  if (errorCount > 0) {
    console.log(pc.red(`${errorCount} error(s)`));
  }

  return errorCount > 0 ? 1 : 0;
}
