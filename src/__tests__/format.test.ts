import { describe, it, expect } from 'vitest';
import { format } from '../format';
import type { Rules } from '../rules';

describe('format', () => {
  it('should apply fix functions from rules', () => {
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

    const result = format(data, rules);

    expect(Object.keys(result)[0]).toBe('title');
    expect(Object.keys(result)[1]).toBe('date');
  });

  it('should skip rules with severity off', () => {
    const data = { date: '2024-01-01', title: 'Test' };
    const rules: Rules = {
      'carvematter/sort-fields': {
        key: 'carvematter/sort-fields',
        severity: 'off',
        options: {
          order: ['title', 'date'],
        },
      },
    };

    const result = format(data, rules);

    // Should not be sorted since rule is off
    expect(Object.keys(result)[0]).toBe('date');
  });

  it('should remove null values', () => {
    const data = {
      title: 'Test',
      nullValue: null,
      empty: null,
    };

    const rules: Rules = {} as Rules;
    const result = format(data, rules);

    expect(result.title).toBe('Test');
    expect(result.nullValue).toBeUndefined();
    expect(result.empty).toBeUndefined();
  });

  it('should preserve data when no rules apply', () => {
    const data = { title: 'Test', date: '2024-01-01' };
    const rules: Rules = {} as Rules;

    const result = format(data, rules);

    expect(result.title).toBe('Test');
    expect(result.date).toBe('2024-01-01');
  });

  it('should apply multiple rules in order', () => {
    const data = {
      date: '2024-01-01',
      title: 'Test',
      nullValue: null,
    };

    const rules: Rules = {
      'carvematter/sort-fields': {
        key: 'carvematter/sort-fields',
        severity: 'warning',
        options: {
          order: ['title', 'date'],
        },
      },
    };

    const result = format(data, rules);

    expect(Object.keys(result)[0]).toBe('title');
    expect(result.nullValue).toBeUndefined();
  });
});
