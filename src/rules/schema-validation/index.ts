import z from "zod";

import type { Rule, RuleConfig } from "../types";
import { makeLoose, flattenZodIssues, findMatchingBranchByDiscriminator } from "./utils";

export type SchemaValidationOptions = {
  schema?: z.ZodSchema;
  allowAdditionalProperties?: boolean;
  /**
   * Field(s) to use as discriminator for union types.
   * Can be a single field name or an array of field names for multi-field discrimination.
   * When provided, validation errors will only show issues from the matching branch.
   *
   * @example
   * // Single discriminator
   * discriminator: 'type'
   *
   * @example
   * // Multiple discriminators (matches on combination of fields)
   * discriminator: ['type', 'subtype']
   */
  discriminator?: string | string[];
}

const DEFAULT_OPTIONS: SchemaValidationOptions = {
  schema: undefined,
  allowAdditionalProperties: false,
  discriminator: undefined,
};

export type SchemaValidationConfig = RuleConfig<SchemaValidationOptions>;


export const SCHEMA_RULE: Rule<SchemaValidationOptions, 'carvematter/schema-validation'> = {
  key: 'carvematter/schema-validation',
  description: 'Fields should match the schema provided.',
  severity: 'error',
  check: (data, { options = DEFAULT_OPTIONS }) => {
    let schema = options.schema;
    if (!schema) {
      return null;
    }

    // Convert schema to allow additional properties on all objects
    if (options.allowAdditionalProperties) {
      schema = makeLoose(schema);
    }

    const result = schema.safeParse(data);
    if (result.success) return null;

    const discriminator = options.discriminator;
    const flattenedIssues = flattenZodIssues(result.error.issues, [], data, discriminator);

    return flattenedIssues.map(issue => {
      const pathStr = issue.path.length > 0 ? `[${issue.path.map(String).join('.')}] ` : '';
      return {
        message: `${pathStr}${issue.message}`,
        fixable: false,
      };
    });
  },
};
