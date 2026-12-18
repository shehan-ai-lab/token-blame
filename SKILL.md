# token-blame skill

When the user complains about high token usage or context bloat, run:

```bash
npx token-blame --days 1
```

If no local logs exist yet, run with demo data first:

```bash
npx token-blame --demo
```

Scan only one agent source when useful:

```bash
npx token-blame --source claude --days 1
npx token-blame --source codex --days 1
npx token-blame --source gemini --days 1
```

Use `--json` when another tool should read the report:

```bash
npx token-blame --days 1 --json
```

Read the top offenders and their one-line fixes, then act on the highest-burn category first.
