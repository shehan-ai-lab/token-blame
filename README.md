# token-blame 🔥

> Part of the **vibecoded AI slop sandbox**. AI-generated, lightly tested, use at your own risk.

A tiny CLI that scans your **local** coding-agent session logs (Claude Code, Codex, Gemini) and prints a **Top-N Offenders Report**: the MCP servers, shell commands and files that burn the most context-window tokens, each with a one-line fix.

Everything runs on your machine. Nothing is uploaded.

## Use it

```bash
npm install
node bin/cli.js --demo            # sample report from synthetic data
node bin/cli.js --days 1          # last day of real logs, all agents
node bin/cli.js --source claude   # claude | codex | gemini | all
node bin/cli.js --top 10 --json   # machine-readable output
```

| Option | Meaning | Default |
|---|---|---|
| `--days <n>` | only events newer than n days | 7 |
| `--source <s>` | `all`, `claude`, `codex` or `gemini` | all |
| `--dir <path>` | scan a custom log folder instead | none |
| `--top <n>` | how many offenders to print | 5 |
| `--json` | print JSON instead of a table | off |
| `--demo` | synthetic events, no real logs read | off |

Default log locations: `~/.claude/projects`, `~/.config/claude/projects`, `$CODEX_HOME/sessions` (or `~/.codex/sessions`) and `~/.gemini`.

## As an agent skill
`SKILL.md` tells an agent when to run it (when you complain about token usage or context bloat) and how to read the result.

## Status: what works and what doesn't
- ✅ `--demo`, the report table, `--json` and the one-line fixes work.
- ❌ **Scanning real logs does not work yet.** The Claude parser (`src/scanner.js`) expects an old, flat log shape. Current Claude Code logs put tool calls in `message.content[]` as `tool_use` items and their output in separate `tool_result` items, so every real log currently yields "No events found". The Codex and Gemini parsers are untested.
- Next step: rewrite the Claude parser to pair each `tool_use` with its `tool_result` and estimate tokens from the result size.

## Honest notes
- Token counts are **approximate**, estimated from the logs.
- Log formats change often, so a parser may break. Issues and fixes welcome.
- AI-generated code: read it before you trust it.

## License
MIT
