import { lintCommand } from './lint';
import type { Rules } from '../../rules';

/**
 * Check command - same as lint but exits with non-zero code if issues found
 * Useful for CI/CD pipelines
 */
export async function checkCommand(files: string[], rules?: Rules): Promise<number> {
  return lintCommand(files, rules);
}
