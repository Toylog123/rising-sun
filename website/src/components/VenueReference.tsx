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
    <div className="space-y-4 border-t border-line bg-wash/35 px-4 py-4 text-sm sm:px-5">
      <div>
        <h3 className="font-semibold text-ink">{program.id === "dz" ? "学科参考分级" : "学科认定依据"}</h3>
        {row.grade ? (
          <dl className="mt-2 space-y-1.5">
            {row.matches.filter(Boolean).map((grade) => (
              <div key={grade} className="flex flex-wrap items-baseline gap-x-2 text-sm">
                <dt className="min-w-12 font-semibold text-ink">{grade}</dt>
                {ruleEvidence(row, grade, program) && <dd className="text-muted">{ruleEvidence(row, grade, program)}</dd>}
              </div>
            ))}
          </dl>
        ) : <p className="mt-1 text-muted">当前学科认定待核。</p>}
        {program.id === "ice" && <p className="mt-2 text-xs text-muted">2025 版校标第 217–218 页</p>}
      </div>
      {rawRanks.length > 0 && (
        <dl className="grid gap-2.5 sm:grid-cols-2">
          {rawRanks.map(({ id, label, value, version, url }) => (
            <div key={id} className="space-y-0.5">
              <dt className="text-xs text-muted">
                <a className="inline text-accent hover:underline" href={url} target="_blank" rel="noreferrer">
                  {label} <ArrowUpRight aria-hidden="true" size={12} className="inline" />
                </a>
              </dt>
              <dd className="text-body-strong">{value} <span className="text-xs text-muted">· {version}</span></dd>
            </div>
          ))}
        </dl>
      )}
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
        <Identifier value={row.issn}>ISSN</Identifier>
        <Identifier value={row.cnNo}>CN</Identifier>
        <span>{row.fields.join(" · ")}</span>
      </div>
      {row.note && <p className="text-xs leading-relaxed text-muted">{row.note}</p>}
      {!!evidence?.length && (
        <ul aria-label="目录原表条目" className="space-y-1 text-xs leading-relaxed text-muted">
          {evidence.map((line) => <li key={line}>{line}</li>)}
        </ul>
      )}
    </div>
  );
}

function VenueRow({ row, program }: { row: GradedVenue; program: ProgramMeta }) {
  return (
    <details className="group">
      <summary className="grid cursor-pointer list-none grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 px-4 py-3.5 hover:bg-wash/40 [&::-webkit-details-marker]:hidden sm:grid-cols-[minmax(0,1fr)_minmax(125px,auto)_16px] sm:gap-5 sm:px-5">
        <span className="min-w-0">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="break-words font-semibold text-ink">{row.abbr}</span>
            <span className="text-xs text-muted">{row.kind}</span>
          </span>
          {row.abbr !== row.name && <span className="mt-1 block break-words text-xs leading-relaxed text-muted">{row.name}</span>}
        </span>
        <span className="row-start-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:col-start-2 sm:row-start-1 sm:justify-end">
          <span className={`rounded-tag px-2 py-0.5 font-semibold ${row.grade ? "bg-accent-wash text-accent-deep" : "bg-wash text-muted"}`}>
            {row.grade || "认定待核"}
          </span>
          {row.matches.length > 1 && <span className="whitespace-nowrap text-muted">另有 {row.matches.length - 1} 条匹配</span>}
        </span>
        <ChevronDown aria-hidden="true" size={16} className="col-start-2 row-start-1 text-muted transition-transform group-open:rotate-180 sm:col-start-3" />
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
    <section aria-labelledby="venue-heading" className="space-y-5">
      <h2 id="venue-heading" className="font-serif text-2xl font-semibold text-ink">刊会等级</h2>
      <div className="rounded-card border border-line bg-paper p-4 sm:p-5">
        <div className="grid grid-cols-[minmax(0,1fr)_125px] gap-3 lg:grid-cols-[minmax(220px,1fr)_minmax(230px,290px)_145px]">
          <div className="col-span-2 min-w-0 lg:col-span-1">
            <label htmlFor="venue-search" className="mb-1.5 block text-xs font-medium text-body-strong">搜索刊会</label>
            <span className="relative block">
              <Search aria-hidden="true" size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <input id="venue-search" type="search" value={query} onChange={(event) => { onQuery(event.target.value); setLimit(PAGE_SIZE); }}
                placeholder="简称、全称或 ISSN，如 TCAD" className="field w-full pl-9 pr-9" />
              {query && (
                <button type="button" aria-label="清除搜索" className="icon-btn absolute right-1.5 top-1/2 -translate-y-1/2"
                  onClick={() => { onQuery(""); setLimit(PAGE_SIZE); }}>
                  <X size={15} />
                </button>
              )}
            </span>
          </div>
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
        <details className="group mt-3.5 border-t border-line pt-3">
          <summary className="flex w-fit cursor-pointer list-none items-center gap-2 text-sm font-medium text-muted hover:text-accent [&::-webkit-details-marker]:hidden">
            <SlidersHorizontal aria-hidden="true" size={15} /> 更多筛选
            <ChevronDown aria-hidden="true" size={14} className="group-open:rotate-180" />
          </summary>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <label className="block min-w-0 text-xs text-muted">
              研究方向
              <select className="field mt-1.5 w-full" value={field} onChange={(event) => { setField(event.target.value as FieldTag | ""); setLimit(PAGE_SIZE); }}>
                <option value="">不限</option>
                {FIELD_TAGS.map((option) => <option key={option}>{option}</option>)}
              </select>
            </label>
            <label className="block min-w-0 text-xs text-muted">
              {program.id === "dz" ? "参考分级" : "学科认定档位"}
              <select className="field mt-1.5 w-full" value={grade} onChange={(event) => { setGrade(event.target.value as typeof grade); setLimit(PAGE_SIZE); }}>
                <option value="all">不限</option>
                {gradeOptions.map((option) => <option key={option}>{option}</option>)}
                <option value="pending">认定待核</option>
              </select>
            </label>
            <label className="block min-w-0 text-xs text-muted">
              外部目录
              <select className="field mt-1.5 w-full" value={classification}
                onChange={(event) => { setClassification(event.target.value as typeof classification); setRank(""); setLimit(PAGE_SIZE); }}>
                <option value="">不限</option>
                {Object.entries(CLASSIFICATIONS).map(([id, item]) => <option key={id} value={id}>{item.label}</option>)}
              </select>
            </label>
            <label className="block min-w-0 text-xs text-muted">
              外部等级
              <select className="field mt-1.5 w-full disabled:opacity-60" value={rank} disabled={!classification}
                onChange={(event) => { setRank(event.target.value); setLimit(PAGE_SIZE); }}>
                <option value="">不限</option>
                {classification && CLASSIFICATIONS[classification].ranks.map((option) => <option key={option}>{option}</option>)}
              </select>
            </label>
          </div>
        </details>
        {program.id === "dz" && <p className="mt-3 text-xs text-warning-ink">电子信息显示参考分级。正式认定以所属学院目录为准。</p>}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-muted">
        <p aria-live="polite">{results.length} 条结果{results.length > limit && ` · 显示前 ${limit} 条`}</p>
        {activeFilters && <button type="button" onClick={reset} className="text-accent hover:underline">清除筛选</button>}
      </div>
      {results.length ? (
        <div className="divide-y divide-line overflow-hidden rounded-card border border-line bg-paper">
          {results.slice(0, limit).map((row) => <VenueRow key={venueIdentity(row)} row={row} program={program} />)}
        </div>
      ) : (
        <div className="rounded-card border border-line bg-paper px-5 py-10 text-center text-sm text-muted">
          {knownWithoutFilters ? "目录里有匹配刊会，请放宽筛选条件。" : "本站目录未找到匹配刊会。可试全称、常用简称或 ISSN。"}
        </div>
      )}
      {results.length > limit && (
        <div className="flex justify-center">
          <button type="button" className="btn-secondary" onClick={() => setLimit(limit + PAGE_SIZE)}>
            再显示 {Math.min(PAGE_SIZE, results.length - limit)} 条
          </button>
        </div>
      )}
      <details className="group rounded-card border border-line bg-paper">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 text-sm font-medium text-muted [&::-webkit-details-marker]:hidden">
          目录来源 <ChevronDown aria-hidden="true" size={15} className="group-open:rotate-180" />
        </summary>
        <ul className="space-y-3 border-t border-line px-4 py-4 text-xs text-muted">
          {VENUE_SOURCES.map((source) => (
            <li key={source.id}>
              <a href={source.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-accent hover:underline">
                {source.label} <ArrowUpRight aria-hidden="true" size={12} />
              </a>
              <p className="mt-0.5 leading-relaxed">{source.detail}</p>
            </li>
          ))}
        </ul>
      </details>
    </section>
  );
}
