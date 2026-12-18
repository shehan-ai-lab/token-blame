export function fixFor(item) {
  const { kind, label } = item;
  if (kind === 'mcp') {
    return `Disable unused MCP servers or limit returned fields; cap ${label} payload.`;
  }
  if (kind === 'command') {
    return `Pipe noisy command through tail/quiet flag or run in context-mode; trim ${label}.`;
  }
  if (kind === 'file') {
    return `Add to .claudeignore or read line ranges instead of the whole file; avoid ${label}.`;
  }
  return `Review ${label} output size; trim or split large tool results.`;
}
