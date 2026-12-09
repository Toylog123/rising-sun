import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Plus, Pencil, Trash2, Users, Calendar, FlaskConical,
  Mail, Github, ExternalLink, ArrowRight, Award,
} from "lucide-react";
import { useTaskStore, latestStatus, statusTone, type Student } from "@/store/tasks";
import { calcGrade, statusToneStudent } from "@/lib/students";
import { confirmDialog } from "@/store/ui";
import StudentEditor from "@/components/StudentEditor";
import Avatar from "@/components/Avatar";

const STATUS_BG: Record<string, string> = {
  green: "bg-success-wash text-success-ink border-success-line",
  amber: "bg-warning-wash text-warning-ink border-warning-line",
  red: "bg-danger-wash text-danger-ink border-danger-line",
  gray: "bg-wash text-muted border-line",
  blue: "bg-info-wash text-info-ink border-info-line",
};

type StudentGroup = {
  key: string;
  label: string;
  members: Student[];
  former: boolean;
};

function groupStudents(students: Student[]): StudentGroup[] {
  const groups = new Map<string, StudentGroup>();
  const graduates: Student[] = [];
  const other: Student[] = [];

  for (const student of students) {
    if (student.status === "已毕业") {
      graduates.push(student);
      continue;
    }
    if (student.status === "退学") {
      other.push(student);
      continue;
    }

    const label = student.researchAreas?.find((area) => area.trim())?.trim() || "研究方向待补";
    const key = `direction-${encodeURIComponent(label)}`;
    let group = groups.get(key);
    if (!group) {
      group = { key, label, members: [], former: false };
      groups.set(key, group);
    }
    group.members.push(student);
  }

  const result = [...groups.values()];
  if (graduates.length) result.push({ key: "graduates", label: "已毕业成员", members: graduates, former: true });
  if (other.length) result.push({ key: "other", label: "其他成员", members: other, former: true });
  return result;
}

/** 首页「成员」模块：整合原成员页的完整展示与增删改交互 */
export default function MembersSection() {
  const advisor = useTaskStore((s) => s.advisor);
  const members = useTaskStore((s) => s.members);
  const tasks = useTaskStore((s) => s.tasks);
  const removeStudent = useTaskStore((s) => s.removeStudent);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<Student | null>(null);

  const sorted = useMemo(
    () =>
      [...members].sort((a, b) => {
        if (a.name === "佟亚龙") return -1;
        if (b.name === "佟亚龙") return 1;
        return a.name.localeCompare(b.name, "zh-CN");
      }),
    [members]
  );

  const teachers = sorted.filter((m) => m.role === "teacher");
  const students = sorted.filter((m) => m.role !== "teacher");
  const studentGroups = groupStudents(students);
  const total = members.length;
  const active = students.filter((m) => m.status === "在读").length;
  const alumni = students.filter((m) => m.status === "已毕业").length;

  const statOf = (name: string) => {
    const list = tasks.filter((t) => t.assignees.includes(name));
    const done = list.filter((t) => statusTone(latestStatus(t)) === "green").length;
    const active = list.filter((t) => statusTone(latestStatus(t)) === "amber").length;
    return { total: list.length, done, active };
  };

  const openAdd = () => {
    setEditing(null);
    setEditorOpen(true);
  };
  const openEdit = (s: Student) => {
    setEditing(s);
    setEditorOpen(true);
  };
  const handleRemove = async (s: Student) => {
    const ok = await confirmDialog({
      title: `移除学生「${s.name}」？`,
      description: "仅删除成员档案，不影响已存在任务。",
      confirmText: "移除",
      cancelText: "取消",
      tone: "danger",
    });
    if (!ok) return;
    removeStudent(s.name);
  };

  return (
    <section id="members" className="scroll-mt-20 border-t border-line bg-canvas">
      <div className="mx-auto max-w-5xl px-5 py-16 sm:px-8 sm:py-20">
        {/* 模块标题：直接给大标题，不再加与标题重复的小胶囊 */}
        <div className="mb-10 flex flex-col items-start gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <h2 className="section-mark font-serif text-3xl font-bold tracking-heading text-ink sm:text-4xl">我们的团队</h2>
            <p className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted" aria-label="团队人数统计">
              <span>共 <strong className="font-semibold tabular-nums text-ink">{total}</strong> 人</span>
              <span>教师 <strong className="font-semibold tabular-nums text-ink">{teachers.length}</strong></span>
              <span>在读 <strong className="font-semibold tabular-nums text-ink">{active}</strong></span>
              <span>已毕业 <strong className="font-semibold tabular-nums text-ink">{alumni}</strong></span>
            </p>
          </div>
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-sm font-medium text-white shadow-sm transition-all hover:bg-accent-deep"
          >
            <Plus size={15} />
            添加成员
          </button>
        </div>

        {sorted.length === 0 ? (
          <div className="rounded-2xl bg-paper border border-line px-6 py-16 text-center">
            <Users size={32} className="mx-auto text-faint" />
            <p className="mt-3 text-sm text-muted">还没有学生档案</p>
            <button
              onClick={openAdd}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-sm font-medium text-white"
            >
              <Plus size={15} />
              添加第一个学生
            </button>
          </div>
        ) : (
          <div className="space-y-12">
            {teachers.length > 0 && (
              <div className="team-teacher-stack">
                {(() => {
                  const honorary = teachers.filter((m) => m.name !== advisor);
                  if (honorary.length === 0) return null;
                  return (
                    <section aria-label="学术带头人">
                      <div className="space-y-5">
                        {honorary.map((t) => (
                          <article key={t.name} className="team-teacher team-teacher--lead">
                            <div className="team-teacher-identity">
                              <h3 className="team-teacher-role">学术带头人</h3>
                              <div className="flex items-center gap-3">
                                <Avatar name={t.name} src={t.avatar} size={56} />
                                <div className="min-w-0">
                                  <h4 className="break-words font-serif text-2xl font-bold text-ink sm:text-3xl">{t.name}</h4>
                                  {t.title && <p className="mt-1 text-sm text-muted">{t.title}</p>}
                                </div>
                              </div>
                            </div>
                            <div className="team-teacher-detail">
                              {t.bio && <p className="break-words text-sm leading-[1.9] text-body-strong sm:text-base">{t.bio}</p>}
                            </div>
                          </article>
                        ))}
                      </div>
                    </section>
                  );
                })()}

                {/* 指导教师（实际带学生，采用身份与研究信息分栏） */}
                {(() => {
                  const advisors = teachers.filter((m) => m.name === advisor);
                  if (advisors.length === 0) return null;
                  return (
                    <section aria-label="指导教师">
                      <div className="space-y-5">
                        {advisors.map((teacher) => (
                          <article
                            key={teacher.name}
                            className="team-teacher team-teacher--advisor"
                          >
                            <div className="team-teacher-identity">
                              <h3 className="team-teacher-role">指导教师</h3>
                              <div className="flex flex-wrap items-start justify-between gap-3">
                                <div className="flex min-w-0 items-start gap-4">
                                  <Avatar name={teacher.name} src={teacher.avatar} size={56} />
                                  <div className="min-w-0">
                                    <h4 className="break-words font-serif text-2xl font-bold text-ink">{teacher.name}</h4>
                                    {teacher.title && (
                                      <p className="mt-1 text-sm font-medium text-accent">{teacher.title}</p>
                                    )}
                                  </div>
                                </div>
                                <div className="flex shrink-0 gap-1">
                                  <button
                                    type="button"
                                    onClick={() => openEdit(teacher)}
                                    title="编辑"
                                    aria-label={`编辑${teacher.name}`}
                                    className="rounded-md p-1.5 text-muted transition-colors hover:bg-wash hover:text-accent-deep"
                                  >
                                    <Pencil size={14} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleRemove(teacher)}
                                    title="移除"
                                    aria-label={`移除${teacher.name}`}
                                    className="rounded-md p-1.5 text-muted transition-colors hover:bg-danger-wash hover:text-danger-ink"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </div>
                              </div>
                              {teacher.email && (
                                <a
                                  href={`mailto:${teacher.email}`}
                                  className="mt-4 inline-flex max-w-full min-w-0 items-center gap-1.5 text-xs text-muted transition-colors hover:text-accent-deep"
                                >
                                  <Mail size={12} className="shrink-0" aria-hidden="true" />
                                  <span className="break-all">{teacher.email}</span>
                                </a>
                              )}
                            </div>
                            <div className="team-teacher-detail">
                              {teacher.researchAreas && teacher.researchAreas.length > 0 && (
                                <div>
                                  <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-faint">
                                    <FlaskConical size={12} />
                                    研究方向
                                  </p>
                                  <ul className="flex flex-wrap gap-x-4 gap-y-1">
                                    {teacher.researchAreas.map((r) => (
                                      <li
                                        key={r}
                                        className="break-words text-sm font-medium text-accent-deep"
                                      >
                                        {r}
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              )}
                              {teacher.bio && (
                                <p className="mt-4 text-sm leading-relaxed text-ink">{teacher.bio}</p>
                              )}
                            </div>
                          </article>
                        ))}
                      </div>
                    </section>
                  );
                })()}
              </div>
            )}

            {studentGroups.length > 0 && (
              <section aria-labelledby="students-heading">
                <h3 id="students-heading" className="mb-6 flex items-center gap-3 border-b border-line-strong pb-3 font-serif text-2xl font-bold tracking-heading text-ink">
                  <Users size={18} aria-hidden="true" className="text-accent" />
                  研究生成员
                </h3>
                <div className="space-y-9">
                  {studentGroups.map(({ key, label, members, former }) => (
                    <section key={key} aria-labelledby={`cohort-${key || "unknown"}`}>
                      <header className="mb-4 flex items-baseline justify-between gap-4 border-b border-line px-3 py-3">
                        <h4 id={`cohort-${key || "unknown"}`} className="font-serif text-xl font-bold tracking-heading text-ink sm:text-2xl">{label}</h4>
                        <span className="shrink-0 text-sm tabular-nums text-muted">{members.length} 人</span>
                      </header>
                      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {members.map((student) => (
                          <StudentProfile
                            key={student.name}
                            student={student}
                            former={former}
                            stats={statOf(student.name)}
                            onEdit={() => openEdit(student)}
                            onRemove={() => handleRemove(student)}
                          />
                        ))}
                      </div>
                    </section>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}

        <p className="mt-6 text-xs text-faint">
          提示：年级根据入校时间按学年自动计算（每年 9 月起算）。任何写入都会同步到 GitHub 仓库的 <code>tasks.json</code>。
        </p>
      </div>

      <StudentEditor
        open={editorOpen}
        initial={editing}
        onClose={() => setEditorOpen(false)}
      />
    </section>
  );
}

function StudentProfile({
  student,
  former,
  stats,
  onEdit,
  onRemove,
}: {
  student: Student;
  former: boolean;
  stats: { total: number; done: number; active: number };
  onEdit: () => void;
  onRemove: () => void;
}) {
  const { name, status, enrolledAt, advisor, avatar, researchAreas, bio, degree, program, email, github, homepage } = student;
  const tone = statusToneStudent(status ?? "在读");
  const grade = enrolledAt && !former ? calcGrade(enrolledAt).label : undefined;
  const memberParam = encodeURIComponent(name);

  return (
    <article className={`team-student flex min-w-0 flex-col px-3 py-5 ${former ? "team-student--former" : ""}`}>
      <header className="flex min-w-0 items-start gap-3.5">
        <Avatar name={name} src={avatar} size={56} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h5 className="break-words font-serif text-xl font-bold leading-tight text-ink">{name}</h5>
            <span className={`rounded-tag border px-1.5 py-0.5 text-xs font-medium ${STATUS_BG[tone]}`}>{status ?? "在读"}</span>
          </div>
          <p className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs leading-5 text-muted">
            {grade && <span>{grade}</span>}
            {enrolledAt && <span className="inline-flex items-center gap-1 tabular-nums"><Calendar size={12} aria-hidden="true" />{enrolledAt} 入校</span>}
            {advisor && <span>导师 {advisor}</span>}
          </p>
        </div>
      </header>

      {researchAreas && researchAreas.length > 0 && (
        <div className="mt-4 border-l-2 border-accent/70 pl-3">
          <p className="flex items-center gap-1 text-xs font-medium text-muted"><FlaskConical size={12} aria-hidden="true" />研究方向</p>
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {researchAreas.map((area) => <li key={area} className="max-w-full break-words rounded-tag bg-accent-wash px-2 py-1 text-xs text-accent-deep">{area}</li>)}
          </ul>
        </div>
      )}

      {bio && <p className="mt-4 break-words text-sm leading-relaxed text-body-strong">{bio}</p>}

      {(email || github || homepage) && (
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted">
          {email && <a href={`mailto:${email}`} className="inline-flex min-w-0 max-w-full items-center gap-1 hover:text-accent-deep"><Mail size={12} aria-hidden="true" className="shrink-0" /><span className="break-all">{email}</span></a>}
          {github && <a href={github} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:text-accent-deep"><Github size={12} aria-hidden="true" />GitHub</a>}
          {homepage && <a href={homepage} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:text-accent-deep"><ExternalLink size={12} aria-hidden="true" />主页</a>}
        </div>
      )}

      <footer className="mt-auto pt-4">
        {(program || degree) && (
          <Link to={`/degree-requirements?student=${memberParam}`} className="mb-3 flex min-w-0 items-center justify-between gap-2 rounded-control border border-line bg-canvas/60 px-3 py-2 text-xs text-ink transition-colors hover:border-accent/40 hover:text-accent-deep">
            <span className="flex min-w-0 items-center gap-2">
              <Award size={14} aria-hidden="true" className="shrink-0 text-accent" />
              <span className="min-w-0 break-words">{degree ?? "硕士"}毕业要求 · {program ?? "集成电路科学与工程"}</span>
            </span>
            <ArrowRight size={13} aria-hidden="true" className="shrink-0 text-accent" />
          </Link>
        )}
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-line pt-3">
          <p className="flex min-w-0 flex-wrap gap-x-3 gap-y-1 tabular-nums text-xs text-muted">
            <span><strong className="text-ink">{stats.total}</strong> 项任务</span>
            <span className="text-warning-ink">进行中 {stats.active}</span>
            <span>已完成 {stats.done}</span>
          </p>
          <div className="flex min-w-0 flex-wrap items-center gap-1 sm:ml-auto">
            <Link to={`/tasks?member=${memberParam}`} className="inline-flex h-8 shrink-0 items-center gap-0.5 rounded-control px-2 text-xs font-medium text-accent-deep transition-colors hover:bg-wash">查看任务<ArrowRight size={11} aria-hidden="true" /></Link>
            <button type="button" onClick={onEdit} aria-label={`编辑${name}`} className="inline-flex h-8 items-center gap-1 rounded-control px-2 text-xs text-muted transition-colors hover:bg-wash hover:text-accent-deep"><Pencil size={13} aria-hidden="true" />编辑</button>
            <button type="button" onClick={onRemove} aria-label={`移除${name}`} className="inline-flex h-8 items-center gap-1 rounded-control px-2 text-xs text-muted transition-colors hover:bg-danger-wash hover:text-danger-ink"><Trash2 size={13} aria-hidden="true" />移除</button>
          </div>
        </div>
      </footer>
    </article>
  );
}
