import { Rule, RuleKey, RuleConfig, RuleMessage } from "./types";
import { SCHEMA_RULE, SchemaValidationConfig } from "./schema-validation";
import { SORT_FIELDS_RULE, SortFieldsConfig } from "./sort-fields";

// In execution order
export const RULES = [
  SCHEMA_RULE,
  SORT_FIELDS_RULE,
] as Rule[];

export type Rules = Partial<{
  'carvematter/schema-validation': SchemaValidationConfig;
  'carvematter/sort-fields': SortFieldsConfig;
}>;

// Re-export types
export type { Rule, RuleKey, RuleConfig, RuleMessage };
