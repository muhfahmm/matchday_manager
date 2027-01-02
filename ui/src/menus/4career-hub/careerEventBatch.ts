const pendingEvents = new Map<string, Event>();
let batchDepth = 0;

export function dispatchCareerEvent(event: Event): void {
  if (batchDepth > 0) {
    pendingEvents.set(event.type, event);
    return;
  }
  window.dispatchEvent(event);
}

export function beginCareerEventBatch(): () => void {
  batchDepth += 1;
  let ended = false;
  return () => {
    if (ended) return;
    ended = true;
    batchDepth -= 1;
    if (batchDepth > 0) return;

    const events = [...pendingEvents.values()];
    pendingEvents.clear();
    for (const event of events) window.dispatchEvent(event);
  };
}
