/**
 * Command palette model (pure, testable). Items come from the navigation registry, quick actions
 * and, for admins, people. Matching is word-prefix first, then substring, across label and hint.
 */
export interface CommandItem {
  id: string;
  label: string;
  group: 'Actions' | 'Pages' | 'People' | 'Preferences';
  hint?: string;
  href?: string;
  /** Extra words that should find this item ("money" → Collections) */
  keywords?: string[];
  run?: () => void;
}

const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '');

/** 0 = no match; higher is better. */
export function scoreCommand(item: CommandItem, query: string): number {
  const q = norm(query.trim());
  if (!q) return 1;
  const label = norm(item.label);
  const hay = norm([item.label, item.hint ?? '', ...(item.keywords ?? [])].join(' '));
  const terms = q.split(/\s+/);
  if (!terms.every((t) => hay.includes(t))) return 0;
  if (label === q) return 100;
  if (label.startsWith(q)) return 80;
  if (label.split(/[\s·/-]+/).some((w) => w.startsWith(terms[0]))) return 60;
  if (label.includes(q)) return 40;
  return 20;
}

const GROUP_ORDER: CommandItem['group'][] = ['Actions', 'Pages', 'People', 'Preferences'];

/** Matching items, best first within each group, groups in a fixed order, capped per group. */
export function filterCommands(items: CommandItem[], query: string, perGroup = 8): CommandItem[] {
  const scored = items
    .map((item, i) => ({ item, i, score: scoreCommand(item, query) }))
    .filter((x) => x.score > 0);
  const out: CommandItem[] = [];
  for (const group of GROUP_ORDER) {
    const inGroup = scored.filter((x) => x.item.group === group).sort((a, b) => b.score - a.score || a.i - b.i);
    // With no query, people are only listed once the user starts typing.
    if (group === 'People' && !query.trim()) continue;
    out.push(...inGroup.slice(0, perGroup).map((x) => x.item));
  }
  return out;
}
