

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})?)?$/;
const TIME_REGEX = /^\d{2}:\d{2}$/;
const PHONE_REGEX = /^\+[1-9]\d{1,14}$/;

function isPlainObject(value: unknown): boolean {
  return typeof value === "object" && value !== null && !Array.isArray(value);
};

function needsQuotes(value: string): boolean {
  if (typeof value !== 'string') return false;
  if (ISO_DATE_REGEX.test(value) || TIME_REGEX.test(value)) {
    return false;
  }
  return value.includes("[") || value.includes("]") || value.includes(":") || value.includes("#") || value.includes("@") || PHONE_REGEX.test(value);
};

function serializeValue(value: unknown, indent = ""): string[] {
  if (value === null || value === undefined) {
    return [""];
  }

  if (typeof value === "string") {
    if (needsQuotes(value)) {
      return [`"${value}"`];
    }
    return [value];
  }

  if (typeof value === "number" || typeof value === "boolean") {
    return [String(value)];
  }

  if (Array.isArray(value)) {
    const lines = [];
    for (const item of value) {
      if (item === null || item === undefined || item === "") {
        continue;
      }
      if (isPlainObject(item)) {
        const objEntries = Object.entries(item);
        for (let i = 0; i < objEntries.length; i++) {
          const [key, val] = objEntries[i];
          const serialized = serializeValue(val);
          if (i === 0) {
            lines.push(`${indent}- ${key}: ${serialized[0]}`);
          } else {
            lines.push(`${indent}  ${key}: ${serialized[0]}`);
          }
        }
      } else {
        const serialized = serializeValue(item);
        lines.push(`${indent}- ${serialized[0]}`);
      }
    }
    return lines;
  }

  if (isPlainObject(value)) {
    const lines = [];
    for (const [key, val] of Object.entries(value)) {
      const serialized = serializeValue(val, indent + "  ");
      if (Array.isArray(val) || isPlainObject(val)) {
        lines.push(`${indent}${key}:`);
        lines.push(...serialized);
      } else {
        lines.push(`${indent}${key}: ${serialized[0]}`);
      }
    }
    return lines;
  }

  return [String(value)];
};

export function serialize<TData extends Record<string, unknown>>(data: TData): string {
  const yamlLines: string[] = [];

  for (const [key, value] of Object.entries(data)) {
    // Skip null, undefined, and empty string values
    if (value === null || value === undefined || value === "") {
      continue;
    }

    if (Array.isArray(value)) {
      const filteredItems = value.filter(
        (item) => item !== null && item !== undefined && item !== ""
      );
      if (filteredItems.length === 0) {
        continue;
      }
      yamlLines.push(`${key}:`);
      yamlLines.push(...serializeValue(filteredItems, "  "));
    } else if (isPlainObject(value)) {
      yamlLines.push(`${key}:`);
      yamlLines.push(...serializeValue(value, "  "));
    } else if (typeof value === "string") {
      if (needsQuotes(value)) {
        yamlLines.push(`${key}: "${value}"`);
      } else {
        yamlLines.push(`${key}: ${value}`);
      }
    } else {
      yamlLines.push(`${key}: ${value}`);
    }
  }

  return yamlLines.join("\n");
}
