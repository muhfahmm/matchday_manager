// perfMetrics.ts
const PERF_FLAG_KEY = "matchday_perf";

interface PerfStat {
  calls: number;
  totalMs: number;
  maxMs: number;
}

const stats = new Map<string, PerfStat>();

function readPerfFlag(): boolean {
  try {
    return globalThis.localStorage?.getItem(PERF_FLAG_KEY) === "1";
  } catch {
    return false;
  }
}

const isPerfEnabled = readPerfFlag();

export function measureSync<T>(label: string, task: () => T): T {
  if (!isPerfEnabled) return task();
  const startedAt = performance.now();
  try {
    return task();
  } finally {
    const elapsedMs = performance.now() - startedAt;
    const stat = stats.get(label) ?? { calls: 0, totalMs: 0, maxMs: 0 };
    stat.calls += 1;
    stat.totalMs += elapsedMs;
    stat.maxMs = Math.max(stat.maxMs, elapsedMs);
    stats.set(label, stat);
  }
}

export function getPerfReport() {
  return Array.from(stats, ([label, stat]) => ({ label, ...stat })).sort(
    (first, second) => second.totalMs - first.totalMs
  );
}

export function resetPerfReport(): void {
  stats.clear();
}

if (isPerfEnabled) {
  Object.assign(globalThis, {
    matchdayPerf: { report: getPerfReport, reset: resetPerfReport },
  });
}
