import assert from "node:assert/strict";
import test from "node:test";
import { createBatchedPersister } from "../../src/menus/4career-hub/office/fixtures/batchedPersister.ts";

test("holds match-result persistence until the simulation batch is released", async () => {
  let writeCount = 0;
  const persister = createBatchedPersister(() => {
    writeCount += 1;
  });
  const release = persister.beginBatch();

  persister.schedule();
  persister.schedule();
  await Promise.resolve();
  assert.equal(writeCount, 0);

  release();
  assert.equal(writeCount, 1);
});

test("nested persistence batches only flush after the outer batch ends", () => {
  let writeCount = 0;
  const persister = createBatchedPersister(() => {
    writeCount += 1;
  });
  const releaseOuter = persister.beginBatch();
  const releaseInner = persister.beginBatch();

  persister.schedule();
  releaseInner();
  assert.equal(writeCount, 0);

  releaseOuter();
  assert.equal(writeCount, 1);
});
