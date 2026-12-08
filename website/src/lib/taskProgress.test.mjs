import assert from "node:assert/strict";
import { createServer } from "vite";

const memory = new Map();
globalThis.localStorage = {
  getItem: (key) => memory.get(key) ?? null,
  setItem: (key, value) => memory.set(key, value),
  removeItem: (key) => memory.delete(key),
};

globalThis.window = { localStorage: globalThis.localStorage };

const server = await createServer({ optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true, hmr: false } });
const fetchBefore = globalThis.fetch;

try {
  const { useTaskStore, latestStatus } = await server.ssrLoadModule("/src/store/tasks.ts");
  const wrong = { date: "2026-12-07", status: "已完成", note: "写错的记录" };
  const right = { date: "2026-12-07", status: "进行中", note: "同一天的另一条记录" };
  const task = { id: "fixture", title: "测试任务", assignees: [], createdAt: "2026-12-06", updates: [right, wrong] };

  useTaskStore.setState({ tasks: [task], dirtyTaskIds: [], pendingSummary: [] });
  assert.equal(useTaskStore.getState().removeUpdate(task.id, wrong), true);
  assert.deepEqual(useTaskStore.getState().tasks[0].updates, [right]);
  assert.deepEqual(JSON.parse(memory.get("rising-sun-tasks-v7")).state.tasks[0].updates, [right]);
  assert.equal(latestStatus(useTaskStore.getState().tasks[0]), right.status);
  assert.deepEqual(useTaskStore.getState().dirtyTaskIds, [task.id]);
  assert.equal(useTaskStore.getState().removeUpdate(task.id, wrong), false);
  assert.equal(useTaskStore.getState().pendingSummary.length, 1);
  assert.equal(useTaskStore.getState().removeUpdate(task.id, right), true);
  assert.equal(useTaskStore.getState().tasks.length, 1);
  assert.equal(latestStatus(useTaskStore.getState().tasks[0]), "未开始");

  useTaskStore.setState({ tasks: [task], ghToken: "fixture-only", remoteSha: "original", dirtyTaskIds: [task.id], pendingSummary: ["原来的修改"] });
  let returnResponse;
  let sentTask;
  globalThis.fetch = async (_url, options) => {
    assert.equal(options.method, "PUT");
    sentTask = JSON.parse(Buffer.from(JSON.parse(options.body).content, "base64").toString()).tasks[0];
    return new Promise((resolve) => { returnResponse = resolve; });
  };

  const firstPush = useTaskStore.getState().pushAll();
  assert.deepEqual(sentTask.updates, [right, wrong]);
  assert.equal(useTaskStore.getState().removeUpdate(task.id, wrong), true);
  returnResponse(Response.json({ content: { sha: "sent" } }));
  await firstPush;

  assert.deepEqual(useTaskStore.getState().dirtyTaskIds, [task.id]);
  const secondPush = useTaskStore.getState().pushAll();
  assert.deepEqual(sentTask.updates, [right]);
  returnResponse(Response.json({ content: { sha: "sent-deletion" } }));
  await secondPush;
  assert.deepEqual(useTaskStore.getState().dirtyTaskIds, []);
  const collaborator = { date: "2026-12-08", status: "进行中", note: "别处新增的记录" };
  const freshTask = { ...task, updates: [right, wrong, collaborator] };
  const payloads = [];
  useTaskStore.setState({ tasks: [task], dirtyTaskIds: [], pendingSummary: [], remoteSha: "stale" });
  assert.equal(useTaskStore.getState().removeUpdate(task.id, wrong), true);
  globalThis.fetch = async (_url, options) => {
    if (options.method === "PUT") {
      const data = JSON.parse(Buffer.from(JSON.parse(options.body).content, "base64").toString());
      payloads.push(data.tasks[0].updates);
      return payloads.length === 1
        ? Response.json({ message: "repository changed" }, { status: 409 })
        : Response.json({ content: { sha: "merged" } });
    }
    return Response.json({
      content: Buffer.from(JSON.stringify({ advisor: "", members: [], tasks: [freshTask] })).toString("base64"),
      sha: "fresh",
    });
  };
  await useTaskStore.getState().pushAll();
  assert.deepEqual(payloads, [[right], [right, collaborator]]);
  assert.deepEqual(useTaskStore.getState().tasks[0].updates, [right, collaborator]);
  assert.deepEqual(useTaskStore.getState().progressBases, {});

  console.log("task progress: single deletion, stale confirmations, and collaborative pushes passed");
} finally {
  globalThis.fetch = fetchBefore;
  await server.close();
}
