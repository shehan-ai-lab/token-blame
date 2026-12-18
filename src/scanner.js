import { createReadStream } from 'node:fs';
import { createInterface } from 'node:readline';
import { findJsonlFiles, sourcesForDir } from './paths.js';

export async function scanLogs(dirs, source, cutoff) {
  const events = [];

  for (const dir of dirs) {
    for (const src of sourcesForDir(dir, source)) {
      const files = findJsonlFiles(dir, src, dir);
      for (const file of files) {
        try {
          const fileEvents = await scanJsonl(file, src, cutoff);
          for (const ev of fileEvents) {
            events.push(ev);
          }
        } catch (err) {
          console.warn(`Skipped unreadable file: ${file}: ${err.message}`);
        }
      }
    }
  }

  return events;
}

export async function scanJsonl(filePath, source, cutoff) {
  const out = [];
  const rl = createInterface({
    input: createReadStream(filePath),
    crlfDelay: Infinity,
  });

  for await (const line of rl) {
    if (!line.trim()) continue;
    try {
      const parsed = JSON.parse(line);
      if (!parsed || typeof parsed !== 'object') continue;
      const event = normalizeEvent(parsed, source, filePath);
      if (!event) continue;
      if (event.timestamp && event.timestamp < cutoff) continue;
      out.push(event);
    } catch {
      // skip malformed lines
    }
  }

  return out;
}

function normalizeEvent(parsed, source, filePath) {
  if (source === 'claude') {
    return normalizeClaudeEvent(parsed, filePath);
  }
  if (source === 'codex') {
    return normalizeCodexEvent(parsed, filePath);
  }
  if (source === 'gemini') {
    return normalizeGeminiEvent(parsed, filePath);
  }
  return normalizeClaudeEvent(parsed, filePath);
}

function normalizeClaudeEvent(parsed, filePath) {
  const content = parsed.content;
  if (!content) return null;

  const type = content.type;
  if (type === 'console.log') return null;

  const approxTokens = guessTokens(parsed, content);
  const timestamp = parsed.timestamp || parsed.date || null;
  const what = content.name || content.tool || '';
  const payload = pickPayload(content);

  let kind = 'tool';
  let label = truncateLabel(String(what), 50);

  if (what.startsWith('mcp__') || what.includes('mcp')) {
    kind = 'mcp';
    label = truncateLabel(String(what), 50);
  } else if (['Bash', 'bash', 'shell', 'exec', 'Run', 'run'].includes(what) || (content.input && what === 'Bash')) {
    kind = 'command';
    label = truncateLabel(normalizeCommand(content.input || '', content.partial_json_credit || ''), 50);
  } else if (['Read', 'view_file', 'cat', 'read'].includes(what) || (content.input && /read|view|open/i.test(String(content.input)))) {
    kind = 'file';
    label = truncateLabel(extractFilePath(content.input || '', content.partial_json_credit || ''), 50);
  } else if (hasLargeTextOutput(content)) {
    kind = 'tool';
    label = truncateLabel(String(what), 50);
  } else {
    kind = 'tool';
    label = truncateLabel(String(what), 50);
  }

  const calls = 1;
  const mcpCalls = extractMcpCalls(content);

  return {
    source,
    kind,
    label,
    approxTokens,
    calls,
    payload,
    timestamp,
    what,
    mcpCalls,
  };
}

function normalizeCodexEvent(parsed, filePath) {
  const kind = 'tool';
  const label = truncateLabel(String(parsed.tool || parsed.name || 'unknown'), 50);
  const approxTokens = guessTokens(parsed, parsed);
  const timestamp = parsed.timestamp || parsed.date || null;
  const calls = 1;
  const what = parsed.tool || parsed.name || '';
  const payload = pickPayload(parsed);
  const mcpCalls = extractMcpCalls(parsed);

  return {
    source: 'codex',
    kind,
    label,
    approxTokens,
    calls,
    payload,
    timestamp,
    what,
    mcpCalls,
  };
}

function normalizeGeminiEvent(parsed, filePath) {
  const kind = 'tool';
  const label = truncateLabel(String(parsed.tool || parsed.name || parsed.role || 'unknown'), 50);
  const approxTokens = guessTokens(parsed, parsed);
  const timestamp = parsed.timestamp || parsed.date || null;
  const calls = 1;
  const what = parsed.tool || parsed.name || '';
  const payload = pickPayload(parsed);
  const mcpCalls = extractMcpCalls(parsed);

  return {
    source: 'gemini',
    kind,
    label,
    approxTokens,
    calls,
    payload,
    timestamp,
    what,
    mcpCalls,
  };
}

function guessTokens(parsed, content) {
  if (typeof parsed.approxTokens === 'number') return parsed.approxTokens;
  if (typeof parsed.token_count === 'number') return parsed.token_count;
  if (typeof parsed.approx_tokens === 'number') return parsed.approx_tokens;
  if (typeof content.approxTokens === 'number') return content.approxTokens;
  if (typeof content.token_count === 'number') return content.token_count;

  const payload = pickPayload(content);
  const text = payloadToString(payload);
  return Math.ceil(text.length / 4);
}

function pickPayload(content) {
  if (!content) return {};
  if (content.google_search_tool_result || content.tool_result) {
    return content.tool_result || content.google_search_tool_result;
  }
  if (content.result) return content.result;
  if (content.output) return content.output;
  if (content.text) return content.text;
  if (typeof content === 'object') return content;
  return {};
}

function payloadToString(payload) {
  if (typeof payload === 'string') return payload;
  if (payload && typeof payload === 'object') {
    return JSON.stringify(payload);
  }
  return '';
}

function hasLargeTextOutput(content) {
  const text = payloadToString(pickPayload(content));
  return text.length > 200;
}

function normalizeCommand(raw, fallback) {
  const cleaned = String(raw || fallback).trim();
  const firstLine = cleaned.split('\n')[0] || cleaned;
  const base = extractBaseCommand(firstLine);
  return truncateLabel(base, 50);
}

function extractBaseCommand(cmd) {
  const trimmed = cmd.trim();
  if (!trimmed) return 'shell';
  const parts = trimmed.split(/\s+/);
  const full = parts.join(' ');
  const executable = parts[0];
  const known = ['npm', 'yarn', 'pnpm', 'npx', 'pytest', 'python', 'node', 'jest', 'mocha', 'cargo', 'go', 'make', 'gradle', 'mvn', 'rubocop', 'git', 'docker', 'kubectl', 'rsync', 'curl', 'wget', 'tsc', 'eslint', 'prettier'];
  if (known.includes(executable)) {
    const rest = parts.slice(1);
    if (rest.length === 0) return executable;
    const second = rest[0];
    if (known.includes(second) || second.startsWith('-')) {
      return executable;
    }
    return `${executable} ${second}`;
  }
  if (executable.startsWith('.')) {
    return executable;
  }
  return executable;
}

function extractFilePath(input, fallback) {
  const cleaned = String(input || fallback).trim();
  const match = cleaned.match(/(https?:\/\/[^\s]+|\/[^\s]+|([A-Za-z]:[\\\/]?[^\s]+))/);
  if (match) return match[0].replace(/\\/g, '/');
  const firstLine = cleaned.split('\n')[0] || cleaned;
  const candidate = firstLine.replace(/^(cat|type|read|view|open)\s+/i, '').trim();
  return candidate || 'unknown-file';
}

function truncateLabel(str, max) {
  const s = String(str ?? '');
  if (s.length <= max) return s;
  return s.slice(0, max - 1) + '…';
}

function extractMcpCalls(content) {
  if (!content) return 0;
  if (typeof content === 'object' && Array.isArray(content.tool_uses)) {
    return content.tool_uses.length;
  }
  return 0;
}
