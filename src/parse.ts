import parser from 'js-yaml';


/** Matches frontmatter delimiter: ---\n */
const FRONTMATTER_DELIMITER_PATTERN = /^---\s*\n/;
/** Matches empty frontmatter: ---\n---\n */
const EMPTY_FRONTMATTER_PATTERN = /^---\s*\n---\s*\n?/;
/** Matches frontmatter with content: ---\n(content)\n---\n(body) */
const FRONTMATTER_PATTERN = /^---\s*\n([\s\S]+?)\n---\s*\n?/;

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

export type ParseResult<T extends Record<string, unknown>> = SuccessfullyParsedFrontMatter<T> | FailedToParseFrontMatter | EmptyFrontMatter;

/**
 * Separate the frontmatter from the body
 * @param content - The content to separate
 * @returns The body and the frontmatter
 */
export function separate(content: string): [string, string] {
  const emptyMatch = content.match(EMPTY_FRONTMATTER_PATTERN);
  if (emptyMatch) {
    const body = content.slice(emptyMatch[0].length);
    return [body, ''];
  }

  const match = content.match(FRONTMATTER_PATTERN);
  if (!match) {
    return [content, ''];
  }
  const frontmatterContent = match[1];
  const body = content.slice(match[0].length);
  return [body, frontmatterContent];
}

/**
 * Parse the content into a data object
 * @param content - The content to parse
 * @returns The data object
 */
export function parse<T extends Record<string, unknown>>(content: string): ParseResult<T> {
  const [body, frontmatter] = separate(content);

  if (!frontmatter && !content.match(FRONTMATTER_DELIMITER_PATTERN)) {
    return { data: null, frontmatter: '', body, hasFrontmatter: false, parseError: null };
  }

  if (!frontmatter.trim()) {
    return { data: {} as T, frontmatter, body, hasFrontmatter: true, parseError: null };
  }

  try {
    const data = (parser.load(frontmatter, {
      schema: parser.JSON_SCHEMA
    }) ?? {}) as T;
    return { data, frontmatter, body, hasFrontmatter: true, parseError: null };
  } catch (error) {
    return { data: null, frontmatter, body, hasFrontmatter: true, parseError: error as Error };
  }
}
