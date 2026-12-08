import { create } from "zustand";
import { persist } from "zustand/middleware";
import seed from "@/data/tasks.json";
import { fetchTasks, pushTasks, GitHubApiError, type RemoteData } from "@/lib/github";
import { showToast } from "@/store/ui";
import { registerTokenStore, seedSharedToken } from "@/lib/auth";

export interface TaskUpdate {
  date: string; // YYYY-MM-DD (组会日期)
  status: string; // 进行中 / 挂起 / 已完成 / 未开始
  note?: string;
}

export interface Task {
  id: string;
  advisor?: string;       // 所属指导老师（默认 = 全局 advisor）
  assignees: string[];    // 协同成员名单（学生名 / "多人任务"）
  title: string;
  createdAt: string;       // 创建 / 首次布置时间
  updates: TaskUpdate[];
  archived?: boolean;     // 是否已归档
  removedAt?: string;     // 手动删除时间（YYYY-MM-DD）；与 archived 区分"已完成归档"和"手动删除归档"
}

export type StudentStatus = "在读" | "休学" | "交流中" | "已毕业" | "退学";

export type MemberRole = "teacher" | "student";

/** 学科口径（与 degreeRequirements 的三份选刊手册对应） */
export const PROGRAM_OPTIONS = ["集成电路科学与工程", "计算机科学与技术", "电子信息"] as const;
export type ProgramId = (typeof PROGRAM_OPTIONS)[number];

/** 学位层次 */
export const DEGREE_OPTIONS = ["硕士", "博士"] as const;
export type DegreeLevel = (typeof DEGREE_OPTIONS)[number];

export interface Student {
  name: string;            // 唯一主键
  enrolledAt?: string;     // YYYY-MM 月精度（老师可选）
  status?: StudentStatus;  // 学生才用，老师可选
  role?: MemberRole;       // 默认 "student"（兼容旧数据）
  program?: ProgramId;     // 学科口径，默认 集成电路科学与工程
  degree?: DegreeLevel;    // 学位层次，默认 硕士
  note?: string;
  advisor?: string;        // 默认继承全局 advisor
  // 学生风采展示字段（可选）
  avatar?: string;          // 照片 URL（也支持 public/ 下相对路径）
  bio?: string;             // 个人简介（一两句话）
  researchAreas?: string[]; // 研究方向
  email?: string;
  homepage?: string;
  github?: string;
  title?: string;           // 老师可填：教授/副教授/讲师 等
}

export type SyncStatus = "idle" | "pulling" | "pushing" | "error" | "ready";

export interface PushRecord {
  ts: number;            // 推送时间戳
  message: string;       // commit message
  items: string[];       // 推送的具体改动列表（每条 = 一次 mutator 的摘要）
  count: number;         // 改了多少项
}

export interface PushPayload {
  tasks: Task[];
  members: Student[];
  advisor: string;
}

interface TaskState {
  // 业务数据
  tasks: Task[];
  members: Student[];
  advisor: string;

  // 同步状态
  ghToken: string;
  remoteSha: string;
  syncStatus: SyncStatus;
  lastSyncedAt: number | null;
  syncError: string | null;
  rateLimitResetAt: number | null;  // 限速恢复时间（epoch ms）
  /** 拉取时若合并了本地未提交改动，这里给出说明（不持久化，push 成功后清空） */
  pullNotice: string | null;

  // 手动同步：未提交的改动
  dirtyTaskIds: string[];        // 已改但未推送的任务 ID
  deletedTaskIds: string[];      // 已在本地永久删除，等待同步
  publishedTaskIds: string[];    // 区分远端已删除与尚未首次提交的任务
  taskBases: Record<string, Task>; // 待同步任务的修改前快照
  progressBases: Record<string, TaskUpdate[]>; // 兼容旧版本已持久化的进展快照
  dirtyMembers: string[];        // 已改但未推送的学生姓名
  dirtyAdvisor: boolean;         // advisor 是否改动
  isPushing: boolean;            // 是否正在 pushAll
  pendingSummary: string[];      // 每次改动的简短描述（推送时作为 commit message）

  // 推送历史（最近 20 条）
  pushHistory: PushRecord[];

  // 业务 mutator
  addTask: (t: {
    advisor?: string;
    assignees: string[];
    title: string;
    createdAt: string;
    status: string;
    note?: string;
  }) => void;
  updateTask: (id: string, patch: Partial<Omit<Task, "id" | "updates" | "archived" | "removedAt">>) => void;
  addUpdate: (id: string, u: TaskUpdate) => void;
  removeTask: (id: string) => void;             // 永久删除（硬删）
  softRemoveTask: (id: string) => void;         // 软删除：archived=true + removedAt=今天
  removeUpdate: (id: string, update: TaskUpdate) => boolean;
  setArchived: (id: string, archived: boolean) => void;
  archiveCompleted: () => void;
  resetSeed: () => void;

  // 学生 mutator
  addStudent: (s: Omit<Student, "name"> & { name?: string }) => void;
  updateStudent: (name: string, patch: Partial<Omit<Student, "name">>) => void;
  removeStudent: (name: string) => void;

  // 同步 mutator
  setToken: (token: string) => void;
  clearToken: () => void;
  pull: () => Promise<void>;          // debounce 500ms（连续点击合并）
  pullNow: () => Promise<void>;       // 立即拉取（绕过 debounce）
  pushAll: () => Promise<void>;
  dirtyCount: () => number;
}

/** 把任意形态的 members 数组标准化成 Student[]，兼容老版本 string[] */
function normalizeMembers(raw: unknown): Student[] {
  if (!Array.isArray(raw)) return [];
  if (raw.length === 0) return [];
  if (typeof raw[0] === "string") {
    return (raw as string[]).map((name) => ({
      name,
      enrolledAt: "",
      status: "在读" as StudentStatus,
    }));
  }
  // 假定已经是对象数组：补默认值
  return (raw as Array<Partial<Student>>).map((s) => ({
    name: s.name ?? "",
    enrolledAt: s.enrolledAt ?? "",
    status: (s.status ?? "在读") as StudentStatus,
    role: s.role,
    program: s.program,
    degree: s.degree,
    note: s.note,
    advisor: s.advisor,
    avatar: s.avatar,
    bio: s.bio,
    researchAreas: s.researchAreas,
    email: s.email,
    homepage: s.homepage,
    github: s.github,
    title: s.title,
  }));
}

/** 把任意形态的 tasks 数组标准化；缺 advisor 时默认填充全局 advisor；
 *  旧版 assignee: string 自动迁移为 assignees: string[] */
function normalizeTasks(raw: unknown, defaultAdvisor: string): Task[] {
  if (!Array.isArray(raw)) return [];
  return (raw as Array<Partial<Task> & { assignee?: string | string[] }>).map((t) => {
    let assignees: string[];
    if (Array.isArray((t as Task).assignees)) {
      assignees = (t as Task).assignees;
    } else if (typeof t.assignee === "string") {
      // 兼容旧数据
      assignees = t.assignee ? [t.assignee] : ["多人任务"];
    } else if (Array.isArray(t.assignee)) {
      // 极端情况：assignee 已是数组（半迁移）
      assignees = t.assignee;
    } else {
      assignees = ["多人任务"];
    }
    return {
      id: t.id ?? `t-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      advisor: t.advisor ?? defaultAdvisor,
      assignees,
      title: t.title ?? "",
      createdAt: t.createdAt ?? new Date().toISOString().slice(0, 10),
      updates: Array.isArray(t.updates) ? (t.updates as TaskUpdate[]) : [],
      archived: t.archived,
      removedAt: t.removedAt,
    };
  });
}

const seedTasks = normalizeTasks(seed.tasks, (seed.advisor as string) ?? "");
const seedMembers = normalizeMembers(seed.members);
const seedAdvisor = (seed.advisor as string) ?? "";

function sortUpdates(u: TaskUpdate[]): TaskUpdate[] {
  return [...u].sort((a, b) => a.date.localeCompare(b.date));
}

/** 旧进展没有 ID，同日同内容的记录按出现次数合并。 */
function mergeTaskProgress(base: TaskUpdate[], local: TaskUpdate[], remote: TaskUpdate[]): TaskUpdate[] {
  const keyOf = (entry: TaskUpdate) => JSON.stringify([entry.date, entry.status, entry.note ?? ""]);
  const count = (entries: TaskUpdate[]) => {
    const counts = new Map<string, number>();
    for (const entry of entries) {
      const key = keyOf(entry);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return counts;
  };
  const baseCounts = count(base);
  const localCounts = count(local);
  const remoteCounts = count(remote);
  const retained = new Map<string, number>();

  return sortUpdates([...remote, ...local].filter((entry) => {
    const key = keyOf(entry);
    const original = baseCounts.get(key) ?? 0;
    const here = localCounts.get(key) ?? 0;
    const there = remoteCounts.get(key) ?? 0;
    const expected = Math.min(original, here, there) + Math.max(0, here - original, there - original);
    const used = retained.get(key) ?? 0;
    if (used >= expected) return false;
    retained.set(key, used + 1);
    return true;
  }));
}

function rememberTaskBase(state: Pick<TaskState, "taskBases" | "progressBases">, task: Task) {
  if (Object.prototype.hasOwnProperty.call(state.taskBases, task.id)) return state.taskBases;
  return {
    ...state.taskBases,
    [task.id]: { ...task, updates: state.progressBases[task.id] ?? task.updates },
  };
}

function mergeTaskFields(base: Task, local: Task, remote: Task): Task {
  const assigneesChanged = local.assignees.length !== base.assignees.length ||
    local.assignees.some((name, index) => name !== base.assignees[index]);
  return {
    ...remote,
    title: local.title !== base.title ? local.title : remote.title,
    advisor: local.advisor !== base.advisor ? local.advisor : remote.advisor,
    createdAt: local.createdAt !== base.createdAt ? local.createdAt : remote.createdAt,
    assignees: assigneesChanged ? local.assignees : remote.assignees,
    archived: Boolean(local.archived) !== Boolean(base.archived) ? local.archived : remote.archived,
    removedAt: local.removedAt !== base.removedAt ? local.removedAt : remote.removedAt,
    updates: mergeTaskProgress(base.updates, local.updates, remote.updates),
  };
}

/** 字段英文名 → 中文友好名（用于推送历史/日志显示） */
const FIELD_CN: Record<string, string> = {
  name: "姓名",
  enrolledAt: "入校时间",
  status: "状态",
  role: "角色",
  title: "职称",
  note: "备注",
  avatar: "头像",
  bio: "简介",
  researchAreas: "研究方向",
  email: "邮箱",
  homepage: "个人主页",
  github: "GitHub",
  advisor: "导师",
};

export const useTaskStore = create<TaskState>()(
  persist(
    (set, get) => {
      // 闭包状态：debounce + mutex（不进入 React state）
      let pushTimer: ReturnType<typeof setTimeout> | null = null;
      let pushing = false;
      let pending = false;

      const pushInner = async (message: string) => {
        if (pushing) {
          pending = true;
          return;
        }
        pushing = true;
        try {
          const state = get();
          if (!state.ghToken) {
            set({ syncStatus: "error", syncError: "未配置 PAT，无法推送到 GitHub" });
            return;
          }
          if (!state.remoteSha) {
            set({ syncStatus: "error", syncError: "缺少文件 SHA，请先拉取一次远端" });
            return;
          }

          set({ syncStatus: "pushing", syncError: null, isPushing: true });

          const data: RemoteData = {
            advisor: state.advisor,
            members: state.members,
            tasks: state.tasks,
          };

          let sha = state.remoteSha;
          let sentSummary = state.pendingSummary;
          let sentDeletedIds = new Set(state.deletedTaskIds);
          const maxAttempts = 3;
          for (let attempt = 1; attempt <= maxAttempts; attempt++) {
            try {
              const newSha = await pushTasks(data, sha, state.ghToken, message);
              // 推送成功：记录历史 + 清 dirty
              const items = sentSummary;
              const current = get();
              const sentTasksById = new Map(data.tasks.map((task) => [task.id, task]));
              const currentTasksById = new Map(current.tasks.map((task) => [task.id, task]));
              const currentDeletedIds = new Set(current.deletedTaskIds);
              const deletedTaskIds = current.deletedTaskIds.filter((id) => !sentDeletedIds.has(id) || sentTasksById.has(id));
              const remainingDeletedIds = new Set(deletedTaskIds);
              const progressBases = { ...current.progressBases };
              for (const id of Object.keys(progressBases)) {
                const sentTask = sentTasksById.get(id);
                if (!sentTask) continue;
                if (currentTasksById.get(id) === sentTask) delete progressBases[id];
                else progressBases[id] = sentTask.updates;
              }
              const taskBases = { ...current.taskBases };
              for (const id of Object.keys(taskBases)) {
                const sentTask = sentTasksById.get(id);
                if (currentDeletedIds.has(id)) {
                  if (!remainingDeletedIds.has(id)) delete taskBases[id];
                  else if (sentTask) taskBases[id] = sentTask;
                } else if (sentTask) {
                  if (currentTasksById.get(id) === sentTask) delete taskBases[id];
                  else taskBases[id] = sentTask;
                }
              }
              const record: PushRecord = {
                ts: Date.now(),
                message,
                items: items.length > 0 ? [...items] : [message],
                count: items.length,
              };
              set({
                remoteSha: newSha,
                syncStatus: "ready",
                lastSyncedAt: Date.now(),
                syncError: null,
                // 只清掉"本次推送带过去"的那些 dirty 标记。
                // 推送往返这段时间里新产生的改动不在 data 快照里，
                // 无条件清空会让它们变成永远推不上去的幽灵改动。
                deletedTaskIds,
                publishedTaskIds: [...new Set([...current.publishedTaskIds, ...sentTasksById.keys()])],
                taskBases,
                dirtyTaskIds: current.dirtyTaskIds.filter((id) =>
                  currentDeletedIds.has(id) ? remainingDeletedIds.has(id) : currentTasksById.get(id) !== sentTasksById.get(id),
                ),
                progressBases,
                dirtyMembers: get().dirtyMembers.filter((n) => !state.dirtyMembers.includes(n)),
                // 快照里没标脏 advisor，就说明本次没推 advisor，保持原样
                dirtyAdvisor: state.dirtyAdvisor ? get().dirtyAdvisor : false,
                isPushing: false,
                pendingSummary: get().pendingSummary.slice(items.length),
                pullNotice: null,
                pushHistory: [record, ...state.pushHistory].slice(0, 20),
              });
              showToast({
                kind: "success",
                message: `已推送到 GitHub`,
                description: `本次更新 ${record.count} 项：${record.message}`,
              });
              return;
            } catch (err) {
              if (err instanceof GitHubApiError && err.status === 409 && attempt < maxAttempts) {
                const fresh = await fetchTasks(get().ghToken);
                // 同样走合并，保住本地未推送的改动；并且要用合并后的快照重试，
                // 否则重试推的还是第一次那份旧快照，会把协作者的修改覆盖掉。
                const { skipped, mergedCount, ...merged } = mergeRemote(fresh.data);
                set({
                  ...merged,
                  remoteSha: fresh.sha,
                });
                if (skipped) {
                  showToast({ kind: "info", message: "部分任务已在其他设备恢复或删除，已保留远端状态。" });
                }
                if (!mergedCount) {
                  set({ syncStatus: "ready", isPushing: false, lastSyncedAt: Date.now(), pendingSummary: [] });
                  return;
                }
                data.tasks = merged.tasks;
                data.members = merged.members;
                data.advisor = merged.advisor;
                sentSummary = get().pendingSummary;
                sentDeletedIds = new Set(get().deletedTaskIds);
                sha = fresh.sha;
                continue;
              }
              throw err;
            }
          }
        } catch (err) {
          const msg = err instanceof Error ? err.message : "推送失败";
          set({ syncStatus: "error", syncError: msg, isPushing: false });
          showToast({ kind: "error", message: "推送失败", description: msg });
        } finally {
          pushing = false;
          if (pending) {
            pending = false;
            schedulePush("auto: queued changes");
          }
        }
      };

      const schedulePush = (message: string) => {
        if (pushTimer) clearTimeout(pushTimer);
        pushTimer = setTimeout(() => {
          pushTimer = null;
          void pushInner(message);
        }, 600);
      };

      let pullTimer: ReturnType<typeof setTimeout> | null = null;
      let pulling = false;

      /** 按任务的修改前快照合并字段，远端永久删除优先于旧客户端的修改。 */
      const mergeRemote = (raw: RemoteData) => {
        const before = get();
        const remote = normalizeTasks(raw.tasks, raw.advisor);
        const remoteById = new Map(remote.map((task) => [task.id, task]));
        const wasPublished = new Set(before.publishedTaskIds);
        const deletedIds = new Set(before.deletedTaskIds);
        const dirtyIds = new Set(before.dirtyTaskIds);
        const taskBases = { ...before.taskBases };
        const progressBases = { ...before.progressBases };
        let skipped = 0;

        for (const id of dirtyIds) {
          const task = remoteById.get(id);
          const cancelDeletion = deletedIds.has(id) && task && !task.archived && taskBases[id]?.archived;
          const deletedRemotely = !deletedIds.has(id) && !task && wasPublished.has(id);
          if (!cancelDeletion && !deletedRemotely) continue;
          dirtyIds.delete(id);
          deletedIds.delete(id);
          delete taskBases[id];
          delete progressBases[id];
          skipped += 1;
        }

        const localTaskById = new Map(before.tasks.map((task) => [task.id, task]));
        const tasks = [
          ...remote.filter((task) => !deletedIds.has(task.id)).map((task) => {
            const local = dirtyIds.has(task.id) ? localTaskById.get(task.id) : undefined;
            if (!local) return task;
            const base = taskBases[task.id];
            if (base) {
              taskBases[task.id] = task;
              delete progressBases[task.id];
              return mergeTaskFields(base, local, task);
            }
            const progressBase = progressBases[task.id];
            if (!progressBase) return local;
            progressBases[task.id] = task.updates;
            return { ...local, updates: mergeTaskProgress(progressBase, local.updates, task.updates) };
          }),
          ...before.tasks.filter((task) => dirtyIds.has(task.id) && !remoteById.has(task.id)),
        ];

        const remoteMembers = normalizeMembers(raw.members);
        const dirtyNames = new Set(before.dirtyMembers);
        const localMemberByName = new Map(before.members.map((member) => [member.name, member]));
        const remoteMemberNames = new Set(remoteMembers.map((member) => member.name));
        const members = [
          ...remoteMembers.map((member) => dirtyNames.has(member.name) ? localMemberByName.get(member.name) ?? member : member),
          ...before.members.filter((member) => dirtyNames.has(member.name) && !remoteMemberNames.has(member.name)),
        ];

        return {
          tasks,
          members,
          advisor: before.dirtyAdvisor ? before.advisor : raw.advisor,
          dirtyTaskIds: [...dirtyIds],
          deletedTaskIds: [...deletedIds],
          publishedTaskIds: [...new Set([...wasPublished, ...remoteById.keys()])],
          taskBases,
          progressBases,
          mergedCount: dirtyIds.size + dirtyNames.size + (before.dirtyAdvisor ? 1 : 0),
          skipped,
        };
      };

      const pullInner = async () => {
        if (pulling) {
          // 已经在拉取中，直接返回（避免重复请求）
          return;
        }
        pulling = true;
        try {
          set({ syncStatus: "pulling", syncError: null, rateLimitResetAt: null });
          const { data, sha } = await fetchTasks(get().ghToken);

          // 关键：本地有未推送改动时也走合并，而不是拿远端直接覆盖。
          // 否则「编辑后没点提交 → 刷新 → 500ms 后自动 pull」会把改动静默抹掉。
          const { skipped, mergedCount, ...merged } = mergeRemote(data);

          set({
            ...merged,
            remoteSha: sha,
            syncStatus: "ready",
            lastSyncedAt: Date.now(),
            syncError: null,
            rateLimitResetAt: null,
            pullNotice:
              skipped ? "部分任务已在其他设备恢复或删除，已保留远端状态。"
                : mergedCount > 0
                ? `已保留 ${mergedCount} 项未提交的本地改动，未被远端覆盖`
                : null,
          });

          // 合并后顺手把本地改动推上去（仅在有 PAT 时；否则留给"提交 N 项"按钮）
          if (!mergedCount) set({ pendingSummary: [] });
          if (mergedCount > 0 && get().ghToken) {
            schedulePush("合并本地未提交改动");
          }
        } catch (err) {
          const msg = err instanceof Error ? err.message : "拉取失败";
          const resetAt =
            err instanceof GitHubApiError ? err.resetAt : null;
          // 限速错误：默认 60 秒后可重试（未认证 API 没返回 X-RateLimit-Reset）
          const finalResetAt =
            resetAt ?? (msg.includes("速率受限") ? Date.now() + 60_000 : null);
          set({
            syncStatus: "error",
            syncError: msg,
            rateLimitResetAt: finalResetAt,
          });
        } finally {
          pulling = false;
        }
      };

      const schedulePull = () => {
        if (pullTimer) clearTimeout(pullTimer);
        pullTimer = setTimeout(() => {
          pullTimer = null;
          void pullInner();
        }, 500);
      };

      return {
        tasks: seedTasks,
        members: seedMembers,
        advisor: seedAdvisor,
        ghToken: "",
        remoteSha: "",
        syncStatus: "idle",
        lastSyncedAt: null,
        syncError: null,
        rateLimitResetAt: null,
        pullNotice: null,
        dirtyTaskIds: [],
        deletedTaskIds: [],
        publishedTaskIds: seedTasks.map((task) => task.id),
        taskBases: {},
        progressBases: {},
        dirtyMembers: [],
        dirtyAdvisor: false,
        isPushing: false,
        pendingSummary: [],
        pushHistory: [],

        addTask: (t) => {
          const advisor = t.advisor || get().advisor;
          const id = `t-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
          const who = t.assignees.join("、") || "多人任务";
          set((s) => ({
            tasks: [
              {
                id,
                advisor,
                assignees: t.assignees.length > 0 ? t.assignees : ["多人任务"],
                title: t.title,
                createdAt: t.createdAt,
                updates: [{ date: t.createdAt, status: t.status, note: t.note }],
              },
              ...s.tasks,
            ],
            dirtyTaskIds: [...new Set([...s.dirtyTaskIds, id])],
            pendingSummary: [...s.pendingSummary, `新建任务「${t.title}」（${who}）`],
          }));
        },
        addUpdate: (id, u) => {
          set((s) => {
            const t = s.tasks.find((x) => x.id === id);
            const title = t?.title ?? id;
            if (!t) return s;
            const who = t.assignees.join("、");
            const detail = u.note ? `${u.status}（${u.note}）` : u.status;
            return {
              tasks: s.tasks.map((x) =>
                x.id === id ? { ...x, updates: sortUpdates([...x.updates, u]) } : x
              ),
              dirtyTaskIds: s.dirtyTaskIds.includes(id) ? s.dirtyTaskIds : [...s.dirtyTaskIds, id],
              taskBases: rememberTaskBase(s, t),
              pendingSummary: [...s.pendingSummary, `更新「${title}」→ ${detail}（${who}）`],
            };
          });
        },
        updateTask: (id, patch) => {
          set((s) => {
            const t = s.tasks.find((x) => x.id === id);
            if (!t) return s;
            const changedFields: string[] = [];
            if (patch.title !== undefined && patch.title !== t.title) changedFields.push("标题");
            if (patch.assignees !== undefined && JSON.stringify(patch.assignees) !== JSON.stringify(t.assignees)) changedFields.push("成员");
            if (patch.createdAt !== undefined && patch.createdAt !== t.createdAt) changedFields.push("创建时间");
            if (patch.advisor !== undefined && patch.advisor !== t.advisor) changedFields.push("指导老师");
            const dirtyTaskIds = s.dirtyTaskIds.includes(id) ? s.dirtyTaskIds : [...s.dirtyTaskIds, id];
            const summary =
              changedFields.length > 0
                ? `修改任务「${patch.title ?? t.title}」的 ${changedFields.join("、")}`
                : `修改任务「${t.title}」`;
            return {
              tasks: s.tasks.map((x) => (x.id === id ? { ...x, ...patch } : x)),
              dirtyTaskIds,
              taskBases: rememberTaskBase(s, t),
              pendingSummary: [...s.pendingSummary, summary],
            };
          });
        },
        removeTask: (id) => {
          set((state) => {
            const task = state.tasks.find((entry) => entry.id === id);
            if (!task?.archived) return state;
            const progressBases = { ...state.progressBases };
            delete progressBases[id];
            return {
              tasks: state.tasks.filter((entry) => entry.id !== id),
              deletedTaskIds: [...state.deletedTaskIds, id],
              dirtyTaskIds: state.dirtyTaskIds.includes(id) ? state.dirtyTaskIds : [...state.dirtyTaskIds, id],
              progressBases,
              taskBases: rememberTaskBase(state, task),
              pendingSummary: [...state.pendingSummary, `永久删除任务「${task.title}」`],
            };
          });
        },
        softRemoveTask: (id) => {
          set((s) => {
            const t = s.tasks.find((x) => x.id === id);
            if (!t || t.removedAt) return s;
            const title = t.title;
            return {
              tasks: s.tasks.map((x) =>
                x.id === id ? { ...x, archived: true, removedAt: todayStr() } : x
              ),
              dirtyTaskIds: s.dirtyTaskIds.includes(id) ? s.dirtyTaskIds : [...s.dirtyTaskIds, id],
              taskBases: rememberTaskBase(s, t),
              pendingSummary: [...s.pendingSummary, `删除「${title}」（归档到「已删除」）`],
            };
          });
        },
        removeUpdate: (id, update) => {
          const state = get();
          const task = state.tasks.find((entry) => entry.id === id);
          if (!task || task.archived) return false;
          const index = task.updates.indexOf(update);
          if (index < 0) return false;

          set({
            tasks: state.tasks.map((entry) =>
              entry === task ? { ...task, updates: task.updates.filter((_, i) => i !== index) } : entry,
            ),
            dirtyTaskIds: state.dirtyTaskIds.includes(id) ? state.dirtyTaskIds : [...state.dirtyTaskIds, id],
            taskBases: rememberTaskBase(state, task),
            pendingSummary: [...state.pendingSummary, `删除任务「${task.title}」的一条进展（${update.date}）`],
          });
          return true;
        },
        setArchived: (id, archived) => {
          set((state) => {
            const task = state.tasks.find((entry) => entry.id === id);
            if (!task || (Boolean(task.archived) === archived && (archived || !task.removedAt))) return state;
            return {
              tasks: state.tasks.map((entry) =>
                entry === task ? { ...entry, archived, removedAt: undefined } : entry,
              ),
              dirtyTaskIds: state.dirtyTaskIds.includes(id) ? state.dirtyTaskIds : [...state.dirtyTaskIds, id],
              taskBases: rememberTaskBase(state, task),
              pendingSummary: [...state.pendingSummary, `${archived ? "归档" : "恢复"}「${task.title}」`],
            };
          });
        },
        archiveCompleted: () => {
          set((state) => {
            const ids = new Set(state.tasks.filter((task) => !task.archived && latestStatus(task).includes("完成")).map((task) => task.id));
            if (!ids.size) return state;
            let taskBases = state.taskBases;
            for (const task of state.tasks) {
              if (ids.has(task.id)) taskBases = rememberTaskBase({ taskBases, progressBases: state.progressBases }, task);
            }
            return {
              tasks: state.tasks.map((task) => ids.has(task.id) ? { ...task, archived: true, removedAt: undefined } : task),
              dirtyTaskIds: [...new Set([...state.dirtyTaskIds, ...ids])],
              taskBases,
              pendingSummary: [...state.pendingSummary, `一键归档已完成任务（${ids.size} 项）`],
            };
          });
        },
        resetSeed: () => {
          set((s) => ({
            tasks: seedTasks,
            members: seedMembers,
            advisor: seedAdvisor,
            dirtyTaskIds: seedTasks.map((t) => t.id),
            deletedTaskIds: [],
            publishedTaskIds: [],
            taskBases: {},
            progressBases: {},
            dirtyMembers: seedMembers.map((m) => m.name),
            dirtyAdvisor: true,
            pendingSummary: [...s.pendingSummary, `重置数据为初始种子`],
          }));
        },

        // 学生管理
        addStudent: (s) => {
          const name = s.name?.trim() || "";
          if (!name) return;
          set((cur) => ({
            members: [...cur.members, { ...s, name }],
            dirtyMembers: [...new Set([...cur.dirtyMembers, name])],
            pendingSummary: [...cur.pendingSummary, `添加学生「${name}」`],
          }));
        },
        updateStudent: (name, patch) => {
          set((s) => {
            const fields = Object.keys(patch)
              .filter((k) => k !== "name")
              .map((k) => FIELD_CN[k] ?? k);
            return {
              members: s.members.map((x) => (x.name === name ? { ...x, ...patch } : x)),
              dirtyMembers: s.dirtyMembers.includes(name) ? s.dirtyMembers : [...s.dirtyMembers, name],
              pendingSummary: [...s.pendingSummary, `修改「${name}」的 ${fields.join("、") || "信息"}`],
            };
          });
        },
        removeStudent: (name) => {
          set((s) => ({
            members: s.members.filter((x) => x.name !== name),
            dirtyMembers: s.dirtyMembers.filter((m) => m !== name),
            pendingSummary: [...s.pendingSummary, `移除学生「${name}」`],
          }));
        },

        // 同步
        setToken: (token) => set({ ghToken: token.trim() }),
        clearToken: () => set({ ghToken: "", remoteSha: "", syncStatus: "idle", syncError: null }),
        pull: () => Promise.resolve(schedulePull()),          // debounce 500ms
        pullNow: () => pullInner(),         // 立即拉取

        // 手动同步：推送所有 dirty 改动
        pushAll: async () => {
          const state = get();
          if (state.isPushing) return;
          const dirtyCount =
            state.dirtyTaskIds.length + state.dirtyMembers.length + (state.dirtyAdvisor ? 1 : 0);
          if (dirtyCount === 0) return;
          // 用 pendingSummary 的前 3 条拼接成 commit message
          const summary = state.pendingSummary.slice(0, 3).join("; ");
          const message =
            state.pendingSummary.length > 3
              ? `${summary} 等 ${state.pendingSummary.length} 项`
              : summary || `commit: ${dirtyCount} changes`;
          await pushInner(message);
        },
        dirtyCount: () => {
          const s = get();
          return s.dirtyTaskIds.length + s.dirtyMembers.length + (s.dirtyAdvisor ? 1 : 0);
        },
      };
    },
    {
      name: "rising-sun-tasks-v7",
      partialize: (state) => ({
        tasks: state.tasks,
        members: state.members,
        advisor: state.advisor,
        ghToken: state.ghToken,
        remoteSha: state.remoteSha,
        dirtyTaskIds: state.dirtyTaskIds,
        deletedTaskIds: state.deletedTaskIds,
        publishedTaskIds: state.publishedTaskIds,
        taskBases: state.taskBases,
        progressBases: state.progressBases,
        dirtyMembers: state.dirtyMembers,
        dirtyAdvisor: state.dirtyAdvisor,
        pushHistory: state.pushHistory,
      }),
      onRehydrateStorage: () => (state) => {
        // tasks store 是历史上唯一存过 token 的地方：把它提升为共享 token，
        // 顺便让 meetings / achievements 两个 store 也用上。
        if (state) {
          const t = seedSharedToken(state.ghToken);
          if (t && t !== state.ghToken) state.setToken(t);
        }
      },
    }
  )
);

// 让共享 PAT 能同步到这个 store
registerTokenStore(useTaskStore);

export function latestUpdate(t: Task): TaskUpdate | undefined {
  return t.updates[t.updates.length - 1];
}
export function latestStatus(t: Task): string {
  return latestUpdate(t)?.status ?? "未开始";
}

export type Tone = "green" | "amber" | "gray" | "red";
export function statusTone(status: string): Tone {
  if (status.includes("完成")) return "green";
  if (status.includes("挂起")) return "red";
  if (status.includes("进行") || status.includes("执行")) return "amber";
  return "gray";
}

export function todayStr(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export const STATUS_OPTIONS = ["进行中", "挂起", "已完成", "未开始"];