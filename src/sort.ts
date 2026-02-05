export function sort<T extends Record<string, unknown>>(data: T, order: string[]): T {
  let sorted: Record<string, unknown> = {};

  for (const key of order) {
    if (key in data) {
      sorted[key] = data[key];
    }
  }

  for (const key of Object.keys(data)) {
    if (!(key in sorted)) {
      sorted[key] = data[key];
    }
  }

  return sorted as T;
}
