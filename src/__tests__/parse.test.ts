import { describe, it, expect } from 'vitest';
import { parse, separate } from '../parse';

describe('parse', () => {
  it('should parse valid frontmatter', () => {
    const content = `---
title: Hello World
date: 2024-01-01
---
Content here`;

    const result = parse(content);

    expect(result.hasFrontmatter).toBe(true);
    expect(result.data).toEqual({
      title: 'Hello World',
      date: '2024-01-01',
    });
    expect(result.body).toBe('Content here');
    expect(result.parseError).toBeNull();
  });

  it('should handle empty frontmatter', () => {
    const content = `---
---
Content here`;

    const result = parse(content);

    expect(result.hasFrontmatter).toBe(true);
    expect(result.data).toEqual({});
    expect(result.body).toBe('Content here');
  });

  it('should handle content without frontmatter', () => {
    const content = `Content here`;

    const result = parse(content);

    expect(result.hasFrontmatter).toBe(false);
    expect(result.data).toBeNull();
    expect(result.body).toBe('Content here');
    expect(result.frontmatter).toBe('');
  });

  it('should handle invalid YAML', () => {
    const content = `---
title: [invalid
---
Content here`;

    const result = parse(content);

    expect(result.hasFrontmatter).toBe(true);
    expect(result.data).toBeNull();
    expect(result.parseError).toBeInstanceOf(Error);
  });

  it('should handle nested objects', () => {
    const content = `---
author:
  name: John Doe
  email: john@example.com
tags:
  - javascript
  - typescript
---
Content here`;

    const result = parse(content);

    expect(result.data).toEqual({
      author: {
        name: 'John Doe',
        email: 'john@example.com',
      },
      tags: ['javascript', 'typescript'],
    });
  });

  it('should handle malformed delimiters', () => {
    const content = `--title: Hello
Content here`;

    const result = parse(content);

    expect(result.hasFrontmatter).toBe(false);
    expect(result.body).toBe(content);
  });
});

describe('separate', () => {
  it('should separate frontmatter from body', () => {
    const content = `---
title: Hello
---
Body content`;

    const [body, frontmatter] = separate(content);

    expect(frontmatter).toBe('title: Hello');
    expect(body).toBe('Body content');
  });

  it('should handle content without frontmatter', () => {
    const content = `Body content`;

    const [body, frontmatter] = separate(content);

    expect(frontmatter).toBe('');
    expect(body).toBe('Body content');
  });
});
