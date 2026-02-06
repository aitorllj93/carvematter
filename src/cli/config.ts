import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import yaml from 'js-yaml';
import { z } from 'zod';

import type { Rules } from '../rules';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export type CarvematterConfig = {
  rules?: Rules;
  include?: string[];
  exclude?: string[];
};

type SchemaInput = string | Record<string, unknown> | z.ZodSchema;

/**
 * Check if an object is a JSON Schema
 */
function isJSONSchema(obj: unknown): obj is Record<string, unknown> {
  if (!obj || typeof obj !== 'object') {
    return false;
  }
  const schema = obj as Record<string, unknown>;
  // JSON Schema typically has 'type' or '$schema' property
  return 'type' in schema || '$schema' in schema || 'properties' in schema;
}

/**
 * Check if a string is a URL
 */
function isURL(str: string): boolean {
  try {
    const url = new URL(str);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Fetch JSON Schema from URL
 */
async function fetchJSONSchema(url: string): Promise<Record<string, unknown> | null> {
  try {
    const response = await fetch(url);
    if (!response.ok) {
      return null;
    }
    const jsonSchema = await response.json();
    if (isJSONSchema(jsonSchema)) {
      return jsonSchema;
    }
    return null;
  } catch {
    return null;
  }
}

type ResolveSchemaOptions = {
  allowAdditionalProperties?: boolean;
};

/**
 * Apply additionalProperties: true to a JSON Schema object (recursively for nested objects)
 */
function applyAdditionalProperties(schema: Record<string, unknown>): Record<string, unknown> {
  const result = { ...schema };

  // Apply to root if it's an object type
  if (result.type === 'object' || result.properties) {
    result.additionalProperties = true;
  }

  // Recursively apply to nested properties
  if (result.properties && typeof result.properties === 'object') {
    const newProperties: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(result.properties as Record<string, unknown>)) {
      if (value && typeof value === 'object' && isJSONSchema(value)) {
        newProperties[key] = applyAdditionalProperties(value as Record<string, unknown>);
      } else {
        newProperties[key] = value;
      }
    }
    result.properties = newProperties;
  }

  return result;
}

/**
 * Convert JSON Schema to Zod, optionally allowing additional properties
 */
function jsonSchemaToZod(
  jsonSchema: Record<string, unknown>,
  options: ResolveSchemaOptions = {}
): z.ZodSchema | null {
  try {
    const schemaToConvert = options.allowAdditionalProperties
      ? applyAdditionalProperties(jsonSchema)
      : jsonSchema;
    return z.fromJSONSchema(schemaToConvert);
  } catch {
    return null;
  }
}

/**
 * Resolve schema from a file path or object
 * Supports:
 * - .js, .mjs, .cjs files that export a Zod schema
 * - .json files containing JSON Schema (converted to Zod using z.fromJSONSchema)
 * - Objects that are JSON Schemas (converted to Zod)
 * If .ts is specified, will also try .js (for transpiled files)
 */
async function resolveSchema(
  schemaPath: string | Record<string, unknown> | z.ZodSchema,
  cwd: string,
  options: ResolveSchemaOptions = {}
): Promise<z.ZodSchema | null> {
  // If it's already an object, check if it's a JSON Schema
  if (typeof schemaPath === 'object') {
    // If it's already a Zod schema, return it
    if ('_def' in schemaPath) {
      return schemaPath as z.ZodSchema;
    }
    if (isJSONSchema(schemaPath)) {
      return jsonSchemaToZod(schemaPath, options);
    }
    return null;
  }

  // If it's a URL, fetch the JSON Schema
  if (isURL(schemaPath)) {
    const jsonSchema = await fetchJSONSchema(schemaPath);
    if (jsonSchema) {
      return jsonSchemaToZod(jsonSchema, options);
    }
    return null;
  }

  const resolvedBasePath = path.isAbsolute(schemaPath)
    ? schemaPath
    : path.resolve(cwd, schemaPath);

  const pathsToTry: string[] = [];
  const ext = path.extname(resolvedBasePath);

  // If path has extension
  if (ext) {
    pathsToTry.push(resolvedBasePath);

    // If .ts is specified, also try .js (for transpiled files)
    if (ext === '.ts') {
      const jsPath = resolvedBasePath.slice(0, -3) + '.js';
      pathsToTry.push(jsPath);
    }
  } else {
    // No extension: try common extensions (.json first for JSON Schema, then JS files)
    pathsToTry.push(resolvedBasePath + '.json');
    const extensions = ['.js', '.mjs', '.cjs'];
    for (const ext of extensions) {
      pathsToTry.push(resolvedBasePath + ext);
    }
  }

  for (const tryPath of pathsToTry) {
    try {
      const fileExt = path.extname(tryPath);

      // Handle JSON Schema files
      if (fileExt === '.json') {
        const content = await fs.readFile(tryPath, 'utf8');
        const jsonSchema = JSON.parse(content);
        if (isJSONSchema(jsonSchema)) {
          return jsonSchemaToZod(jsonSchema, options);
        }
        continue;
      }

      // Handle JS/TS files with Zod schemas
      // Use file:// protocol for absolute paths to ensure proper resolution
      const importPath = path.isAbsolute(tryPath)
        ? `file://${tryPath}`
        : tryPath;

      const schemaModule = await import(importPath);
      const schema = schemaModule.default || schemaModule.schema || schemaModule;

      // Check if it's a Zod schema (has _def property)
      if (schema && typeof schema === 'object' && '_def' in schema) {
        return schema as z.ZodSchema;
      }

      // Check if it's a JSON Schema object exported from JS file
      if (isJSONSchema(schema)) {
        return jsonSchemaToZod(schema, options);
      }
    } catch {
      // Continue to next path
      continue;
    }
  }

  return null;
}

/**
 * Resolve schemas in rules configuration
 * Converts schema paths (strings) to actual Zod schemas
 */
async function resolveSchemas(config: CarvematterConfig, cwd: string): Promise<CarvematterConfig> {
  if (!config.rules) {
    return config;
  }

  const resolvedRules = { ...config.rules };

  // Resolve schema-validation schema if it's a string path or JSON Schema object
  const schemaValidationRule = resolvedRules['carvematter/schema-validation'];
  if (schemaValidationRule && schemaValidationRule.options?.schema) {
    const schemaOption = schemaValidationRule.options.schema as unknown as SchemaInput;
    const allowAdditionalProperties = schemaValidationRule.options.allowAdditionalProperties as boolean | undefined;

    // Resolve if it's a string (file path) or an object (JSON Schema)
    if (typeof schemaOption === 'string' || typeof schemaOption === 'object') {
      const resolvedSchema = await resolveSchema(schemaOption, cwd, { allowAdditionalProperties });
      if (resolvedSchema) {
        resolvedRules['carvematter/schema-validation'] = {
          ...schemaValidationRule,
          options: {
            ...schemaValidationRule.options,
            schema: resolvedSchema,
          },
        };
      }
    }
  }

  return {
    ...config,
    rules: resolvedRules,
  };
}

const CONFIG_FILES = [
  '.carvematterrc',
  '.carvematterrc.json',
  '.carvematterrc.yaml',
  'carvematter.config.js',
];

async function fileExists(filePath: string): Promise<boolean> {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function loadJSONConfig(filePath: string): Promise<CarvematterConfig | null> {
  try {
    const content = await fs.readFile(filePath, 'utf8');
    return JSON.parse(content) as CarvematterConfig;
  } catch {
    return null;
  }
}

async function loadYAMLConfig(filePath: string): Promise<CarvematterConfig | null> {
  try {
    const content = await fs.readFile(filePath, 'utf8');
    return yaml.load(content) as CarvematterConfig;
  } catch {
    return null;
  }
}

async function loadJSConfig(filePath: string): Promise<CarvematterConfig | null> {
  try {
    // Dynamic import for .js config files
    const configModule = await import(path.resolve(filePath));
    return configModule.default || configModule;
  } catch {
    return null;
  }
}

/**
 * Load configuration from .carvematterrc file
 * Searches in order: .carvematterrc, .carvematterrc.json, .carvematterrc.yaml, carvematter.config.js
 * @param cwd - Current working directory to search from
 * @returns Configuration object or null if not found
 */
export async function loadConfig(cwd: string = process.cwd()): Promise<CarvematterConfig | null> {
  for (const configFile of CONFIG_FILES) {
    const configPath = path.join(cwd, configFile);

    if (!(await fileExists(configPath))) {
      continue;
    }

    const ext = path.extname(configFile);
    let config: CarvematterConfig | null = null;

    if (ext === '.json' || (configFile === '.carvematterrc' && !ext)) {
      // Try JSON first for .carvematterrc
      config = await loadJSONConfig(configPath);
      if (!config) {
        // If JSON fails, try YAML
        config = await loadYAMLConfig(configPath);
      }
    } else if (ext === '.yaml' || ext === '.yml') {
      config = await loadYAMLConfig(configPath);
    } else if (ext === '.js') {
      config = await loadJSConfig(configPath);
    }

    if (config) {
      // Resolve schemas from file paths
      return await resolveSchemas(config, cwd);
    }
  }

  return null;
}
