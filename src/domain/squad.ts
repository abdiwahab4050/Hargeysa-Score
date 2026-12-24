export function parseSquadEntries(input: string): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const segment of input.split(/[,;\n]+/)) {
    const trimmed = segment.trim();
    if (!trimmed) continue;
    // If segment is only jersey numbers separated by spaces (e.g. "1 13 25" or "#1 #13"), split each number.
    const isNumbersOnly = /^(#?\d+\s+)+#?\d+$/.test(trimmed);
    const items = isNumbersOnly
      ? trimmed.split(/\s+/).map((n) => n.replace(/^#/, '').trim())
      : [trimmed.replace(/^#(\d+)$/, '$1')];
    for (const item of items) {
      if (!item) continue;
      const key = item.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      result.push(item);
    }
  }
  return result;
}

export function formatSquadEntry(entry: string): string {
  const trimmed = entry.trim();
  if (!trimmed) return '';
  const bare = trimmed.replace(/^#/, '');
  return /^\d+$/.test(bare) ? `#${bare}` : trimmed;
}

