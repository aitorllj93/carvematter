import { sort } from "../sort";

import type { Rule, RuleConfig } from "./types";

export type SortFieldsOptions = {
  order?: string[];
}

const ERROR_MESSAGE = 'Fields should be sorted based on the order provided.';

const DEFAULT_OPTIONS: SortFieldsOptions = {
  order: undefined,
};

export type SortFieldsConfig = RuleConfig<SortFieldsOptions, 'carvematter/sort-fields'>;

export const SORT_FIELDS_RULE: Rule<SortFieldsOptions, 'carvematter/sort-fields'> = {
  key: 'carvematter/sort-fields',
  description: 'Fields should be sorted based on the order provided.',
  severity: 'warning',
  check: (data, { options = DEFAULT_OPTIONS}) => {
    if (!options.order) {
      return null;
    }

    const sorted = sort(data, options.order);
    const passes = JSON.stringify(sorted) === JSON.stringify(data);

    if (passes) return null;

    return [
      {
        message: ERROR_MESSAGE,
        line: 0,
        column: 0,
        fixable: true,
      },
    ];
  },
  fix: (data, { options = DEFAULT_OPTIONS}) => {
    if (!options.order) {
      return data;
    }

    const sorted = sort(data, options.order);

    return sorted;
  },
};
