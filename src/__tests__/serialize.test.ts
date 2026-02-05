import { describe, it, expect } from 'vitest';
import { serialize } from '../serialize';

describe('serialize', () => {
  it('should serialize simple object', () => {
    const data = {
      title: 'Hello World',
      date: '2024-01-01',
    };

    const result = serialize(data);

    expect(result).toContain('title: Hello World');
    expect(result).toContain('date: 2024-01-01');
  });

  it('should serialize arrays', () => {
    const data = {
      tags: ['javascript', 'typescript'],
    };

    const result = serialize(data);

    expect(result).toContain('tags:');
    expect(result).toContain('- javascript');
    expect(result).toContain('- typescript');
  });

  it('should serialize nested objects', () => {
    const data = {
      author: {
        name: 'John Doe',
        email: 'john@example.com',
      },
    };

    const result = serialize(data);

    expect(result).toContain('author:');
    expect(result).toContain('name: John Doe');
    expect(result).toContain('email: "john@example.com"');
  });

  it('should handle special characters with quotes', () => {
    const data = {
      title: 'Hello: World',
      url: 'https://example.com',
    };

    const result = serialize(data);

    expect(result).toContain('title: "Hello: World"');
    expect(result).toContain('url: "https://example.com"');
  });

  it('should filter out null and empty values', () => {
    const data = {
      title: 'Hello',
      empty: null,
      emptyArray: [],
      emptyString: '',
    };

    const result = serialize(data);

    expect(result).toContain('title: Hello');
    expect(result).not.toContain('empty:');
    expect(result).not.toContain('emptyArray:');
    expect(result).not.toContain('emptyString:');
  });

  it('should handle boolean and number values', () => {
    const data = {
      draft: true,
      published: false,
      views: 42,
    };

    const result = serialize(data);

    expect(result).toContain('draft: true');
    expect(result).toContain('published: false');
    expect(result).toContain('views: 42');
  });
});
