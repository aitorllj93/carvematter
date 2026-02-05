import { describe, it, expect } from 'vitest';
import { z } from 'zod';
import { SCHEMA_RULE } from '../schema-validation';
import type { SchemaValidationConfig } from '../schema-validation';

describe('schema-validation rule', () => {
  it('should pass when data matches schema', () => {
    const schema = z.object({
      title: z.string(),
      date: z.string(),
    });

    const data = {
      title: 'Test',
      date: '2024-01-01',
    };

    const config: SchemaValidationConfig = {
      key: 'carvematter/schema-validation',
      severity: 'error',
      options: {
        schema,
      },
    };

    const result = SCHEMA_RULE.check(data, config);

    expect(result).toBeNull();
  });

  it('should fail when data does not match schema', () => {
    const schema = z.object({
      title: z.string(),
      date: z.string(),
    });

    const data = {
      title: 123, // Should be string
      date: '2024-01-01',
    };

    const config: SchemaValidationConfig = {
      key: 'carvematter/schema-validation',
      severity: 'error',
      options: {
        schema,
      },
    };

    const result = SCHEMA_RULE.check(data, config);

    expect(result).not.toBeNull();
    expect(result?.[0].message).toBeDefined();
    expect(result?.[0].fixable).toBe(false);
  });

  it('should return null when no schema provided', () => {
    const data = {
      title: 'Test',
    };

    const config: SchemaValidationConfig = {
      key: 'carvematter/schema-validation',
      severity: 'error',
      options: {},
    };

    const result = SCHEMA_RULE.check(data, config);

    expect(result).toBeNull();
  });

  it('should handle nested schemas', () => {
    const schema = z.object({
      author: z.object({
        name: z.string(),
        email: z.email(),
      }),
    });

    const data = {
      author: {
        name: 'John Doe',
        email: 'john@example.com',
      },
    };

    const config: SchemaValidationConfig = {
      key: 'carvematter/schema-validation',
      severity: 'error',
      options: {
        schema,
      },
    };

    const result = SCHEMA_RULE.check(data, config);

    expect(result).toBeNull();
  });

  it('should handle array schemas', () => {
    const schema = z.object({
      tags: z.array(z.string()),
    });

    const data = {
      tags: ['javascript', 'typescript'],
    };

    const config: SchemaValidationConfig = {
      key: 'carvematter/schema-validation',
      severity: 'error',
      options: {
        schema,
      },
    };

    const result = SCHEMA_RULE.check(data, config);

    expect(result).toBeNull();
  });

  it('should provide error messages for validation failures', () => {
    const schema = z.object({
      email: z.email(),
    });

    const data = {
      email: 'not-an-email',
    };

    const config: SchemaValidationConfig = {
      key: 'carvematter/schema-validation',
      severity: 'error',
      options: {
        schema,
      },
    };

    const result = SCHEMA_RULE.check(data, config);

    expect(result).not.toBeNull();
    expect(result?.[0].message).toContain('email');
  });
});
