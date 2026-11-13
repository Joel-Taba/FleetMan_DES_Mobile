// Unit tests of the offline queue store and replay loop (src/features/offline/queue.ts + sync.ts), no runner needed:
//   node --test scripts/offline-sync.test.mjs
// The TypeScript modules are transpiled in memory; React Native, storage, session and API client are stubbed.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { beforeEach, test } from "node:test";

const require = createRequire(import.meta.url);
const ts = require("typescript");
const url = (js) => `data:text/javascript;base64,${Buffer.from(js).toString("base64")}`;
const compile = (file, map, salt = "") => {
  let js = ts.transpileModule(readFileSync(new URL(`../src/features/offline/${file}`, import.meta.url), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  for (const [spec, target] of Object.entries(map)) js = js.split(`"${spec}"`).join(`"${target}"`);
  return url(`${js}\n// ${salt}`);
};

const stubs = {
  "@react-native-async-storage/async-storage": url(`export default {
    getItem: async (k) => (globalThis.__store.has(k) ? globalThis.__store.get(k) : null),
    setItem: async (k, v) => { globalThis.__store.set(k, v); } };`),
  "react-native": url(`export const AppState = { addEventListener: () => ({ remove() {} }) };`),
  "@/api/client": url(`export class ApiError extends Error { constructor(m, s, c) { super(m); this.status = s; this.code = c; } }
    export const sendQueuedRequest = (...a) => globalThis.__send(...a);`),
  "@/api/network": url(`export const isOnline = () => globalThis.__online; export const subscribeNetwork = () => () => {};`),
  "@/auth/session": url(`export const getSessionUser = () => globalThis.__user;
    export const getAccessToken = () => (globalThis.__user ? "token" : null);
    export const onSessionUserChange = () => () => {};`),
  "@/i18n/core": url(`export const tr = (s) => s;`),
};

/** Fresh queue + sync modules (a new "app start"); the storage map is kept unless reset. */
async function load(salt) {
  const rules = compile("rules.ts", {}, "rules");
  const queue = compile("queue.ts", { ...stubs, "./rules": rules }, salt);
  const sync = compile("sync.ts", { ...stubs, "./rules": rules, "./queue": queue }, salt);
  return { rules: await import(rules), queue: await import(queue), sync: await import(sync), client: await import(stubs["@/api/client"]) };
}

let run = 0;
let calls;
let answers;
beforeEach(() => {
  globalThis.__store = new Map();
  globalThis.__online = true;
  globalThis.__user = { id: "u1" };
  calls = [];
  answers = new Map();
  globalThis.__send = async (method, path, body, key) => {
    calls.push({ method, path, body, key });
    const a = answers.get(body?.n);
    if (typeof a === "function") return a();
    if (a) throw a;
    return { ok: true };
  };
});

const add = (m, n, extra = {}) => m.queue.enqueueAction({ userId: "u1", kind: "message", method: "POST", path: "/api/v1/messages/mine", body: { n }, ...extra });

test("replays oldest first, once each, with its own id as Idempotency-Key, and tells the screens", async () => {
  const m = await load(++run);
  globalThis.__online = false;
  const items = [await add(m, 1), await add(m, 2), await add(m, 3)];
  const synced = [];
  m.sync.onQueueSynced((list) => synced.push(...list.map((i) => i.body.n)));
  await m.sync.flushQueue(true);
  assert.deepEqual(calls.map((c) => c.body.n), [1, 2, 3]);
  assert.deepEqual(calls.map((c) => c.key), items.map((i) => i.id));
  assert.deepEqual(synced, [1, 2, 3]);
  assert.equal(m.queue.getQueueSnapshot().items.length, 0);
  await m.sync.flushQueue(true);
  assert.equal(calls.length, 3, "nothing sent twice");
});

test("queue survives a restart: same items, same keys, same order", async () => {
  const m = await load(++run);
  const a = await add(m, 1);
  const b = await add(m, 2);
  const again = await load(++run); // new module instances, same storage
  await again.queue.hydrateQueue();
  assert.deepEqual(again.queue.getQueueSnapshot().items.map((i) => i.id), [a.id, b.id]);
  const c = await add(again, 3);
  assert.ok(c.seq > b.seq, "sequence continues after the stored items");
  await again.sync.flushQueue(true);
  assert.deepEqual(calls.map((x) => x.key), [a.id, b.id, c.id]);
});

test("same client id enqueued twice gives one item", async () => {
  const m = await load(++run);
  await add(m, 1, { id: "11111111-1111-4111-8111-111111111111" });
  await add(m, 1, { id: "11111111-1111-4111-8111-111111111111" });
  assert.equal(m.queue.getQueueSnapshot().items.length, 1);
});

test("business refusal: set aside with the server message, the rest still goes, never retried alone", async () => {
  const m = await load(++run);
  await add(m, 1);
  await add(m, 2);
  await add(m, 3);
  answers.set(2, new m.client.ApiError("Arrêt déjà servi.", 409, "TRP_040"));
  await m.sync.flushQueue(true);
  assert.deepEqual(calls.map((c) => c.body.n), [1, 2, 3]);
  const [failed] = m.queue.getQueueSnapshot().items;
  assert.equal(failed.state, "failed");
  assert.equal(failed.lastError, "Arrêt déjà servi.");
  assert.equal(failed.lastStatus, 409);
  await m.sync.flushQueue(true);
  assert.equal(calls.length, 3, "a refused action is not replayed automatically");
  // Driver taps "retry": same key again.
  answers.delete(2);
  await m.sync.retryItem(failed.id);
  assert.equal(calls.at(-1).key, failed.id);
  assert.equal(m.queue.getQueueSnapshot().items.length, 0);
});

test("network failure: run stops (order kept), backoff respected unless forced", async () => {
  const m = await load(++run);
  await add(m, 1);
  await add(m, 2);
  answers.set(1, new m.client.ApiError("Connexion au serveur impossible.", 0));
  await m.sync.flushQueue(true);
  assert.deepEqual(calls.map((c) => c.body.n), [1], "2 is not sent before 1");
  const head = m.queue.getQueueSnapshot().items[0];
  assert.equal(head.state, "pending");
  assert.ok(head.nextAttemptAt > Date.now());
  await m.sync.flushQueue();
  assert.equal(calls.length, 1, "periodic retry waits for the backoff");
  answers.delete(1);
  await m.sync.flushQueue(true);
  assert.deepEqual(calls.map((c) => c.body.n), [1, 1, 2]);
  assert.equal(calls[0].key, calls[1].key, "same Idempotency-Key on the retry");
});

test("temporary server errors: retried, then failed after the maximum", async () => {
  const m = await load(++run);
  await add(m, 1);
  answers.set(1, new m.client.ApiError("Erreur 503", 503));
  for (let i = 0; i < m.rules.MAX_SERVER_ATTEMPTS + 2; i++) await m.sync.flushQueue(true);
  assert.equal(calls.length, m.rules.MAX_SERVER_ATTEMPTS);
  assert.equal(m.queue.getQueueSnapshot().items[0].state, "failed");
});

for (const [label, err] of [
  ["401 after a refused renewal", [401, undefined]],
  ["blocked account AUTH_002", [403, "AUTH_002"]],
  ["closed account AUTH_003", [403, "AUTH_003"]],
]) {
  test(`session ending (${label}): queue stops, items kept pending, attempts unchanged`, async () => {
    const m = await load(++run);
    await add(m, 1);
    await add(m, 2);
    answers.set(1, () => {
      globalThis.__user = null; // the API client clears the session on these answers
      throw new m.client.ApiError("Compte suspendu.", err[0], err[1]);
    });
    await m.sync.flushQueue(true);
    assert.deepEqual(calls.map((c) => c.body.n), [1]);
    const items = m.queue.getQueueSnapshot().items;
    assert.deepEqual(items.map((i) => [i.body.n, i.state, i.attempts]), [[1, "pending", 0], [2, "pending", 0]]);
    // Logged in again: everything goes.
    answers.delete(1);
    globalThis.__user = { id: "u1" };
    await m.sync.flushQueue(true);
    assert.deepEqual(calls.map((c) => c.body.n), [1, 1, 2]);
  });
}

test("only the logged-in driver's actions are sent; none without a session", async () => {
  const m = await load(++run);
  await add(m, 1, { userId: "u2" });
  globalThis.__user = null;
  await m.sync.flushQueue(true);
  assert.equal(calls.length, 0);
  globalThis.__user = { id: "u1" };
  await m.sync.flushQueue(true);
  assert.equal(calls.length, 0, "another driver's action stays on the phone");
  assert.equal(m.queue.getQueueSnapshot().items.length, 1);
});

test("concurrent flushes share one run (no double send)", async () => {
  const m = await load(++run);
  await add(m, 1);
  await add(m, 2);
  await Promise.all([m.sync.flushQueue(true), m.sync.flushQueue(true), m.sync.flushQueue()]);
  assert.deepEqual(calls.map((c) => c.body.n), [1, 2]);
});

test("discard is refused for the action in flight", async () => {
  const m = await load(++run);
  const a = await add(m, 1);
  let release;
  answers.set(1, () => new Promise((r) => (release = r)));
  const flushing = m.sync.flushQueue(true);
  await new Promise((r) => setTimeout(r, 10));
  m.sync.discardItem(a.id);
  assert.equal(m.queue.getQueueSnapshot().items.length, 1);
  release({ ok: true });
  await flushing;
  assert.equal(m.queue.getQueueSnapshot().items.length, 0);
});
