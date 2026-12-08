import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Plus, Pencil, Trash2, Users, Calendar, FlaskConical, GraduationCap,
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

function groupStudents(students: Student[]) {
  const byYear = new Map<string, Student[]>();
  const graduates: Student[] = [];
  const otherStudents: Student[] = [];

  for (const student of students) {
    if (student.status === "已毕业") {
      graduates.push(student);
    } else if (student.status === "退学") {
      otherStudents.push(student);
    } else {
      const year = student.enrolledAt?.match(/^(\d{4})-(?:0[1-9]|1[0-2])$/)?.[1] ?? "";
      const cohort = byYear.get(year);
      if (cohort) cohort.push(student);
      else byYear.set(year, [student]);
    }
  }

  const groups = [...byYear.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([year, members]) => ({
      key: year,
      label: year ? `${year} 年入学` : "入校时间未登记",
      members,
      former: false,
    }));

  if (graduates.length) {
    groups.push({ key: "graduates", label: "已毕业成员", members: graduates, former: true });
  }
  if (otherStudents.length) {
    groups.push({ key: "other", label: "其他成员", members: otherStudents, former: true });
  }
  return groups;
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
    <section id="members" className="scroll-mt-20 border-t border-line bg-paper">
      <div className="mx-auto max-w-5xl px-5 py-16 sm:px-8 sm:py-20">
        {/* 模块标题：直接给大标题，不再加与标题重复的小胶囊 */}
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="section-mark font-serif text-3xl font-bold tracking-heading text-ink sm:text-4xl">我们的团队</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              共 {total} 人 · 教师 {teachers.length} · 在读 {active} · 已毕业 {alumni}
            </p>
          </div>
          <button
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-sm font-medium text-white shadow-sm transition-all hover:bg-accent-deep"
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
            {/* 学术带头人（正式介绍：突出资历与团队引领，不当实际指导教师，不显示邮箱/方向/编辑） */}
            {(() => {
              const honorary = teachers.filter((m) => m.name !== advisor);
              if (honorary.length === 0) return null;
              return (
                <section>
                  <h3 className="mb-4 flex items-center gap-3 border-b border-ink/80 pb-3 font-serif text-2xl font-bold tracking-heading text-ink">
                    <GraduationCap size={18} className="text-accent" />
                    学术带头人
                  </h3>
                  <div className="space-y-4">
                    {honorary.map((t) => (
                      <article
                        key={t.name}
                        className="rounded-card border border-line border-l-4 border-l-accent bg-gradient-to-r from-accent-wash via-paper to-paper p-5 sm:p-7"
                      >
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                          <Avatar name={t.name} src={t.avatar} size={64} />
                          <h4 className="font-serif text-2xl font-bold text-ink sm:text-3xl">{t.name}</h4>
                          {t.title && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-accent/10 border border-accent/20 text-xs font-medium text-accent">
                              {t.title}
                            </span>
                          )}
                        </div>
                        {t.bio && (
                          <p className="mt-4 max-w-3xl text-sm leading-[1.85] text-body-strong">
                            {t.bio}
                          </p>
                        )}
                      </article>
                    ))}
                  </div>
                </section>
              );
            })()}

            {/* 指导教师（实际带学生，完整卡片） */}
            {(() => {
              const advisors = teachers.filter((m) => m.name === advisor);
              if (advisors.length === 0) return null;
              return (
                <section>
                  <h3 className="mb-4 flex items-center gap-3 border-b border-ink/80 pb-3 font-serif text-2xl font-bold tracking-heading text-ink">
                    <GraduationCap size={18} className="text-accent" />
                    指导教师
                  </h3>
                  <div className="space-y-4">
                    {advisors.map((teacher) => (
                      <article
                        key={teacher.name}
                        className="rounded-card border border-line-strong bg-paper p-5 shadow-sm sm:p-6"
                      >
                        <div className="flex items-start justify-between gap-3 flex-wrap mb-3">
                          <div className="flex items-center gap-3 flex-wrap">
                            <Avatar name={teacher.name} src={teacher.avatar} size={52} />
                            <h4 className="font-serif text-xl font-bold text-ink">
                              {teacher.name}
                            </h4>
                            {teacher.title && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-accent/10 border border-accent/20 text-xs font-medium text-accent">
                                {teacher.title}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => openEdit(teacher)}
                              title="编辑"
                              className="p-1.5 rounded-md text-muted hover:text-accent hover:bg-paper transition-colors"
                            >
                              <Pencil size={14} />
                            </button>
                            <button
                              onClick={() => handleRemove(teacher)}
                              title="移除"
                              className="p-1.5 rounded-md text-muted hover:text-danger-ink hover:bg-danger-wash transition-colors"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>

                        {teacher.researchAreas && teacher.researchAreas.length > 0 && (
                          <div className="mt-3">
                            <p className="flex items-center gap-1 text-xs font-semibold text-faint mb-1.5">
                              <FlaskConical size={12} />
                              研究方向
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                              {teacher.researchAreas.map((r) => (
                                <span
                                  key={r}
                                  className="inline-flex items-center px-2 py-0.5 rounded-md bg-accent/10 border border-accent/20 text-xs text-accent"
                                >
                                  {r}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                        {teacher.bio && (
                          <p className="mt-3 text-sm text-ink leading-relaxed">
                            {teacher.bio}
                          </p>
                        )}

                        {teacher.email && (
                          <div className="mt-3">
                            <a
                              href={`mailto:${teacher.email}`}
                              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-muted bg-paper hover:bg-wash transition-colors"
                            >
                              <Mail size={12} /> {teacher.email}
                            </a>
                          </div>
                        )}
                      </article>
                    ))}
                  </div>
                </section>
              );
            })()}

            {studentGroups.length > 0 && (
              <section>
                <h3 className="mb-5 flex items-center gap-3 border-b border-ink/80 pb-3 font-serif text-2xl font-bold tracking-heading text-ink">
                  <Users size={18} aria-hidden="true" className="text-accent" />
                  研究生成员
                </h3>
                <div className="space-y-7">
                  {studentGroups.map(({ key, label, members, former }) => (
                    <section key={key} className="rounded-card border border-line-strong bg-wash/30 p-3 sm:p-4">
                      <div className="mb-3 flex items-baseline justify-between gap-3 border-b border-line-strong px-1 pb-2 sm:mb-4">
                        <h4 className="font-serif text-lg font-bold text-ink sm:text-xl">{label}</h4>
                        <span className="shrink-0 text-xs tabular-nums text-muted">{members.length} 人</span>
                      </div>
                      <div className="grid gap-3 md:grid-cols-2 md:gap-4">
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
    <article
      className={`flex min-w-0 flex-col rounded-control border bg-paper p-4 sm:p-5 ${
        former ? "border-line" : "border-line-strong border-t-2 border-t-accent/65 shadow-sm"
      }`}
    >
      <header className="flex flex-wrap items-start gap-3">
        <Avatar name={name} src={avatar} size={52} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h5 className="break-words font-serif text-xl font-bold leading-tight text-ink">{name}</h5>
            <span className={`rounded-tag border px-1.5 py-0.5 text-xs font-medium ${STATUS_BG[tone]}`}>
              {status ?? "在读"}
            </span>
          </div>
          <div className="mt-1 flex flex-wrap gap-x-2 gap-y-1 text-xs leading-5 text-muted">
            {grade && <span>{grade}</span>}
            {enrolledAt && (
              <span className="inline-flex items-center gap-1">
                <Calendar size={12} aria-hidden="true" />
                {enrolledAt} 入校
              </span>
            )}
            {advisor && <span>导师 {advisor}</span>}
          </div>
        </div>
        <div className="ml-auto flex shrink-0 gap-0.5">
          <button type="button" onClick={onEdit} title="编辑" aria-label={`编辑${name}`} className="icon-btn h-8 w-8">
            <Pencil size={14} />
          </button>
          <button
            type="button"
            onClick={onRemove}
            title="移除"
            aria-label={`移除${name}`}
            className="icon-btn h-8 w-8 hover:bg-danger-wash hover:text-danger-ink"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </header>

      {researchAreas && researchAreas.length > 0 && (
        <div className="mt-4 flex flex-wrap items-baseline gap-1.5 border-t border-line pt-3">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-muted">
            <FlaskConical size={12} aria-hidden="true" /> 研究方向
          </span>
          {researchAreas.map((area) => (
            <span key={area} className="max-w-full break-words rounded-tag bg-accent-wash px-2 py-1 text-xs text-accent-deep">
              {area}
            </span>
          ))}
        </div>
      )}

      {bio && <p className="mt-3 break-words text-sm leading-relaxed text-body-strong">{bio}</p>}

      {(email || github || homepage) && (
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
          {email && (
            <a href={`mailto:${email}`} className="inline-flex min-w-0 max-w-full items-center gap-1 hover:text-accent-deep">
              <Mail size={12} aria-hidden="true" className="shrink-0" /> <span className="break-all">{email}</span>
            </a>
          )}
          {github && (
            <a href={github} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:text-accent-deep">
              <Github size={12} aria-hidden="true" /> GitHub
            </a>
          )}
          {homepage && (
            <a href={homepage} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:text-accent-deep">
              <ExternalLink size={12} aria-hidden="true" /> 主页
            </a>
          )}
        </div>
      )}

      <div className="mt-auto pt-4">
        {(program || degree) && (
          <Link
            to={`/degree-requirements?student=${memberParam}`}
            className="mb-3 flex min-w-0 items-center justify-between gap-2 rounded-control border border-line bg-canvas/60 px-3 py-2 text-xs text-ink transition-colors hover:border-accent/40 hover:text-accent-deep"
          >
            <span className="flex min-w-0 items-center gap-2">
              <Award size={14} aria-hidden="true" className="shrink-0 text-accent" />
              <span>{degree ?? "硕士"}毕业要求 · {program ?? "集成电路科学与工程"}</span>
            </span>
            <ArrowRight size={13} aria-hidden="true" className="shrink-0 text-accent" />
          </Link>
        )}
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-2 border-t border-line pt-3">
          <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs tabular-nums text-muted">
            <span><strong className="text-ink">{stats.total}</strong> 项任务</span>
            <span className="text-warning-ink">进行中 {stats.active}</span>
            <span>已完成 {stats.done}</span>
          </div>
          <Link
            to={`/tasks?member=${memberParam}`}
            className="inline-flex shrink-0 items-center gap-0.5 text-xs text-accent-deep hover:underline"
          >
            查看任务 <ArrowRight size={11} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
