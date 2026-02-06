import { Command } from 'commander';
import { glob } from 'glob';
import { statSync } from 'node:fs';
import { loadConfig } from './config';
import { lintCommand } from './commands/lint';
import { formatCommand } from './commands/format';
import { checkCommand } from './commands/check';
import pc from 'picocolors';

const program = new Command();

program
  .name('carvematter')
  .description('Parse, validate, and format YAML frontmatter')
  .version('0.1.0');

program
  .command('lint')
  .description('Lint frontmatter files and report issues')
  .argument('[files...]', 'Files, directories, or glob patterns to lint (default: current directory)')
  .action(async (files: string[] = ['.']) => {
    const config = await loadConfig();
    const expandedFiles = await expandGlobs(files);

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
  .argument('[files...]', 'Files, directories, or glob patterns to format (default: current directory)')
  .action(async (files: string[] = ['.']) => {
    const config = await loadConfig();

    if (!config?.rules) {
      console.error(pc.red('No rules configured. Please create a .carvematterrc file'));
      process.exit(1);
    }

    const expandedFiles = await expandGlobs(files);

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
  .argument('[files...]', 'Files, directories, or glob patterns to check (default: current directory)')
  .action(async (files: string[] = ['.']) => {
    const config = await loadConfig();
    const expandedFiles = await expandGlobs(files);

    if (expandedFiles.length === 0) {
      console.error(pc.red('No files found matching the provided patterns'));
      process.exit(1);
    }

    const exitCode = await checkCommand(expandedFiles, config?.rules);
    process.exit(exitCode);
  });

async function expandGlobs(patterns: string[]): Promise<string[]> {
  const files = new Set<string>();

  for (let pattern of patterns) {
    try {
      const stat = statSync(pattern);
      if (stat.isDirectory()) {
        pattern = pattern.replace(/\/$/, '') + '/**/*.md';
      }
    } catch {
      // Pattern doesn't exist as a path, treat as glob
    }

    const matches = await glob(pattern, {
      ignore: ['node_modules/**', '.git/**'],
    });
    matches.forEach(file => files.add(file));
  }

  return Array.from(files);
}

program.parse();
