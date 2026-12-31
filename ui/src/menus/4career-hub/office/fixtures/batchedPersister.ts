export interface BatchedPersister {
  schedule: () => void;
  flush: () => void;
  cancel: () => void;
}

export function createBatchedPersister(write: () => void): BatchedPersister {
  let isPending = false;

  const flush = () => {
    if (!isPending) return;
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
      queueMicrotask(flush);
    },
    flush,
    cancel: () => {
      isPending = false;
    },
  };
}
