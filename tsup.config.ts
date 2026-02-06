import { defineConfig } from 'tsup';

export default defineConfig([
  // Library build
  {
    entry: ['src/index.ts', 'src/fs.ts'],
    format: ['esm'],
    dts: true,
    sourcemap: true,
    clean: true,
  },
  // CLI build
  {
    entry: ['src/cli/index.ts'],
    format: ['esm'],
    outDir: 'dist/cli',
    sourcemap: true,
    banner: {
      js: '#!/usr/bin/env node',
    },
  },
]);
