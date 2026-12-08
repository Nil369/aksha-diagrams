/**
 * Deterministic 32-bit FNV-1a hash converted to compact base-36 string.
 * Guarantees deterministic, collision-resistant `<defs>` IDs across multiple diagrams
 * on the same page without relying on random counters or mutable global state.
 */
export function fnv1aHash(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(36).padStart(7, '0');
}

export function createIdFactory(seed: string): (localId: string) => string {
  const prefix = `ad-${fnv1aHash(seed)}`;
  const seen = new Map<string, number>();

  return (localId: string): string => {
    const clean = localId.replace(/[^a-zA-Z0-9_-]/g, '-');
    const count = seen.get(clean) ?? 0;
    seen.set(clean, count + 1);
    return count === 0 ? `${prefix}-${clean}` : `${prefix}-${clean}-${count}`;
  };
}
