import assert from "node:assert/strict";
import test from "node:test";
import {
  getOfficeRequest,
  getOfficeRequestObjectId,
  invalidateOfficeRequests,
} from "../../src/menus/4career-hub/office/officeRequestCache.ts";

test("deduplicates requests per save revision and keeps revisions isolated", async () => {
  const saveId = `office-cache-${Date.now()}`;
  let loadCount = 0;
  const load = async () => {
    loadCount += 1;
    return { loadCount };
  };

  const first = getOfficeRequest(saveId, 1, "standings:2026", load);
  const duplicate = getOfficeRequest(saveId, 1, "standings:2026", load);
  assert.strictEqual(first, duplicate);
  assert.deepEqual(await first, { loadCount: 1 });
  assert.deepEqual(
    await getOfficeRequest(saveId, 2, "standings:2026", load),
    { loadCount: 2 }
  );
  assert.equal(loadCount, 2);
  invalidateOfficeRequests(saveId);
});

test("failed requests can retry and invalidation forces a fresh load", async () => {
  const saveId = `office-cache-retry-${Date.now()}`;
  let loadCount = 0;
  await assert.rejects(
    getOfficeRequest(saveId, 1, "calendar:2026", async () => {
      loadCount += 1;
      throw new Error("temporary failure");
    }),
    /temporary failure/
  );
  assert.equal(
    await getOfficeRequest(saveId, 1, "calendar:2026", async () => {
      loadCount += 1;
      return "recovered";
    }),
    "recovered"
  );

  invalidateOfficeRequests(saveId);
  assert.equal(
    await getOfficeRequest(saveId, 1, "calendar:2026", async () => {
      loadCount += 1;
      return "after invalidation";
    }),
    "after invalidation"
  );
  assert.equal(loadCount, 3);
  invalidateOfficeRequests(saveId);
});

test("assigns stable object ids without retaining object references", () => {
  const value = {};
  assert.equal(getOfficeRequestObjectId(value), getOfficeRequestObjectId(value));
  assert.notEqual(getOfficeRequestObjectId(value), getOfficeRequestObjectId({}));
});
