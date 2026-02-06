import z from "zod";

type ZodIssue = z.core.$ZodIssue;

type FlattenedIssue = { message: string; path: PropertyKey[] };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyZodSchema = z.ZodType<any, any>;

type Discriminator = string | string[];

/**
 * Recursively converts a Zod schema to allow additional properties.
 * Handles ZodObject, ZodUnion, ZodIntersection, ZodOptional, ZodNullable, ZodDefault, ZodArray.
 */
export function makeLoose(schema: AnyZodSchema): AnyZodSchema {
  const def = schema._zod.def as unknown as Record<string, unknown>;
  const type = def.type as string;

  // Handle ZodObject - convert to looseObject
  if (type === 'object') {
    const objectSchema = schema as z.ZodObject;
    const looseShape: Record<string, AnyZodSchema> = {};
    for (const [key, value] of Object.entries(objectSchema.shape)) {
      looseShape[key] = makeLoose(value as AnyZodSchema);
    }
    return z.looseObject(looseShape);
  }

  // Handle ZodUnion - make each option loose
  if (type === 'union') {
    const options = (def.options as AnyZodSchema[]).map((option) => makeLoose(option));
    return z.union(options as [AnyZodSchema, AnyZodSchema, ...AnyZodSchema[]]);
  }

  // Handle ZodIntersection - make both sides loose
  if (type === 'intersection') {
    return z.intersection(
      makeLoose(def.left as AnyZodSchema),
      makeLoose(def.right as AnyZodSchema)
    );
  }

  // Handle ZodOptional - unwrap, make loose, rewrap
  if (type === 'optional') {
    return makeLoose(def.innerType as AnyZodSchema).optional();
  }

  // Handle ZodNullable - unwrap, make loose, rewrap
  if (type === 'nullable') {
    return makeLoose(def.innerType as AnyZodSchema).nullable();
  }

  // Handle ZodDefault - unwrap, make loose, rewrap
  if (type === 'default') {
    return makeLoose(def.innerType as AnyZodSchema).default(def.defaultValue as never);
  }

  // Handle ZodArray - make the element type loose
  if (type === 'array') {
    return z.array(makeLoose(def.element as AnyZodSchema));
  }

  // For other types (primitives, etc.), return as-is
  return schema;
}

/**
 * Get discriminator values from data for the given discriminator field(s).
 * Returns a map of field name to value.
 */
function getDiscriminatorValues(
  data: unknown,
  discriminator: Discriminator
): Map<string, unknown> {
  const values = new Map<string, unknown>();
  if (!data || typeof data !== 'object') {
    return values;
  }

  const fields = Array.isArray(discriminator) ? discriminator : [discriminator];
  const record = data as Record<string, unknown>;

  for (const field of fields) {
    if (field in record) {
      values.set(field, record[field]);
    }
  }

  return values;
}

/**
 * Check if a branch's errors indicate it expects the given discriminator values.
 * Returns a score: higher means better match (more discriminator fields match).
 * Returns -1 if no discriminator fields are found in the branch.
 */
function scoreBranchByDiscriminator(
  branchErrors: ZodIssue[],
  discriminatorValues: Map<string, unknown>,
  discriminator: Discriminator
): number {
  const fields = Array.isArray(discriminator) ? discriminator : [discriminator];
  let matchCount = 0;
  let hasDiscriminatorError = false;

  for (const error of branchErrors) {
    // Check if this error is about a discriminator field
    if (error.path.length === 1 && fields.includes(error.path[0] as string)) {
      hasDiscriminatorError = true;
      const fieldName = error.path[0] as string;
      const actualValue = discriminatorValues.get(fieldName);

      // Check if the error is about an invalid_value (literal mismatch)
      if (error.code === 'invalid_value') {
        // The branch expects one of these values
        const expectedValues = error.values as unknown[];
        if (expectedValues.includes(actualValue)) {
          matchCount++;
        }
      } else if (error.code === 'invalid_type') {
        // Type mismatch on discriminator - this branch doesn't match
        continue;
      }
    }
  }

  // If no discriminator errors found, check if the branch has no errors on discriminator fields
  // (meaning the discriminator values match)
  if (!hasDiscriminatorError) {
    // This branch might match all discriminator fields - give it a high score
    return fields.length;
  }

  return matchCount > 0 ? matchCount : -1;
}

/**
 * Find the union branch that best matches the data based on discriminator fields.
 * Returns the errors from the matching branch, or null if no match found.
 */
export function findMatchingBranchByDiscriminator(
  branchErrors: ZodIssue[][],
  data: unknown,
  discriminator: Discriminator
): ZodIssue[] | null {
  const discriminatorValues = getDiscriminatorValues(data, discriminator);

  if (discriminatorValues.size === 0) {
    // No discriminator values in data, can't determine branch
    return null;
  }

  let bestBranch: ZodIssue[] | null = null;
  let bestScore = -1;

  for (const branch of branchErrors) {
    const score = scoreBranchByDiscriminator(branch, discriminatorValues, discriminator);

    if (score > bestScore) {
      bestScore = score;
      bestBranch = branch;
    } else if (score === bestScore && bestBranch !== null) {
      // Tie-breaker: prefer branch with fewer errors
      if (branch.length < bestBranch.length) {
        bestBranch = branch;
      }
    }
  }

  return bestBranch;
}

/**
 * Flattens Zod issues, extracting nested errors from unions.
 * For union types, only shows errors from the branch that was closest to matching
 * (the one with the fewest errors), making error messages much more readable.
 *
 * When discriminator is provided, uses the discriminator field(s) to find the
 * matching branch instead of just picking the one with fewest errors.
 */
export function flattenZodIssues(
  issues: ZodIssue[],
  basePath: PropertyKey[] = [],
  data?: unknown,
  discriminator?: Discriminator
): FlattenedIssue[] {
  const flattened: FlattenedIssue[] = [];

  for (const issue of issues) {
    if (issue.code === 'invalid_union') {
      // In Zod v4, invalid_union has 'errors' which is an array of ZodIssue arrays (one per branch)
      if (issue.errors && issue.errors.length > 0) {
        let selectedBranch: ZodIssue[] | null = null;

        // If discriminator is provided, try to find the matching branch
        if (discriminator && data) {
          selectedBranch = findMatchingBranchByDiscriminator(
            issue.errors,
            data,
            discriminator
          );
        }

        // Fallback: find the branch with the fewest errors (closest to matching)
        if (!selectedBranch) {
          selectedBranch = issue.errors.reduce((best: ZodIssue[], current: ZodIssue[]) =>
            current.length < best.length ? current : best
          );
        }

        // Only flatten errors from the selected branch
        const branchIssues = flattenZodIssues(
          selectedBranch,
          [...basePath, ...issue.path],
          data,
          discriminator
        );
        flattened.push(...branchIssues);
      } else {
        // Fallback if structure is different
        flattened.push({ message: issue.message, path: [...basePath, ...issue.path] });
      }
    } else {
      // Regular issue - format a more descriptive message
      let message = issue.message;

      // Enhance messages for common error types
      if (issue.code === 'invalid_type') {
        message = `Expected ${issue.expected}`;
      } else if (issue.code === 'unrecognized_keys') {
        message = `Unrecognized keys: ${issue.keys.map((k: string) => `"${k}"`).join(', ')}`;
      } else if (issue.code === 'invalid_value') {
        message = `Invalid value. Expected one of: ${issue.values.map((v: z.core.util.Primitive) => JSON.stringify(v)).join(', ')}`;
      }

      flattened.push({ message, path: [...basePath, ...issue.path] });
    }
  }

  return flattened;
}
