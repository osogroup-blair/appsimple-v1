import type { IdPrefix } from '../types/blueprint-v3';
import { ID_PREFIXES } from '../types/blueprint-v3';

/** Counter state per prefix for sequential ID generation */
const counters: Record<string, number> = {};

/**
 * Generates a sequential ID with the given prefix.
 * Pattern: `{PREFIX}-{###}` (e.g., `VS-001`, `BO-012`)
 * Uses `PH-##` for phases and `UG-##` for user groups (2-digit).
 *
 * Supports auto-generate with optional manual override.
 */
export function generateId(prefix: IdPrefix | string): string {
  const normalizedPrefix = prefix.toUpperCase();

  if (!counters[normalizedPrefix]) {
    counters[normalizedPrefix] = 0;
  }
  counters[normalizedPrefix]++;

  // PH and UG use 2-digit padding, everything else uses 3-digit
  const twoDigitPrefixes = [ID_PREFIXES.PHASE, ID_PREFIXES.USER_GROUP];
  const padLength = twoDigitPrefixes.includes(normalizedPrefix as any) ? 2 : 3;

  return `${normalizedPrefix}-${String(counters[normalizedPrefix]).padStart(padLength, '0')}`;
}

/**
 * Initializes the counter for a given prefix to avoid ID collisions
 * when loading an existing blueprint. Scans existing IDs and sets
 * the counter to max+1.
 */
export function syncCounters(existingIds: string[]): void {
  for (const id of existingIds) {
    const match = id.match(/^([A-Z_]+)-(\d+)$/);
    if (match) {
      const [, prefix, numStr] = match;
      const num = parseInt(numStr, 10);
      if (!counters[prefix] || counters[prefix] < num) {
        counters[prefix] = num;
      }
    }
  }
}

/**
 * Validates that an ID matches the expected pattern for its prefix.
 * Returns true if valid, false otherwise. Allows manual override IDs
 * as long as they follow {PREFIX}-{digits} format.
 */
export function isValidId(id: string, expectedPrefix?: string): boolean {
  const pattern = expectedPrefix
    ? new RegExp(`^${expectedPrefix}-\\d{2,3}$`)
    : /^[A-Z_]+-\d{2,3}$/;
  return pattern.test(id);
}

/**
 * Extracts all IDs from a blueprint for counter synchronization.
 */
export function extractAllIds(blueprint: any): string[] {
  const ids: string[] = [];

  function walk(obj: any) {
    if (!obj || typeof obj !== 'object') return;
    if (Array.isArray(obj)) {
      obj.forEach(walk);
      return;
    }
    for (const [key, value] of Object.entries(obj)) {
      if (typeof value === 'string' && /^[A-Z_]+-\d{2,3}$/.test(value) && key.endsWith('_id')) {
        ids.push(value);
      }
      walk(value);
    }
  }

  walk(blueprint);
  return ids;
}
