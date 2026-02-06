import { Command } from 'commander';
import { glob } from 'glob';
import { statSync } from 'node:fs';
import { loadConfig } from './config';
import { lintCommand } from './commands/lint';
import { formatCommand } from './commands/format';
import { checkCommand } from './commands/check';
import pc from 'picocolors';

declare const PKG_NAME: string;
declare const PKG_VERSION: string;
declare const PKG_DESCRIPTION: string;

const program = new Command();

program
  .name(PKG_NAME)
  .description(PKG_DESCRIPTION)
  .version(PKG_VERSION);

program
  .command('lint')
  .description('Lint frontmatter files and report issues')
  .argument('[files...]', 'Files, directories, or glob patterns to lint', ['.'])
  .action(async (files: string[]) => {
    const config = await loadConfig();
    const expandedFiles = await expandGlobs(files, config?.include, config?.exclude);

    if (expandedFiles.length === 0) {
      console.error(pc.red('No files found matching the provided patterns'));
      process.exit(1);
    }

    const exitCode = await lintCommand(expandedFiles, config?.rules);
    process.exit(exitCode);
  });

program
  .command('format')
  .description('Auto-fix frontmatter issues')
  .argument('[files...]', 'Files, directories, or glob patterns to format', ['.'])
  .action(async (files: string[]) => {
    const config = await loadConfig();

    if (!config?.rules) {
      console.error(pc.red('No rules configured. Please create a .carvematterrc file'));
      process.exit(1);
    }

    const expandedFiles = await expandGlobs(files, config?.include, config?.exclude);

    if (expandedFiles.length === 0) {
      console.error(pc.red('No files found matching the provided patterns'));
      process.exit(1);
    }

    const exitCode = await formatCommand(expandedFiles, config.rules);
    process.exit(exitCode);
  });

program
  .command('check')
  .description('Check files without modifying (CI mode)')
  .argument('[files...]', 'Files, directories, or glob patterns to check', ['.'])
  .action(async (files: string[]) => {
    const config = await loadConfig();
    const expandedFiles = await expandGlobs(files, config?.include, config?.exclude);

    if (expandedFiles.length === 0) {
      console.error(pc.red('No files found matching the provided patterns'));
      process.exit(1);
    }

    const exitCode = await checkCommand(expandedFiles, config?.rules);
    process.exit(exitCode);
  });

/**
 * Normalize exclude patterns to ensure directory names match all contents.
 * Converts directory paths like "_" or "_/" to "_/**" so they exclude all files within.
 * File paths are left unchanged.
 */
function normalizeExcludePatterns(patterns: string[]): string[] {
  return patterns.flatMap(pattern => {
    // If pattern contains glob characters, use as-is
    if (pattern.includes('*')) {
      return [pattern];
    }

    // Remove trailing slash if present
    const normalized = pattern.replace(/\/$/, '');

    // Check if it's an actual directory
    try {
      const stat = statSync(normalized);
      if (stat.isDirectory()) {
        // It's a directory - match the directory itself and all contents
        return [`${normalized}/**`];
      }
      // It's a file - return as-is
      return [normalized];
    } catch {
      // Path doesn't exist - assume it's meant to be a directory pattern
      // Return both the pattern itself and with /** to cover both cases
      return [normalized, `${normalized}/**`];
    }
  });
}

async function expandGlobs(
  patterns: string[],
  include?: string[],
  exclude?: string[]
): Promise<string[]> {
  const files = new Set<string>();

  // Use include patterns if provided, otherwise use the input patterns
  const effectivePatterns = include && include.length > 0 ? include : patterns;

  // Combine default ignores with user-configured excludes (normalized)
  const userExcludes = exclude ? normalizeExcludePatterns(exclude) : [];
  const ignorePatterns = ['node_modules/**', '.git/**', ...userExcludes];

  for (let pattern of effectivePatterns) {
    try {
      const stat = statSync(pattern);
      if (stat.isDirectory()) {
        pattern = pattern.replace(/\/$/, '') + '/**/*.md';
      }
    } catch {
      // Pattern doesn't exist as a path, treat as glob
    }

    const matches = await glob(pattern, {
      ignore: ignorePatterns,
    });
    matches.forEach(file => files.add(file));
  }

  return Array.from(files);
}

program.parse();
