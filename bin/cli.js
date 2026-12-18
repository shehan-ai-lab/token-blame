#!/usr/bin/env node
import { Command } from 'commander';
import { generateDemoEvents } from '../src/demo.js';
import { blame } from '../src/blame.js';
import { topOffenders } from '../src/report.js';
import { resolveScopedDirs } from '../src/paths.js';
import { scanLogs } from '../src/scanner.js';

const program = new Command();

program
  .name('token-blame')
  .description('Scan local coding-agent session logs and print a Top-N Offenders Report')
  .option('--days <number>', 'Only include events newer than this many days (default: 7)', parseInt, 7)
  .option('--source <all|claude|codex|gemini>', 'Which agent source to scan (default: all)', 'all')
  .option('--dir <path>', 'Custom log root to scan instead of default locations', null)
  .option('--top <number>', 'Number of top offenders to print (default: 5)', parseInt, 5)
  .option('--json', 'Print machine-readable JSON instead of a table')
  .option('--demo', 'Generate realistic synthetic in-memory events and report on them', false)
  .parse(process.argv);

const options = program.opts();

function daysAgo(days) {
  const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
  return cutoff;
}

async function main() {
  if (options.demo) {
    const events = generateDemoEvents(daysAgo(options.days), options.source);
    const grouped = blame(events);
    if (options.json) {
      console.log(JSON.stringify(topOffenders(grouped, options.top, { json: true }), null, 2));
    } else {
      topOffenders(grouped, options.top, { json: false, includeSummary: true });
    }
    return;
  }

  const allowedSources = ['all', 'claude', 'codex', 'gemini'];
  if (!allowedSources.includes(options.source)) {
    console.error(`Invalid --source "${options.source}". Allowed: ${allowedSources.join(', ')}`);
    process.exit(1);
  }

  const cutoff = daysAgo(options.days);
  let dirs;

  if (options.dir) {
    dirs = [options.dir];
  } else {
    dirs = resolveScopedDirs(options.source);
  }

  if (dirs.length === 0) {
    console.log('No log directories found for the requested source. Try --demo to see a sample report, or --dir <path> to point at a log folder.');
    process.exit(0);
  }

  const events = await scanLogs(dirs, options.source, cutoff);

  if (events.length === 0) {
    console.log('No events found. Try --demo for a sample report, or widen --days.');
    process.exit(0);
  }

  const grouped = blame(events);
  if (options.json) {
    console.log(JSON.stringify({ ...topOffenders(grouped, options.top, { json: true }), scannedDirs: dirs }, null, 2));
  } else {
    topOffenders(grouped, options.top, { json: false, includeSummary: true });
  }
}

main().catch((err) => {
  console.error('token-blame failed:', err.message);
  process.exit(1);
});
