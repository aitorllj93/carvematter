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

  describe('discriminator support', () => {
    it('should use single discriminator to select correct union branch', () => {
      const schema = z.union([
        z.object({
          type: z.literal('post'),
          title: z.string(),
          content: z.string(),
        }),
        z.object({
          type: z.literal('page'),
          title: z.string(),
          slug: z.string(),
        }),
      ]);

      // Data is a 'post' but missing 'content'
      const data = {
        type: 'post',
        title: 'My Post',
      };

      const config: SchemaValidationConfig = {
        severity: 'error',
        options: {
          schema,
          discriminator: 'type',
        },
      };

      const result = SCHEMA_RULE.check(data, config);

      expect(result).not.toBeNull();
      // Should only show error about missing 'content', not about 'slug'
      expect(result?.length).toBe(1);
      expect(result?.[0].message).toContain('content');
    });

    it('should use multiple discriminators to select correct union branch', () => {
      const schema = z.union([
        z.object({
          type: z.literal('content'),
          subtype: z.literal('post'),
          title: z.string(),
          content: z.string(),
        }),
        z.object({
          type: z.literal('content'),
          subtype: z.literal('page'),
          title: z.string(),
          slug: z.string(),
        }),
        z.object({
          type: z.literal('media'),
          subtype: z.literal('image'),
          url: z.string(),
          alt: z.string(),
        }),
      ]);

      // Data is a 'content/page' but missing 'slug'
      const data = {
        type: 'content',
        subtype: 'page',
        title: 'My Page',
      };

      const config: SchemaValidationConfig = {
        severity: 'error',
        options: {
          schema,
          discriminator: ['type', 'subtype'],
        },
      };

      const result = SCHEMA_RULE.check(data, config);

      expect(result).not.toBeNull();
      // Should only show error about missing 'slug', not about 'content', 'url', or 'alt'
      expect(result?.length).toBe(1);
      expect(result?.[0].message).toContain('slug');
    });

    it('should fall back to fewest errors when discriminator does not match', () => {
      const schema = z.union([
        z.object({
          type: z.literal('post'),
          title: z.string(),
        }),
        z.object({
          type: z.literal('page'),
          slug: z.string(),
        }),
      ]);

      // Data has unknown type
      const data = {
        type: 'unknown',
        title: 'Test',
      };

      const config: SchemaValidationConfig = {
        severity: 'error',
        options: {
          schema,
          discriminator: 'type',
        },
      };

      const result = SCHEMA_RULE.check(data, config);

      expect(result).not.toBeNull();
      // Should still return some error (fallback behavior)
      expect(result?.length).toBeGreaterThan(0);
    });
  });
});
