import parser from 'js-yaml';

type SuccessfullyParsedFrontMatter<T extends Record<string, unknown>> = {
  data: T;
  frontmatter: string;
  body: string;
  hasFrontmatter: true;
  parseError: null;
}

type FailedToParseFrontMatter = {
  data: null;
  frontmatter: string;
  body: string;
  hasFrontmatter: true;
  parseError: Error;
}

type EmptyFrontMatter = {
  data: null;
  frontmatter: string;
  body: string;
  hasFrontmatter: false;
  parseError: null;
}

type ParseResult<T extends Record<string, unknown>> = SuccessfullyParsedFrontMatter<T> | FailedToParseFrontMatter | EmptyFrontMatter;

/**
 * Separate the frontmatter from the body
 * @param content - The content to separate
 * @returns The body and the frontmatter
 */
export function separate(content: string): [string, string] {
  const frontmatterRegex = /^---\s*\n([\s\S]*?)\n---\s*\n?/;
  const match = content.match(frontmatterRegex);
  if (!match) {
    return [content, ''];
  }
  return [content.slice(match[0].length), match[1]];
}

/**
 * Parse the content into a data object
 * @param content - The content to parse
 * @returns The data object
 */
export function parse<T extends Record<string, unknown>>(content: string): ParseResult<T> {
  const [body, frontmatter] = separate(content);

  try {
    const data = parser.load(frontmatter, {
      schema: parser.JSON_SCHEMA
    }) as T;
    return { data, frontmatter, body, hasFrontmatter: true, parseError: null };
  } catch (error) {
    return { data: null, frontmatter, body, hasFrontmatter: true, parseError: error as Error };
  }
}
