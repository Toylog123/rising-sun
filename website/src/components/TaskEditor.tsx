import TaskDatePicker from "@/components/TaskDatePicker";
import { useState } from "react";
import { X, Pencil, AlertCircle, GraduationCap, Users, Sparkles, Check } from "lucide-react";
import { useTaskStore, type Task } from "@/store/tasks";
import Combobox from "./Combobox";
import { useConfirmClose } from "@/hooks/useConfirmClose";

interface TaskEditorProps {
  task: Task;
  onClose: () => void;
}

export default function TaskEditor({ task, onClose }: TaskEditorProps) {
  const updateTask = useTaskStore((s) => s.updateTask);
  const members = useTaskStore((s) => s.members);
  const tasks = useTaskStore((s) => s.tasks);
  const globalAdvisor = useTaskStore((s) => s.advisor);

  const [initial] = useState(() => ({
    title: task.title,
    advisor: task.advisor ?? globalAdvisor,
    assignees: task.assignees,
    createdAt: task.createdAt,
  }));
  const [title, setTitle] = useState(initial.title);
  const [advisor, setAdvisor] = useState(initial.advisor);
  const [assignees, setAssignees] = useState(initial.assignees);
  const [pendingPick, setPendingPick] = useState("");
  const [createdAt, setCreatedAt] = useState(initial.createdAt);
  const [error, setError] = useState("");

  const assigneesChanged = assignees.length !== initial.assignees.length ||
    assignees.some((name, index) => name !== initial.assignees[index]);
  const dirty = title.trim() !== initial.title || advisor.trim() !== initial.advisor ||
    createdAt !== initial.createdAt || assigneesChanged;

  const { requestClose, onBackdropMouseDown } = useConfirmClose({
    open: true,
    dirty,
    onClose,
    message: "任务信息还没保存，关闭后需要重新修改。",
  });

  const faculty = [...new Set([
    advisor,
    globalAdvisor,
    ...members.filter((member) => member.role === "teacher").map((member) => member.name),
  ])].filter(Boolean);
  const studentNames = Array.from(
    new Set([...members.filter((m) => m.role !== "teacher").map((m) => m.name), ...tasks.flatMap((t) => t.assignees)])
  ).filter((n) => n !== advisor && n !== "多人任务");
  const common = ["多人任务"];

  const remainingStudents = studentNames.filter((n) => !assignees.includes(n));
  const remainingCommon = common.filter((n) => !assignees.includes(n));

  const addAssignee = (name: string) => {
    const trimmed = name.trim();
    if (!trimmed || assignees.includes(trimmed)) return;
    setAssignees([...assignees, trimmed]);
    setPendingPick("");
  };
  const removeAssignee = (name: string) => {
    setAssignees(assignees.filter((a) => a !== name));
  };

  const submit = () => {
    if (!title.trim()) {
      setError("请填写任务标题");
      return;
    }
    if (assignees.length === 0) {
      setError("请至少选择一位成员");
      return;
    }
    if (!createdAt) {
      setError("请选择任务创建时间");
      return;
    }

    if (dirty) {
      const patch: Partial<Pick<Task, "title" | "assignees" | "advisor" | "createdAt">> = {};
      if (title.trim() !== initial.title) patch.title = title.trim();
      if (assigneesChanged) patch.assignees = assignees;
      if (advisor.trim() !== initial.advisor) patch.advisor = advisor.trim() || undefined;
      if (createdAt !== initial.createdAt) patch.createdAt = createdAt;
      updateTask(task.id, patch);
    }
    onClose();
  };

  const field =
    "w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink placeholder-faint outline-none transition-all focus:border-accent/40 focus:ring-2 focus:ring-accent/10";
  const label = "block text-sm font-medium text-ink mb-1.5";

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
      onMouseDown={onBackdropMouseDown}
    >
      <div
        className="relative w-full max-w-2xl rounded-2xl bg-paper border border-line shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-wash">
          <div className="flex items-center gap-2">
            <div className="flex items-center justify-center h-7 w-7 rounded-lg bg-accent-solid text-white">
              <Pencil size={14} />
            </div>
            <h2 className="font-serif text-lg font-bold text-ink">编辑任务</h2>
          </div>
          <button onClick={requestClose} className="text-faint hover:text-ink">
            <X size={18} />
          </button>
        </div>

        <div className="px-6 py-5 space-y-4">
          <div>
            <label className={label}>任务标题</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="例如：修改论文 / 构思课题方向"
              className={field}
              autoFocus
            />
          </div>

          <div>
            <label className={label}>
              <span className="inline-flex items-center gap-1.5">
                <GraduationCap size={14} className="text-accent" />
                指导老师
              </span>
            </label>
            <Combobox
              value={advisor}
              onChange={setAdvisor}
              placeholder="选择或输入老师姓名"
              groups={[{ label: "🎓 指导老师", icon: <Sparkles size={11} />, options: faculty }]}
              allowCustom
            />
          </div>

          <div>
            <label className={label}>
              <span className="inline-flex items-center gap-1.5">
                <Users size={14} className="text-accent" />
                成员
                <span className="ml-1 text-xs font-normal text-faint">（{assignees.length} 位）</span>
              </span>
            </label>

            {assignees.length > 0 && (
              <div className="mb-2 flex flex-wrap gap-1.5 rounded-xl bg-paper border border-line p-2.5">
                {assignees.map((a) => (
                  <span
                    key={a}
                    className="inline-flex items-center gap-1 rounded-full bg-accent/10 border border-accent/20 px-2.5 py-1 text-sm font-medium text-accent"
                  >
                    <Check size={12} />
                    {a}
                    <button
                      type="button"
                      onClick={() => removeAssignee(a)}
                      className="ml-1 -mr-1 rounded-full p-0.5 hover:bg-accent/20 transition-colors"
                      title="移除"
                    >
                      <X size={12} />
                    </button>
                  </span>
                ))}
              </div>
            )}

            <Combobox
              value={pendingPick}
              onChange={setPendingPick}
              onSelect={addAssignee}
              placeholder="点击 ▼ 查看候选，或输入名字添加"
              groups={[
                ...(remainingStudents.length > 0
                  ? [{ label: "👥 组员", icon: <Users size={11} />, options: remainingStudents }]
                  : []),
                ...(remainingCommon.length > 0 ? [{ label: "📌 其他", options: remainingCommon }] : []),
              ]}
              allowCustom
            />
          </div>

          <div>
            <label htmlFor="task-edit-created-at" className={label}>创建时间</label>
            <TaskDatePicker id="task-edit-created-at" label="创建时间" value={createdAt} onChange={setCreatedAt} className="w-full px-3.5 py-2.5" />
          </div>

          {error && (
            <div className="rounded-xl border border-danger-line bg-danger-wash p-3 text-sm text-danger-ink">
              <div className="flex items-center gap-2">
                <AlertCircle size={15} />
                <span>{error}</span>
              </div>
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t border-wash bg-paper flex items-center gap-2">
          <button
            onClick={requestClose}
            className="rounded-xl px-4 py-2 text-sm text-muted hover:bg-wash transition-colors"
          >
            取消
          </button>
          <button
            onClick={submit}
            className="ml-auto rounded-xl bg-accent-solid px-4 py-2 text-sm font-medium text-white shadow-sm transition-all hover:bg-accent-solid-deep"
          >
            保存
          </button>
        </div>
      </div>
    </div>
  );
}