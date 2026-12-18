import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';

export function resolveScopedDirs(source) {
  const home = homedir();
  const dirs = [];

  if (source === 'all' || source === 'claude') {
    const claudePaths = [
      join(home, '.claude', 'projects'),
      join(home, '.config', 'claude', 'projects'),
    ];
    for (const p of claudePaths) {
      if (existsDir(p)) dirs.push(p);
    }
  }

  if (source === 'all' || source === 'codex') {
    const codexHome = process.env.CODEX_HOME || join(home, '.codex');
    const codexPath = join(codexHome, 'sessions');
    if (existsDir(codexPath)) dirs.push(codexPath);
  }

  if (source === 'all' || source === 'gemini') {
    const geminiHome = join(home, '.gemini');
    if (existsDir(geminiHome)) dirs.push(geminiHome);
  }

  return dirs;
}

// With --source all, work out which agent a folder belongs to from its path. A custom --dir that
// matches none of them is tried as every agent.
export function sourcesForDir(dir, source) {
  if (source !== 'all') return [source];
  const d = dir.replace(/\\/g, '/');
  if (d.includes('/.claude/') || d.includes('/claude/projects')) return ['claude'];
  if (d.includes('/.codex') || (process.env.CODEX_HOME && dir.startsWith(process.env.CODEX_HOME))) return ['codex'];
  if (d.includes('/.gemini')) return ['gemini'];
  return ['claude', 'codex', 'gemini'];
}

export function existsDir(path) {
  try {
    return statSync(path).isDirectory();
  } catch {
    return false;
  }
}

export function findJsonlFiles(rootDir, source, baseRel) {
  const out = [];

  if (!existsDir(rootDir)) return out;

  if (source === 'claude') {
    gatherClaudeJsonl(rootDir, out);
    return out;
  }

  if (source === 'codex') {
    gatherCodexJsonl(rootDir, out);
    return out;
  }

  if (source === 'gemini') {
    gatherGeminiJsonl(rootDir, out);
    return out;
  }

  return out;
}

function gatherClaudeJsonl(dir, out) {
  const entries = listDir(dir);
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      gatherClaudeJsonl(full, out);
    } else if (entry.isFile() && entry.name.endsWith('.jsonl')) {
      out.push(full);
    }
  }
}

function gatherCodexJsonl(dir, out) {
  const entries = listDir(dir);
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      gatherCodexJsonl(full, out);
    } else if (entry.isFile() && entry.name.endsWith('.jsonl') && entry.name !== 'history.jsonl') {
      out.push(full);
    }
  }
}

function gatherGeminiJsonl(dir, out) {
  const entries = listDir(dir);
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      gatherGeminiJsonl(full, out);
    } else if (entry.isFile() && entry.name.endsWith('.jsonl')) {
      if (full.includes('chats') && /session-/.test(entry.name)) {
        out.push(full);
      }
    }
  }
}

function listDir(dir) {
  try {
    return readdirSync(dir, { withFileTypes: true });
  } catch {
    return [];
  }
}
