export interface BatchedPersister {
  schedule: () => void;
  flush: () => void;
  cancel: () => void;
  beginBatch: () => () => void;
}

export function createBatchedPersister(write: () => void): BatchedPersister {
  let isPending = false;
  let batchDepth = 0;

  const flush = () => {
    if (!isPending || batchDepth > 0) return;
    isPending = false;
    try {
      write();
    } catch (error) {
      console.error("[ERROR] Could not save match results.", error);
    }
  };

  return {
    schedule: () => {
      if (isPending) return;
      isPending = true;
      if (batchDepth === 0) queueMicrotask(flush);
    },
    flush,
    cancel: () => {
      isPending = false;
    },
    beginBatch: () => {
      batchDepth += 1;
      let ended = false;
      return () => {
        if (ended) return;
        ended = true;
        batchDepth -= 1;
        if (batchDepth === 0) flush();
      };
    },
  };
}
