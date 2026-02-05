import { describe, it, expect } from 'vitest';
import { SORT_FIELDS_RULE } from '../sort-fields';
import type { SortFieldsConfig } from '../sort-fields';

describe('sort-fields rule', () => {
  it('should pass when fields are in correct order', () => {
    const data = {
      title: 'Test',
      date: '2024-01-01',
      tags: ['test'],
    };

    const config: SortFieldsConfig = {
      key: 'carvematter/sort-fields',
      severity: 'warning',
      options: {
        order: ['title', 'date', 'tags'],
      },
    };

    const result = SORT_FIELDS_RULE.check(data, config);

    expect(result).toBeNull();
  });

  it('should fail when fields are out of order', () => {
    const data = {
      date: '2024-01-01',
      title: 'Test',
      tags: ['test'],
    };

    const config: SortFieldsConfig = {
      key: 'carvematter/sort-fields',
      severity: 'warning',
      options: {
        order: ['title', 'date', 'tags'],
      },
    };

    const result = SORT_FIELDS_RULE.check(data, config);

    expect(result).not.toBeNull();
    expect(result?.[0].fixable).toBe(true);
  });

  it('should return null when no order specified', () => {
    const data = {
      title: 'Test',
      date: '2024-01-01',
    };

    const config: SortFieldsConfig = {
      key: 'carvematter/sort-fields',
      severity: 'warning',
      options: {},
    };

    const result = SORT_FIELDS_RULE.check(data, config);

    expect(result).toBeNull();
  });

  it('should fix fields order', () => {
    const data = {
      date: '2024-01-01',
      title: 'Test',
      tags: ['test'],
    };

    const config: SortFieldsConfig = {
      key: 'carvematter/sort-fields',
      severity: 'warning',
      options: {
        order: ['title', 'date', 'tags'],
      },
    };

    const fixed = SORT_FIELDS_RULE.fix!(data, config);

    expect(Object.keys(fixed)).toEqual(['title', 'date', 'tags']);
    expect(fixed.title).toBe('Test');
    expect(fixed.date).toBe('2024-01-01');
    expect(fixed.tags).toEqual(['test']);
  });

  it('should handle extra fields not in order', () => {
    const data = {
      title: 'Test',
      extra: 'field',
      date: '2024-01-01',
    };

    const config: SortFieldsConfig = {
      key: 'carvematter/sort-fields',
      severity: 'warning',
      options: {
        order: ['title', 'date'],
      },
    };

    const fixed = SORT_FIELDS_RULE.fix!(data, config);

    expect(Object.keys(fixed)[0]).toBe('title');
    expect(Object.keys(fixed)[1]).toBe('date');
    expect(fixed.extra).toBe('field');
  });
});
