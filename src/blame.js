import { groupBy, sumTokens, countCalls } from './stats.js';

export function blame(events) {
  const groups = groupBy(events, (ev) => `${ev.kind}|${ev.label}`);

  const items = [];
  for (const [key, evts] of groups) {
    const sep = key.indexOf('|');          // labels (shell commands) may contain '|', so split on the first one only
    const kind = key.slice(0, sep);
    const label = key.slice(sep + 1);
    const totalTokens = sumTokens(evts);
    const calls = countCalls(evts);
    const sources = new Set(evts.map((e) => e.source));
    items.push({
      kind,
      label,
      approxTokens: totalTokens,
      calls,
      sources: [...sources],
      events: evts,
    });
  }

  items.sort((a, b) => b.approxTokens - a.approxTokens);
  return items;
}
