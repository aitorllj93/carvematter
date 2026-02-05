import z from "zod";

import type { Rule, RuleConfig } from "./types";

export type SchemaValidationOptions = {
  schema?: z.ZodSchema;
}

const DEFAULT_OPTIONS: SchemaValidationOptions = {
  schema: undefined,
};

export type SchemaValidationConfig = RuleConfig<SchemaValidationOptions, 'carvematter/schema-validation'>;

export const SCHEMA_RULE: Rule<SchemaValidationOptions, 'carvematter/schema-validation'> = {
  key: 'carvematter/schema-validation',
  description: 'Fields should match the schema provided.',
  severity: 'error',
  check: (data, { options = DEFAULT_OPTIONS }) => {
    const schema = options.schema;
    if (!schema) {
      return null;
    }

    const result = schema.safeParse(data);
    if (result.success) return null;

    if (!result.success) {
      return result.error.issues.map(issue => ({
        message: issue.message,
        line: issue.path.length > 0 ? parseInt(issue.path[0] as string) : undefined,
        column: issue.path.length > 1 ? parseInt(issue.path[1] as string) : undefined,
        fixable: false,
      }));
    }

    return null;
  },
};
