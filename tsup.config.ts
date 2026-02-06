import { defineConfig } from 'tsup';
import packageJson from './package.json' with { type: 'json' };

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
    define: {
      'PKG_NAME': JSON.stringify(packageJson.name),
      'PKG_VERSION': JSON.stringify(packageJson.version),
      'PKG_DESCRIPTION': JSON.stringify(packageJson.description),
    },
  },
]);
