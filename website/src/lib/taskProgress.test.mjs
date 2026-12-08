import assert from "node:assert/strict";
import { createServer } from "vite";
import { createElement } from "react";
import { act, create } from "react-test-renderer";

const memory = new Map();
globalThis.localStorage = {
  getItem: (key) => memory.get(key) ?? null,
  setItem: (key, value) => memory.set(key, value),
  removeItem: (key) => memory.delete(key),
};

const events = { addEventListener() {}, removeEventListener() {} };
globalThis.window = { localStorage: globalThis.localStorage, ...events };
globalThis.document = events;

const server = await createServer({
  optimizeDeps: { noDiscovery: true, include: [] },
  server: { middlewareMode: true, hmr: false },
});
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

  const { default: TaskCard } = await server.ssrLoadModule("/src/components/TaskCard.tsx");
  let card;
  try {
    act(() => { card = create(createElement(TaskCard, { task })); });
    const hasButton = (text) => card.root.findAllByType("button").some((entry) => entry.children.includes(text));
    const click = (text) => {
      const button = card.root.findAllByType("button")
        .find((entry) => entry.children.includes(text));
      assert.ok(button, text);
      act(() => button.props.onClick({ stopPropagation() {}, preventDefault() {} }));
    };
    assert.equal(hasButton("查看进展"), true);
    click("添加进展");
    assert.equal(hasButton("查看进展"), true, "adding must not expand the timeline");
    assert.equal(card.root.findAllByProps({ placeholder: "备注（可选）" }).length, 1);
    const form = card.root.findByType("form");
    act(() => form.props.onSubmit({ preventDefault() {} }));
    assert.equal(hasButton("查看进展"), true, "saving must not expand the timeline");
    assert.equal(card.root.findAllByProps({ placeholder: "备注（可选）" }).length, 0);
    click("查看进展");
    assert.equal(hasButton("收起进展"), true);
    click("添加进展");
    assert.equal(hasButton("收起进展"), true);
  } finally {
    if (card) act(() => card.unmount());
  }

  const completed = { ...task, id: "completed" };
  const active = { ...task, id: "active", updates: [right] };
  const removed = { ...task, id: "removed", archived: true, removedAt: "2026-12-07" };
  useTaskStore.setState({ tasks: [completed, active, removed], dirtyTaskIds: [], pendingSummary: [] });
  useTaskStore.getState().archiveCompleted();
  assert.deepEqual(useTaskStore.getState().dirtyTaskIds, ["completed"]);
  assert.equal(useTaskStore.getState().tasks[1].archived, undefined);
  useTaskStore.getState().setArchived(removed.id, false);
  assert.equal(useTaskStore.getState().tasks.find((entry) => entry.id === removed.id).removedAt, undefined);

  const legacyRestore = { ...active, archived: false, removedAt: "2026-12-07" };
  useTaskStore.setState({ tasks: [legacyRestore] });
  useTaskStore.getState().setArchived(legacyRestore.id, true);
  assert.equal(useTaskStore.getState().tasks[0].removedAt, undefined);

  const { default: TaskEditor } = await server.ssrLoadModule("/src/components/TaskEditor.tsx");
  const originalInfo = { ...active, assignees: ["成员甲"] };
  const laterInfo = { ...originalInfo, assignees: ["成员甲", "成员乙"], updates: [right, collaborator] };
  useTaskStore.setState({ tasks: [originalInfo], dirtyTaskIds: [], pendingSummary: [] });
  let editor;
  const onClose = () => {};
  try {
    act(() => { editor = create(createElement(TaskEditor, { task: originalInfo, onClose })); });
    const titleField = () => editor.root.findByProps({ placeholder: "例如：修改论文 / 构思课题方向" });
    act(() => titleField().props.onChange({ target: { value: "手动修改的标题" } }));
    act(() => {
      useTaskStore.setState({ tasks: [laterInfo] });
      editor.update(createElement(TaskEditor, { task: laterInfo, onClose }));
    });
    assert.equal(titleField().props.value, "手动修改的标题");
    const save = editor.root.findAllByType("button").find((entry) => entry.children.includes("保存"));
    act(() => save.props.onClick());
    assert.equal(useTaskStore.getState().tasks[0].title, "手动修改的标题");
    assert.deepEqual(useTaskStore.getState().tasks[0].assignees, laterInfo.assignees);
    assert.deepEqual(useTaskStore.getState().tasks[0].updates, laterInfo.updates);
  } finally {
    if (editor) act(() => editor.unmount());
  }

  useTaskStore.setState({ tasks: [active, removed], dirtyTaskIds: [], pendingSummary: [], ghToken: "", remoteSha: "remote-old" });
  useTaskStore.getState().removeTask(removed.id);
  assert.deepEqual(useTaskStore.getState().dirtyTaskIds, [removed.id]);
  assert.deepEqual(JSON.parse(memory.get("rising-sun-tasks-v7")).state.deletedTaskIds, [removed.id]);
  globalThis.fetch = async (_url, options) => {
    if (options.method === "PUT") {
      const data = JSON.parse(Buffer.from(JSON.parse(options.body).content, "base64").toString());
      assert.deepEqual(data.tasks.map((entry) => entry.id), [active.id]);
      return Response.json({ content: { sha: "permanent-removal" } });
    }
    return Response.json({
      content: Buffer.from(JSON.stringify({ advisor: "", members: [], tasks: [active, removed] })).toString("base64"),
      sha: "remote-before-removal",
    });
  };
  await useTaskStore.getState().pullNow();
  assert.deepEqual(useTaskStore.getState().tasks.map((entry) => entry.id), [active.id]);
  useTaskStore.setState({ ghToken: "fixture-only" });
  await useTaskStore.getState().pushAll();
  assert.deepEqual(useTaskStore.getState().dirtyTaskIds, []);
  assert.deepEqual(useTaskStore.getState().deletedTaskIds, []);

  const conflictPush = async (localTasks, change, remoteTasks) => {
    const requests = [];
    useTaskStore.setState({
      tasks: localTasks, dirtyTaskIds: [], deletedTaskIds: [], progressBases: {}, taskBases: {},
      publishedTaskIds: localTasks.map((entry) => entry.id), pendingSummary: [], remoteSha: "old",
    });
    change(useTaskStore.getState());
    globalThis.fetch = async (_url, options) => {
      if (options.method === "PUT") {
        const data = JSON.parse(Buffer.from(JSON.parse(options.body).content, "base64").toString());
        requests.push(data.tasks);
        return requests.length === 1
          ? Response.json({ message: "repository changed" }, { status: 409 })
          : Response.json({ content: { sha: "new" } });
      }
      return Response.json({
        content: Buffer.from(JSON.stringify({ advisor: "", members: [], tasks: remoteTasks })).toString("base64"),
        sha: "fresh",
      });
    };
    await useTaskStore.getState().pushAll();
    return requests;
  };

  const restored = { ...removed, archived: false, removedAt: undefined };
  const restoredRequests = await conflictPush([removed], (s) => s.removeTask(removed.id), [restored]);
  assert.equal(restoredRequests.length, 1);
  assert.equal(useTaskStore.getState().tasks[0].id, restored.id);
  assert.equal(Boolean(useTaskStore.getState().tasks[0].archived), false);

  const deletedRequests = await conflictPush([active], (s) => s.updateTask(active.id, { title: "本地修改" }), []);
  assert.equal(deletedRequests.length, 1);
  assert.deepEqual(useTaskStore.getState().tasks, []);

  const changedElsewhere = { ...active, assignees: ["协同成员"], updates: [right, collaborator] };
  const amendedRequests = await conflictPush([active], (s) => s.updateTask(active.id, { title: "本地修改" }), [changedElsewhere]);
  assert.equal(amendedRequests.length, 2);
  assert.equal(amendedRequests[1][0].title, "本地修改");
  assert.deepEqual(amendedRequests[1][0].assignees, changedElsewhere.assignees);
  assert.deepEqual(amendedRequests[1][0].updates, changedElsewhere.updates);

  const newRequests = await conflictPush([active], (s) => s.addTask({
    title: "刚添加还没有推送的任务", assignees: ["成员甲"], createdAt: "2026-12-08", status: "进行中",
  }), [active]);
  assert.equal(newRequests.length, 2);
  assert.equal(newRequests[1].some((entry) => entry.title === "刚添加还没有推送的任务"), true);

  console.log("tasks: independent progress actions, draft preservation, archive operations, and collaboration passed");
} finally {
  globalThis.fetch = fetchBefore;
  await server.close();
}
