import { fixFor } from './fixes.js';

export function topOffenders(grouped, top, opts = {}) {
  const includeSummary = opts.includeSummary !== false;
  const isJson = opts.json === true;

  const totalTokens = grouped.reduce((acc, item) => acc + item.approxTokens, 0);
  const totalEvents = grouped.reduce((acc, item) => acc + item.calls, 0);

  const topItems = grouped.slice(0, top);

  if (isJson) {
    const offenders = topItems.map((item) => ({
      kind: item.kind,
      label: item.label,
      approxTokens: item.approxTokens,
      calls: item.calls,
      sources: item.sources,
      sharePercent: totalTokens > 0 ? Math.round((item.approxTokens / totalTokens) * 10000) / 100 : 0,
      fix: fixFor(item),
    }));
    return {
      offenders,
      totalTokens,
      totalEvents,
      scannedDirs: [],
    };
  }

  if (includeSummary) {
    console.log('');
    console.log('  Token-Blame Offenders Report');
    console.log('  ─────────────────────────────────────────');
    console.log(`  Total events: ${totalEvents}   Total est. tokens: ${totalTokens.toLocaleString()}`);
    console.log('  ─────────────────────────────────────────');
    console.log('');
  }


  const header = padright('Rank', 5) + padright('Agent', 7) + padright('Type', 8) + padright('Offender', 30) + padright('Calls', 6) + padright('Tokens', 10) + padright('Share', 7) + '  Fix';
  console.log(header);
  console.log(repeat('-', header.length));

  topItems.forEach((item, idx) => {
    const rank = String(idx + 1).padStart(2, ' ');
    const agent = agentFor(item.sources);
    const type = kindLabel(item.kind);
    const offender = truncate(item.label, 30);
    const calls = String(item.calls).padStart(4, ' ');
    const tokens = String(item.approxTokens.toLocaleString()).padStart(9, ' ');
    const share = totalTokens > 0 ? `${((item.approxTokens / totalTokens) * 100).toFixed(1)}%` : '0.0%';
    const fix = fixFor(item);
    const row = [rank, agent, type, offender, calls, tokens, share].map((v, i) => {
      const widths = [5, 7, 8, 30, 6, 10, 7];
      return padright(v, widths[i]);
    }).join(' ') + '  ' + fix;
    console.log(row);
  });

  if (includeSummary && topItems.length > 0) {
    console.log('');
    console.log(`  Top ${top} offenders shown. Total est. tokens: ${totalTokens.toLocaleString()}.`);
    console.log('');
  }
}

function padright(str, width) {
  const s = String(str ?? '');
  if (s.length >= width) return s.slice(0, width);
  return s + ' '.repeat(width - s.length);
}

function repeat(ch, n) {
  return ch.repeat(n);
}

function agentFor(sources) {
  if (sources.includes('claude')) return 'Claude';
  if (sources.includes('codex')) return 'Codex';
  if (sources.includes('gemini')) return 'Gemini';
  return 'CLI';
}

function kindLabel(kind) {
  return (kind || 'tool').toUpperCase();
}

function truncate(str, max) {
  const s = String(str ?? '');
  if (s.length <= max) return s;
  return s.slice(0, max - 1) + '…';
}
