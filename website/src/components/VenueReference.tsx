import { useMemo, useState } from "react";
import { ArrowUpRight, ChevronDown, Search, SlidersHorizontal, X } from "lucide-react";
import DegreeProgramSelect from "@/components/DegreeProgramSelect";
import { venueGuides } from "@/data/degreeRequirements";
import { FIELD_TAGS, VENUE_SOURCES, type FieldTag, type VenueKind } from "@/data/venueCatalog";
import { GRADE_ORDER, type GradeId, type GradedVenue, type ProgramMeta } from "@/data/venueGrades";
import { CLASSIFICATIONS, filterVenues, referenceVenues, venueIdentity, type Classification } from "@/lib/venueSearch";

const PAGE_SIZE = 20;
const sourceLinks = new Map(VENUE_SOURCES.map((source) => [source.id, source]));
const currentCcf = "https://www.ccf.org.cn/Academic_Evaluation/By_category/";

function Identifier({ value, children }: { value?: string; children: string }) {
  return value ? <span>{children} {value}</span> : null;
}

function ruleEvidence(row: GradedVenue, grade: GradeId, program: ProgramMeta): string | undefined {
  if (program.id === "dz") return undefined;
  if (grade === "一类目录") return "学院附件逐名列出的刊物";
  if (program.id !== "ice") {
    return venueGuides.find(({ id }) => id === program.id)?.levelMap
      .flatMap((section) => section.rows).find((rule) => rule.name === grade)?.note;
  }

  const cie = row.cieRank === 1 ? "中国电子学会推荐 I 类" : "中国电子学会推荐 II 类";
  switch (grade) {
    case "A-1": return "CCF 国际目录 A 类";
    case "A-2":
    case "B-3": return `中科院大类 ${row.cas}`;
    case "A-3": return cie;
    case "A-4": return "校标单列的 IEEE NSREC";
    case "B-1": {
      return [
        (row.ccf === "A" || row.ccf === "B") && `CCF 国际目录 ${row.ccf} 类`,
        row.ccfTj === "T1" && "CCF 计算领域期刊 T1",
      ].filter(Boolean).join(" · ");
    }
    case "B-2": {
      return [
        (row.cieRank === 1 || row.cieRank === 2) && cie,
        row.csee === "T1" && "中国电子学会期刊 T1 目录快照，申请时复核适用版本",
      ].filter(Boolean).join(" · ");
    }
    case "基本目录":
      return [row.sciSource && "SCI 来源", row.cscdCore && "CSCD 核心"].filter(Boolean).join(" · ");
    default: return undefined;
  }
}

function GradeBasis({ row, program }: { row: GradedVenue; program: ProgramMeta }) {
  const { ccf, cas, casTop, ccfTj, csee, cieRank, evidence } = row;
  const newerCcf = program.id === "ice" || evidence?.some((line) => line.startsWith("CCF "));
  const rawRanks = [
    { id: "ccf", value: ccf && `${ccf} 类${row.ccfDomain ? ` · ${row.ccfDomain}` : ""}`, version: newerCcf ? "2026 年第七版" : "学科旧版快照" },
    { id: "cas", value: cas && `${cas}${casTop ? " Top" : ""}${row.casMajor ? ` · ${row.casMajor}` : ""}`, version: "2025 年 · 大类" },
    { id: "ccftj", value: ccfTj, version: "2025 年" },
    { id: "csee", value: csee, version: "按分表核对" },
    { id: "cie-meetings", value: cieRank && `${["I", "II", "III"][cieRank - 1]} 类`, version: "2022 年试行" },
  ].flatMap(({ id, value, version }) => {
    const source = sourceLinks.get(id);
    if (!value || !source) return [];
    const url = id === "ccf" && !newerCcf ? currentCcf : source.url;
    return [{ id, label: id === "ccf" ? "CCF 国际目录" : source.label, value, version, url }];
  });

  return (
    <div className="border-t border-line bg-canvas p-3 sm:p-4 lg:p-5">
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-4">
        <section className="min-w-0 rounded-control border border-line bg-paper p-4 sm:p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h3 className="font-serif text-base font-semibold text-ink">{program.id === "dz" ? "学科参考分级" : "学科认定依据"}</h3>
            {program.id === "ice" && <p className="text-xs text-muted">2025 版校标第 217–218 页</p>}
          </div>
          {row.grade ? (
            <dl className="mt-3 divide-y divide-line">
              {row.matches.filter(Boolean).map((grade) => (
                <div key={grade} className="grid gap-x-4 gap-y-1 py-2.5 first:pt-0 last:pb-0 sm:grid-cols-[88px_minmax(0,1fr)]">
                  <dt className="font-semibold text-ink">{grade}</dt>
                  {ruleEvidence(row, grade, program) && <dd className="leading-relaxed text-muted">{ruleEvidence(row, grade, program)}</dd>}
                </div>
              ))}
            </dl>
          ) : <p className="mt-3 leading-relaxed text-muted">当前学科认定待核。</p>}
          {row.note && <p className="mt-4 border-t border-line pt-3 text-xs leading-relaxed text-muted">{row.note}</p>}
          {!!evidence?.length && (
            <div className="mt-4 border-t border-line pt-3">
              <h4 className="text-xs font-semibold text-body-strong">目录原表条目</h4>
              <ul aria-label="目录原表条目" className="mt-2 space-y-1.5 text-xs leading-relaxed text-muted">
                {evidence.map((line) => <li key={line}>{line}</li>)}
              </ul>
            </div>
          )}
        </section>

        <section className="min-w-0 rounded-control border border-line bg-paper p-4 sm:p-5">
          <h3 className="font-serif text-base font-semibold text-ink">外部目录等级</h3>
          {rawRanks.length > 0 ? (
            <dl className="mt-3 divide-y divide-line">
              {rawRanks.map(({ id, label, value, version, url }) => (
                <div key={id} className="grid gap-x-4 gap-y-1 py-2.5 first:pt-0 last:pb-0 sm:grid-cols-[minmax(0,1fr)_auto]">
                  <dt className="min-w-0 text-xs text-muted">
                    <a className="inline-flex items-center gap-1 text-accent hover:underline" href={url} target="_blank" rel="noreferrer">
                      {label} <ArrowUpRight aria-hidden="true" size={12} />
                    </a>
                  </dt>
                  <dd className="min-w-0 text-sm font-semibold text-body-strong sm:text-right">
                    {value}
                    <span className="mt-0.5 block text-xs font-normal text-muted">{version}</span>
                  </dd>
                </div>
              ))}
            </dl>
          ) : <p className="mt-3 leading-relaxed text-muted">暂无外部目录等级。</p>}
          <div className="mt-4 border-t border-line pt-3">
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
              <Identifier value={row.issn}>ISSN</Identifier>
              <Identifier value={row.cnNo}>CN</Identifier>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-muted">
              <span className="font-medium text-body-strong">研究方向</span> {row.fields.join(" · ")}
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}

function VenueRow({ row, program }: { row: GradedVenue; program: ProgramMeta }) {
  return (
    <details className="group bg-paper">
      <summary className="grid cursor-pointer list-none grid-cols-[minmax(0,1fr)_20px] items-start gap-x-3 gap-y-3 px-4 py-4 hover:bg-wash/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-line [&::-webkit-details-marker]:hidden sm:px-5 lg:grid-cols-[minmax(0,1fr)_220px_20px] lg:gap-x-8">
        <span className="col-start-1 row-start-1 grid min-w-0 gap-y-1.5 lg:grid-cols-[minmax(120px,190px)_minmax(0,1fr)] lg:gap-x-6">
          <span className="min-w-0">
            <span className="block break-words font-serif text-lg font-semibold leading-snug text-ink">{row.abbr}</span>
            <span className="mt-1 block text-xs text-muted">{row.kind}</span>
          </span>
          {row.abbr !== row.name && (
            <span className="min-w-0 break-words text-sm leading-relaxed text-body-strong lg:pt-0.5">{row.name}</span>
          )}
        </span>
        <span className="col-start-1 row-start-2 flex min-w-0 flex-col items-start gap-1.5 lg:col-start-2 lg:row-start-1 lg:border-l lg:border-line lg:pl-6">
          <span className="text-[11px] font-medium text-muted lg:hidden">{program.id === "dz" ? "参考分级" : "学科认定"}</span>
          <span className={`rounded-tag px-2 py-0.5 font-semibold ${row.grade ? "bg-accent-wash text-accent-deep" : "bg-wash text-muted"}`}>
            {row.grade || "认定待核"}
          </span>
          {row.matches.length > 1 && <span className="text-xs text-muted">另有 {row.matches.length - 1} 条匹配</span>}
        </span>
        <ChevronDown aria-hidden="true" size={18} className="col-start-2 row-start-1 mt-1 justify-self-end text-muted transition-transform group-open:rotate-180 lg:col-start-3" />
      </summary>
      <GradeBasis row={row} program={program} />
    </details>
  );
}

export default function VenueReference({ program, query, onProgram, onQuery }: {
  program: ProgramMeta;
  query: string;
  onProgram: (id: string) => void;
  onQuery: (value: string) => void;
}) {
  const [kind, setKind] = useState<VenueKind | "">("");
  const [grade, setGrade] = useState<GradeId | "all" | "pending">("all");
  const [field, setField] = useState<FieldTag | "">("");
  const [classification, setClassification] = useState<Classification | "">("");
  const [rank, setRank] = useState("");
  const [limit, setLimit] = useState(PAGE_SIZE);
  const rows = useMemo(() => referenceVenues(program.program), [program.program]);
  const gradeOptions = useMemo(
    () => GRADE_ORDER.filter((option) => rows.some((row) => row.matches.includes(option))),
    [rows],
  );
  const results = useMemo(() => filterVenues(rows, {
    query, kind: kind || undefined, field: field || undefined,
    grade: grade === "all" ? undefined : grade === "pending" ? "" : grade,
    classification: classification || undefined, rank,
  }), [rows, query, kind, field, grade, classification, rank]);
  const activeFilters = Boolean(kind || field || classification || grade !== "all");
  const knownWithoutFilters = !results.length && activeFilters && filterVenues(rows, { query }).length > 0;

  const reset = () => {
    setKind(""); setField(""); setGrade("all"); setClassification(""); setRank(""); setLimit(PAGE_SIZE);
  };

  return (
    <section aria-labelledby="venue-heading" className="space-y-6">
      <h2 id="venue-heading" className="font-serif text-3xl font-semibold tracking-tight text-ink">刊会等级</h2>
      <div className="overflow-hidden rounded-card border border-line border-t-4 border-t-accent bg-paper">
        <div className="border-b border-line bg-accent-wash/35 px-4 py-5 sm:px-6 sm:py-6">
          <label htmlFor="venue-search" className="mb-2 block font-serif text-lg font-semibold text-ink">搜索刊会</label>
          <span className="relative block">
            <Search aria-hidden="true" size={20} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
            <input id="venue-search" type="search" value={query} onChange={(event) => { onQuery(event.target.value); setLimit(PAGE_SIZE); }}
              placeholder="简称、全称或 ISSN，如 TCAD" className="field w-full py-3 pl-11 pr-11 text-base" />
            {query && (
              <button type="button" aria-label="清除搜索" className="icon-btn absolute right-2 top-1/2 -translate-y-1/2"
                onClick={() => { onQuery(""); setLimit(PAGE_SIZE); }}>
                <X size={15} />
              </button>
            )}
          </span>
        </div>
        <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 sm:px-6">
          <DegreeProgramSelect program={program} onChange={(id) => { setGrade("all"); setLimit(PAGE_SIZE); onProgram(id); }} />
          <label className="block min-w-0">
            <span className="mb-1.5 block text-xs font-medium text-body-strong">类型</span>
            <select className="field w-full" value={kind} onChange={(event) => { setKind(event.target.value as VenueKind | ""); setLimit(PAGE_SIZE); }}>
              <option value="">期刊与会议</option>
              <option>期刊</option>
              <option>会议</option>
            </select>
          </label>
        </div>
        <details className="group border-t border-line">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 hover:bg-wash/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-line [&::-webkit-details-marker]:hidden sm:px-6">
            <span className="flex items-center gap-2 text-sm font-medium text-body-strong">
              <SlidersHorizontal aria-hidden="true" size={15} className="text-accent" /> 更多筛选
            </span>
            <ChevronDown aria-hidden="true" size={16} className="text-muted transition-transform group-open:rotate-180" />
          </summary>
          <div className="border-t border-line bg-wash/30 px-4 py-4 sm:px-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <label className="block min-w-0 text-xs font-medium text-body-strong">
                研究方向
                <select className="field mt-1.5 w-full" value={field} onChange={(event) => { setField(event.target.value as FieldTag | ""); setLimit(PAGE_SIZE); }}>
                  <option value="">不限</option>
                  {FIELD_TAGS.map((option) => <option key={option}>{option}</option>)}
                </select>
              </label>
              <label className="block min-w-0 text-xs font-medium text-body-strong">
                {program.id === "dz" ? "参考分级" : "学科认定档位"}
                <select className="field mt-1.5 w-full" value={grade} onChange={(event) => { setGrade(event.target.value as typeof grade); setLimit(PAGE_SIZE); }}>
                  <option value="all">不限</option>
                  {gradeOptions.map((option) => <option key={option}>{option}</option>)}
                  <option value="pending">认定待核</option>
                </select>
              </label>
              <label className="block min-w-0 text-xs font-medium text-body-strong">
                外部目录
                <select className="field mt-1.5 w-full" value={classification}
                  onChange={(event) => { setClassification(event.target.value as typeof classification); setRank(""); setLimit(PAGE_SIZE); }}>
                  <option value="">不限</option>
                  {Object.entries(CLASSIFICATIONS).map(([id, item]) => <option key={id} value={id}>{item.label}</option>)}
                </select>
              </label>
              <label className="block min-w-0 text-xs font-medium text-body-strong">
                外部等级
                <select className="field mt-1.5 w-full disabled:opacity-60" value={rank} disabled={!classification}
                  onChange={(event) => { setRank(event.target.value); setLimit(PAGE_SIZE); }}>
                  <option value="">不限</option>
                  {classification && CLASSIFICATIONS[classification].ranks.map((option) => <option key={option}>{option}</option>)}
                </select>
              </label>
            </div>
          </div>
        </details>
        {program.id === "dz" && (
          <p className="border-t border-line bg-wash/60 px-4 py-3 text-xs leading-relaxed text-warning-ink sm:px-6">
            电子信息显示参考分级。正式认定以所属学院目录为准。
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-end justify-between gap-3 border-t-4 border-t-accent px-1 pt-5">
        <p aria-live="polite" className="text-xs text-muted">
          <span className="font-serif text-2xl font-semibold text-ink">{results.length}</span>
          <span className="ml-1.5">条结果</span>
          {results.length > limit && <span> · 显示前 {limit} 条</span>}
        </p>
        {activeFilters && (
          <button type="button" onClick={reset} className="inline-flex min-h-10 items-center gap-1.5 rounded-control border border-accent-line bg-accent-wash/40 px-3 text-xs font-medium text-accent-deep hover:bg-accent-wash">
            <X aria-hidden="true" size={13} /> 清除筛选
          </button>
        )}
      </div>
      {results.length ? (
        <div className="overflow-hidden rounded-card border border-line bg-paper">
          <div aria-hidden="true" className="hidden border-b border-line bg-wash/55 px-5 py-2.5 text-xs font-medium text-muted lg:grid lg:grid-cols-[minmax(0,1fr)_220px_20px] lg:gap-x-8">
            <span>简称 / 全称</span>
            <span className="border-l border-line pl-6">{program.id === "dz" ? "参考分级" : "学科认定"}</span>
            <span />
          </div>
          <div className="divide-y divide-line">
            {results.slice(0, limit).map((row) => <VenueRow key={venueIdentity(row)} row={row} program={program} />)}
          </div>
        </div>
      ) : (
        <div className="rounded-card border border-line bg-paper px-5 py-12 text-center">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-accent-wash text-accent">
            <Search aria-hidden="true" size={20} />
          </span>
          <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-body-strong">
            {knownWithoutFilters ? "目录里有匹配刊会，请放宽筛选条件。" : "本站目录未找到匹配刊会。可试全称、常用简称或 ISSN。"}
          </p>
        </div>
      )}
      {results.length > limit && (
        <div className="flex justify-center">
          <button type="button" className="btn-secondary px-6" onClick={() => setLimit(limit + PAGE_SIZE)}>
            再显示 {Math.min(PAGE_SIZE, results.length - limit)} 条
          </button>
        </div>
      )}
      <details className="group mt-8 overflow-hidden rounded-card border border-line-strong bg-canvas">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 bg-wash/35 px-4 py-4 hover:bg-wash/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-line [&::-webkit-details-marker]:hidden sm:px-5">
          <span className="font-serif text-base font-semibold text-ink">目录来源</span>
          <ChevronDown aria-hidden="true" size={16} className="text-muted transition-transform group-open:rotate-180" />
        </summary>
        <ul className="grid gap-3 border-t border-line p-4 sm:grid-cols-2 sm:p-5">
          {VENUE_SOURCES.map((source) => (
            <li key={source.id} className="rounded-control border border-line bg-wash/30 p-3.5">
              <a href={source.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 break-words font-semibold text-accent hover:underline">
                {source.label} <ArrowUpRight aria-hidden="true" size={12} />
              </a>
              <p className="mt-1.5 text-xs leading-relaxed text-muted">{source.detail}</p>
            </li>
          ))}
        </ul>
      </details>
    </section>
  );
}
