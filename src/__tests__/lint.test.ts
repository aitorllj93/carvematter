import { describe, it, expect } from 'vitest';
import { lint } from '../lint';
import type { Rules } from '../rules';
import { z } from 'zod';

describe('lint', () => {
  it('should return valid result for correct data', () => {
    const data = { title: 'Test', date: '2024-01-01' };
    const result = lint(data);

    expect(result).toBeDefined();
    expect(Array.isArray(result.errors)).toBe(true);
    expect(Array.isArray(result.warnings)).toBe(true);
    expect(typeof result.valid).toBe('boolean');
    expect(typeof result.fixable).toBe('boolean');
  });

  it('should respect rule severity off', () => {
    const data = { title: 'Test', date: '2024-01-01' };
    const rules: Rules = {
      'carvematter/sort-fields': {
        key: 'carvematter/sort-fields',
        severity: 'off',
      },
      'carvematter/schema-validation': {
        key: 'carvematter/schema-validation',
        severity: 'off',
      },
    };

    const result = lint(data, rules);

    expect(result.errors).toHaveLength(0);
    expect(result.warnings).toHaveLength(0);
    expect(result.valid).toBe(true);
  });

  it('should aggregate errors from schema validation', () => {
    const schema = z.object({
      title: z.string(),
      date: z.string(),
    });

    const data = { title: 123 }; // Invalid: title should be string

    const rules: Rules = {
      'carvematter/schema-validation': {
        key: 'carvematter/schema-validation',
        severity: 'error',
        options: {
          schema,
        },
      },
    };

    const result = lint(data, rules);

    expect(result.errors.length).toBeGreaterThan(0);
    expect(result.valid).toBe(false);
  });

  it('should handle empty rules object', () => {
    const data = { title: 'Test' };
    const result = lint(data, {} as Rules);

    expect(result).toBeDefined();
    expect(Array.isArray(result.errors)).toBe(true);
    expect(Array.isArray(result.warnings)).toBe(true);
  });

  it('should determine fixable status from rules', () => {
    const data = { date: '2024-01-01', title: 'Test' };

    const rules: Rules = {
      'carvematter/sort-fields': {
        key: 'carvematter/sort-fields',
        severity: 'warning',
        options: {
          order: ['title', 'date'],
        },
      },
    };

    const result = lint(data, rules);

    expect(result.fixable).toBe(true);
  });
});
