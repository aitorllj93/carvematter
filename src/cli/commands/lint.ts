import fs from 'node:fs/promises';
import { parse } from '../../parse';
import { lint } from '../../lint';
import type { Rules } from '../../rules';
import pc from 'picocolors';

export async function lintCommand(files: string[], rules?: Rules): Promise<number> {
  let errorCount = 0;
  let warningCount = 0;
  let fileCount = 0;

  for (const file of files) {
    try {
      const content = await fs.readFile(file, 'utf8');
      const result = parse(content);

      if (!result.hasFrontmatter) {
        console.log(pc.yellow(`⚠ ${file}: No frontmatter found`));
        continue;
      }

      if (result.parseError) {
        console.error(pc.red(`✗ ${file}: Parse error - ${result.parseError.message}`));
        errorCount++;
        continue;
      }

      const lintResult = lint(result.data, rules);
      fileCount++;

      if (!lintResult.valid || lintResult.errors.length > 0 || lintResult.warnings.length > 0) {
        console.log(pc.cyan(`\n${file}:`));

        for (const error of lintResult.errors) {
          const location = error.line !== undefined && error.column !== undefined
            ? `:${error.line}:${error.column}`
            : '';
          console.error(pc.red(`  ✗ ${error.message}${location}`));
          errorCount++;
        }

        for (const warning of lintResult.warnings) {
          const location = warning.line !== undefined && warning.column !== undefined
            ? `:${warning.line}:${warning.column}`
            : '';
          console.log(pc.yellow(`  ⚠ ${warning.message}${location}`));
          warningCount++;
        }
      }
    } catch (error) {
      console.error(pc.red(`✗ ${file}: ${error instanceof Error ? error.message : String(error)}`));
      errorCount++;
    }
  }

  if (fileCount > 0) {
    console.log(pc.cyan(`\n${fileCount} file(s) checked`));
  }

  if (errorCount > 0 || warningCount > 0) {
    console.log(
      pc.red(`${errorCount} error(s)`) +
      (warningCount > 0 ? pc.yellow(`, ${warningCount} warning(s)`) : '')
    );
  } else if (fileCount > 0) {
    console.log(pc.green('✓ All files passed linting'));
  }

  return errorCount > 0 ? 1 : 0;
}
