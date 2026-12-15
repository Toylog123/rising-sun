import { useEffect, useRef, useState } from "react";
import { ArrowDownToLine, BookOpen, ChevronRight, Eye, FileText, Medal, Search, ShieldCheck, X } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import type { ArchiveEntry } from "@/data/archiveEntries";
type Kind = ArchiveEntry["kind"];
const statusLabel = (entry: ArchiveEntry) => entry.kind === "论文" && entry.publicationStatus === "published" ? "已发表" : entry.kind;

const kinds = [
  { name:"论文", unit:"篇", icon:BookOpen, color:"text-accent-deep" },
  { name:"专利", unit:"项", icon:ShieldCheck, color:"text-accent-deep" },
  { name:"获奖", unit:"项", icon:Medal, color:"text-accent-deep" },
] as const;

function PaperDetails({ item }: { item: ArchiveEntry }) {
  const [read, setRead] = useState(false);
  const pdf = item.pdf;
  const local = pdf?.startsWith("/");
  return (
    <>
      <section aria-labelledby="paper-intro" className="space-y-3 py-2">
        <h3 id="paper-intro" className="font-semibold">论文简介</h3>
        <p className="text-sm leading-7 text-muted">{item.description}</p>
        {item.keywords?.length ? <ul aria-label="关键词" className="flex flex-wrap gap-2">
          {item.keywords.map((word) => <li key={word} className="rounded-md border border-line bg-wash px-2 py-1 text-xs text-muted">{word}</li>)}
        </ul> : null}
      </section>
      {pdf && <section aria-labelledby="paper-material" className="overflow-hidden rounded-xl border border-line bg-wash/70">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3"><FileText size={19} className="text-accent-deep" aria-hidden="true" /><div>
            <h3 id="paper-material" className="font-semibold">论文附件</h3>
            <p className="text-xs text-muted">{item.pdfVersion === "author-manuscript" ? "作者稿 PDF" : "论文 PDF"}</p>
          </div></div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-secondary" aria-expanded={read} aria-controls="paper-reader" onClick={() => setRead(!read)}><Eye size={15} aria-hidden="true" />{read ? "收起全文" : "站内阅读"}</button>
            <a className="btn-primary" href={pdf} download={local ? (item.pdfFilename ?? true) : undefined} target={local ? undefined : "_blank"} rel="noopener noreferrer"><ArrowDownToLine size={15} aria-hidden="true" />{local ? "下载 PDF" : "打开 PDF"}</a>
          </div>
        </div>
        <div id="paper-reader" className={!read ? "hidden" : "border-t border-line bg-paper"}>
          {read && <iframe title={item.title + " PDF"} src={pdf} className="block h-[55dvh] min-h-52 w-full border-0" />}
        </div>
        {!read && item.firstPagePreview && <div className="border-t border-line px-4 py-4">
          <p className="mb-3 text-xs font-semibold text-muted">首页预览</p>
          <button type="button" aria-label="阅读论文全文" onClick={() => { setRead(true); requestAnimationFrame(() => document.querySelector("[aria-controls='paper-reader']")?.scrollIntoView({block:"nearest"})); }} className="mx-auto block w-full max-w-[420px] overflow-hidden rounded-md border border-line bg-white shadow-sm hover:border-accent/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent">
            <img src={item.firstPagePreview} alt="论文 PDF 首页" width={920} height={1191} decoding="async" className="block h-auto w-full" />
          </button>
        </div>}
        <div className="border-t border-line px-4 py-2"><a href={pdf} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-8 items-center gap-1 text-xs text-accent-deep underline">在新标签页打开 PDF</a></div>
      </section>}
    </>
  );
}

function Viewer({ item, close }: { item: ArchiveEntry; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const dismiss = () => { dialog.current?.close(); close(); };
  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    node.showModal();
    return () => { if (node.open) node.close(); };
  }, []);
  return (
    <dialog className="m-auto max-h-[90dvh] w-[calc(100%_-_1.5rem)] max-w-3xl overflow-y-auto rounded-2xl border border-line bg-paper p-0 text-ink shadow-2xl backdrop:bg-black/55 backdrop:backdrop-blur-sm" ref={dialog} onCancel={(event) => { event.preventDefault(); dismiss(); }} aria-labelledby="document-title">
      <header className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-line bg-paper px-4 py-4 sm:px-6">
        <div><p className="mb-1 text-xs font-semibold text-accent-deep">{item.kind} · {item.year}{statusLabel(item) !== item.kind ? " · " + statusLabel(item) : ""}</p><h2 id="document-title" className="font-serif text-xl font-bold sm:text-2xl">{item.title}</h2>{item.kind === "论文" && <p className="mt-2 text-xs text-muted">作者：{item.line}</p>}</div>
        <button autoFocus onClick={dismiss} type="button" className="rounded-lg border border-line p-2 hover:bg-wash focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent" aria-label="关闭预览"><X size={19} aria-hidden="true" /></button>
      </header>
      <div className="space-y-3 px-4 py-4 sm:px-6">
        {item.kind === "论文" ? <PaperDetails item={item} /> : <div><h3 className="font-semibold">{item.kind === "获奖" ? "获奖简介" : "成果简介"}</h3><p className="mt-1 text-sm leading-relaxed text-muted">{item.description}</p></div>}
        {item.officialUrl && <a href={item.officialUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-8 items-center text-sm text-accent-deep underline">{item.kind === "获奖" ? "查看赛事公示" : "查看正式出处"}</a>}
        {item.image && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold">证书预览</h3><a href={item.image} target="_blank" rel="noopener noreferrer" className="btn-secondary">打开原证书</a></div>
            <img alt={item.title+"原证书"} src={item.image} className="mx-auto block max-h-[54dvh] w-full rounded-xl border border-line bg-wash object-contain" />
          </>
        )}
      </div>
    </dialog>
  );
}

export default function AchievementArchive({ entries }: { entries: readonly ArchiveEntry[] }) {
  const [yearFilter,setYearFilter]=useState("");
  const allYears=[...new Set(entries.map((entry)=>entry.year))].sort((a,b)=>b-a);
  const [query,setQuery]=useState("");
  const [kind,setKind]=useState<Kind|"全部">("全部");
  const [params,setParams]=useSearchParams();
  const open=entries.find((entry)=>entry.id===params.get("item"));
  const showItem=(id?: string)=>{const next=new URLSearchParams(params); if(id) next.set("item",id); else next.delete("item"); setParams(next,{replace:true,preventScrollReset:true});};
  const [trigger,setTrigger]=useState<HTMLButtonElement|null>(null);
  const visible=entries.filter((entry)=>(!yearFilter||String(entry.year)===yearFilter)&&(kind==="全部"||entry.kind===kind)&&[entry.title,entry.line,entry.kind,String(entry.year)].some((value)=>value.toLowerCase().includes(query.trim().toLowerCase())));
  const years=[...new Set(visible.map((entry)=>entry.year))].sort((a,b)=>b-a);
  return (
    <>
      <div aria-label="成果档案">
        <div className="mb-2 grid grid-cols-3 divide-x divide-line rounded-xl border border-line bg-paper" aria-label="按成果类型筛选">
          {kinds.map(({name,unit,icon:Icon,color})=><button type="button" key={name} aria-pressed={kind===name} onClick={()=>setKind(kind===name?"全部":name)} className={`flex min-w-0 flex-wrap items-center justify-between gap-1 px-2.5 py-3 text-left transition first:rounded-l-xl last:rounded-r-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent sm:px-4 ${kind===name?"bg-accent-wash text-accent-deep":"hover:bg-wash"}`}><span className="flex items-center gap-1.5 text-xs font-semibold text-muted sm:text-sm"><Icon size={15} aria-hidden="true" className={color}/>{name}</span><span className="font-serif text-xl font-bold leading-none sm:text-2xl">{entries.filter((entry)=>entry.kind===name).length}<span className="ml-1 font-sans text-xs font-normal text-muted">{unit}</span></span></button>)}
        </div>
        <p className="mb-5 text-xs leading-relaxed text-muted">按已入档记录统计。发表状态与下载文件版本分别标注。</p>
        <section aria-label="成果记录" className="rounded-2xl border border-line bg-wash/70 p-3 sm:p-5">
          <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-line bg-paper p-2">
            <div className="flex flex-wrap gap-1.5" aria-label="成果类型">{(["全部","论文","专利","获奖"] as const).map((value)=><button type="button" key={value} aria-pressed={kind===value} onClick={()=>setKind(value)} className={`min-h-9 rounded-full border px-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${kind===value?"border-accent-solid bg-accent-solid text-white":"border-line bg-paper text-muted hover:text-accent"}`}>{value}</button>)}</div>
            <label className="flex min-h-10 min-w-0 flex-1 basis-full items-center gap-2 rounded-lg border border-line bg-paper px-3 text-muted focus-within:border-accent sm:basis-44"><Search aria-hidden="true" size={16}/><span className="sr-only">搜索成果</span><input type="search" placeholder="搜索标题、作者或年份" value={query} onChange={(event)=>setQuery(event.target.value)} className="w-full bg-transparent text-sm text-ink outline-none "/></label>
            <select aria-label="成果年份" value={yearFilter} onChange={(event)=>setYearFilter(event.target.value)} className="min-h-10 rounded-lg border border-line bg-paper px-2 text-sm text-ink"><option value="">全部年份</option>{allYears.map((year)=><option key={year} value={year}>{year} 年</option>)}</select>
          </div>
          <p aria-live="polite" className="mb-3 flex items-center gap-3 text-xs text-muted">找到 {visible.length} 条记录{(kind!=="全部"||yearFilter||query) && <button type="button" className="min-h-8 text-accent-deep underline" onClick={()=>{setKind("全部");setYearFilter("");setQuery("");}}>清除筛选</button>}</p>
          {years.length ? years.map((year)=><section className="mb-5 last:mb-0" key={year}><h2 className="mb-2 font-mono text-sm font-semibold tracking-wide text-accent-deep">{year} 年</h2><ul className="space-y-2">{visible.filter((entry)=>entry.year===year).map((entry)=><li key={entry.id}><button type="button" onClick={(event)=>{setTrigger(event.currentTarget);showItem(entry.id)}} aria-haspopup="dialog" className="flex w-full items-start gap-3 rounded-xl border border-line bg-paper px-3 py-3 text-left transition hover:border-accent/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent sm:items-center sm:px-4"><span className="hidden shrink-0 rounded-md bg-accent/10 px-2 py-1 text-xs font-semibold text-accent-deep sm:inline">{entry.kind}</span><span className="min-w-0 flex-1"><span className="mb-1 block text-[11px] font-semibold text-accent-deep sm:hidden">{statusLabel(entry)}</span>{statusLabel(entry)!==entry.kind && <span className="mb-1 hidden text-[11px] font-semibold text-accent-deep sm:block">{statusLabel(entry)}</span>}<span className="block break-words font-serif font-bold text-ink">{entry.title}</span><span className="mt-1 block text-xs text-muted">{entry.line}{entry.pdfVersion === "author-manuscript" ? " · 附作者稿 PDF" : ""}</span></span><span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-accent-deep"><Eye size={15} aria-hidden="true"/><span className="hidden sm:inline">{entry.kind === "论文" ? "查看详情" : entry.image ? "看证书" : "查看详情"}</span><ChevronRight size={13} aria-hidden="true"/></span></button></li>)}</ul></section>):<p className="rounded-xl border border-dashed border-line bg-paper px-4 py-6 text-center text-sm text-muted">没有匹配的记录。</p>}
        </section>
      </div>
      {open && <Viewer key={open.id} item={open} close={()=>{showItem();requestAnimationFrame(()=>trigger?.focus())}}/>}
    </>
  );
}
