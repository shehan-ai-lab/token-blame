import { blame } from './blame.js';
import { topOffenders } from './report.js';

export function generateDemoEvents(cutoff, sourceFilter = 'all') {
  const now = Date.now();
  const events = [];

  const cls = [
    { what: 'mcp__github/search', label: 'mcp__github/search', kind: 'mcp', tokens: 98000, calls: 95 },
    { what: 'mcp__jenkins/builds', label: 'mcp__jenkins/builds', kind: 'mcp', tokens: 72000, calls: 64 },
    { what: 'mcp__jira/issues', label: 'mcp__jira/issues', kind: 'mcp', tokens: 61000, calls: 71 },
    { what: 'Bash', label: 'npm test', kind: 'command', tokens: 45000, calls: 38 },
    { what: 'Read', label: '/packages/app/src/db/schema.ts', kind: 'file', tokens: 28000, calls: 42 },
    { what: 'Bash', label: 'pytest -v', kind: 'command', tokens: 22000, calls: 16 },
    { what: 'Bash', label: 'git diff --stat', kind: 'command', tokens: 12000, calls: 21 },
    { what: 'Read', label: '/logs/production.log', kind: 'file', tokens: 11000, calls: 13 },
    { what: 'grep', label: 'grep error logs', kind: 'command', tokens: 9500, calls: 14 },
    { what: 'mcp__slack/messages', label: 'mcp__slack/messages', kind: 'mcp', tokens: 8800, calls: 12 },
  ];

  const includeSource = (src) => sourceFilter === 'all' || sourceFilter === src;

  for (const c of cls) {
    for (let i = 0; i < c.calls && i < 50; i++) {
      const ts = now - Math.floor(Math.random() * 7 * 24 * 60 * 60 * 1000);
      if (ts < cutoff) continue;
      if (!includeSource('claude')) continue;
      events.push({
        source: 'claude',
        kind: c.kind,
        label: c.label,
        approxTokens: Math.round(c.tokens / c.calls),
        calls: 1,
        timestamp: ts,
        what: c.what,
        payload: { ok: true },
      });
    }
  }

  const codexItems = [
    { what: 'Bash', label: 'npm run build', kind: 'command', tokens: 32000, calls: 24 },
    { what: 'Bash', label: 'npm test', kind: 'command', tokens: 18000, calls: 19 },
    { what: 'Read', label: '/src/index.ts', kind: 'file', tokens: 9500, calls: 22 },
  ];

  for (const c of codexItems) {
    for (let i = 0; i < c.calls && i < 30; i++) {
      const ts = now - Math.floor(Math.random() * 7 * 24 * 60 * 60 * 1000);
      if (ts < cutoff) continue;
      if (!includeSource('codex')) continue;
      events.push({
        source: 'codex',
        kind: c.kind,
        label: c.label,
        approxTokens: Math.round(c.tokens / c.calls),
        calls: 1,
        timestamp: ts,
        what: c.what,
        payload: { ok: true },
      });
    }
  }

  const geminiItems = [
    { what: 'mcp__calendar/events', label: 'mcp__calendar/events', kind: 'mcp', tokens: 24000, calls: 18 },
    { what: 'Bash', label: 'npx jest', kind: 'command', tokens: 14000, calls: 11 },
    { what: 'view_file', label: '/notes/meeting.md', kind: 'file', tokens: 7200, calls: 9 },
  ];

  for (const c of geminiItems) {
    for (let i = 0; i < c.calls && i < 20; i++) {
      const ts = now - Math.floor(Math.random() * 7 * 24 * 60 * 60 * 1000);
      if (ts < cutoff) continue;
      if (!includeSource('gemini')) continue;
      events.push({
        source: 'gemini',
        kind: c.kind,
        label: c.label,
        approxTokens: Math.round(c.tokens / c.calls),
        calls: 1,
        timestamp: ts,
        what: c.what,
        payload: { ok: true },
      });
    }
  }

  return events;
}
