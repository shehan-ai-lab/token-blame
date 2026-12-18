export function groupBy(array, keyFn) {
  const map = new Map();
  for (const item of array) {
    const key = keyFn(item);
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(item);
  }
  return map;
}

export function sumTokens(events) {
  let total = 0;
  for (const ev of events) {
    total += ev.approxTokens || 0;
  }
  return total;
}

export function countCalls(events) {
  let count = 0;
  for (const ev of events) {
    count += ev.calls || 1;
  }
  return count;
}
