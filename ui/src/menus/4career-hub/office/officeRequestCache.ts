interface RequestMetric {
  calls: number;
  cacheHits: number;
  misses: number;
  failures: number;
  totalMs: number;
  maxMs: number;
}

const MAX_CACHE_ENTRIES = 16;
const requests = new Map<string, Promise<unknown>>();
const metrics = new Map<string, RequestMetric>();
const requestObjectIds = new WeakMap<object, number>();
let nextRequestObjectId = 1;

function metricFor(key: string): RequestMetric {
  const label = key.split(":", 1)[0];
  let metric = metrics.get(label);
  if (!metric) {
    metric = {
      calls: 0,
      cacheHits: 0,
      misses: 0,
      failures: 0,
      totalMs: 0,
      maxMs: 0,
    };
    metrics.set(label, metric);
  }
  return metric;
}

export function getOfficeRequestObjectId(value: object): number {
  const cachedId = requestObjectIds.get(value);
  if (cachedId !== undefined) return cachedId;
  const id = nextRequestObjectId++;
  requestObjectIds.set(value, id);
  return id;
}

export function getOfficeRequest<T>(
  saveId: string,
  saveRevision: number,
  requestKey: string,
  load: () => Promise<T>
): Promise<T> {
  const key = `${saveId}|${saveRevision}|${requestKey}`;
  const metric = metricFor(requestKey);
  metric.calls += 1;
  const cached = requests.get(key);
  if (cached) {
    metric.cacheHits += 1;
    requests.delete(key);
    requests.set(key, cached);
    return cached as Promise<T>;
  }

  metric.misses += 1;
  const startedAt = performance.now();
  const request = Promise.resolve()
    .then(load)
    .then(
      (value) => {
        const elapsedMs = performance.now() - startedAt;
        metric.totalMs += elapsedMs;
        metric.maxMs = Math.max(metric.maxMs, elapsedMs);
        return value;
      },
      (error: unknown) => {
        metric.failures += 1;
        if (requests.get(key) === request) requests.delete(key);
        throw error;
      }
    );
  requests.set(key, request);
  while (requests.size > MAX_CACHE_ENTRIES) {
    const oldestKey = requests.keys().next().value;
    if (oldestKey === undefined) break;
    requests.delete(oldestKey);
  }
  return request;
}

export function invalidateOfficeRequests(saveId: string): void {
  const prefix = `${saveId}|`;
  for (const key of requests.keys()) {
    if (key.startsWith(prefix)) requests.delete(key);
  }
}

export function getOfficeRequestMetrics(): Record<string, RequestMetric> {
  return Object.fromEntries(
    [...metrics].map(([key, metric]) => [key, { ...metric }])
  );
}

export function resetOfficeRequestMetrics(): void {
  metrics.clear();
}

if (typeof window !== "undefined") {
  Object.assign(globalThis, {
    matchdayOfficePerf: {
      requests: getOfficeRequestMetrics,
      reset: resetOfficeRequestMetrics,
    },
  });
}
