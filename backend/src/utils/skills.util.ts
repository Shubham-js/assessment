export function normalizeSkills(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    // Strip HTML/script tags to prevent XSS payloads being stored
    const stripped = item.replace(/<[^>]*>/g, '').trim().toLowerCase().slice(0, 30);
    if (stripped && !seen.has(stripped)) {
      seen.add(stripped);
      result.push(stripped);
    }
    if (result.length >= 10) break;
  }
  return result;
}
