import { useEffect, useRef, useState } from "react";
import { ArrowDownToLine, BookOpen, ChevronRight, Eye, FileText, Medal, Search, ShieldCheck, X } from "lucide-react";
import type { ArchiveEntry } from "@/data/archiveEntries";
type Kind = ArchiveEntry["kind"];

const kinds = [
  { name:"论文", unit:"篇", icon:BookOpen, color:"text-accent-deep" },
  { name:"专利", unit:"项", icon:ShieldCheck, color:"text-accent-deep" },
  { name:"获奖", unit:"项", icon:Medal, color:"text-accent-deep" },
] as const;

function Viewer({ item, close }: { item: ArchiveEntry; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    node.showModal();
    return () => { if (node.open) node.close(); };
  }, []);
  return (
    <dialog className="m-auto max-h-[90dvh] w-[calc(100%_-_1.5rem)] max-w-3xl overflow-y-auto rounded-2xl border border-line bg-paper p-0 text-ink shadow-2xl backdrop:bg-black/45" ref={dialog} onCancel={(event) => { event.preventDefault(); close(); }} aria-labelledby="document-title">
      <header className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-line bg-paper px-4 py-4 sm:px-6">
        <div><p className="mb-1 text-xs font-semibold text-accent-deep">{item.kind} · {item.year}</p><h2 id="document-title" className="font-serif text-xl font-bold sm:text-2xl">{item.title}</h2></div>
        <button autoFocus onClick={close} type="button" className="rounded-lg border border-line p-2 hover:bg-wash focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent" aria-label="关闭预览"><X size={19} aria-hidden="true" /></button>
      </header>
      <div className="space-y-3 px-4 py-4 sm:px-6">
        <div><h3 className="font-semibold">{item.pdf ? "摘要" : "获奖简介"}</h3><p className="mt-1 text-sm leading-relaxed text-muted">{item.description}</p></div>
        {item.pdf && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold">论文 PDF</h3><a download={item.pdf.startsWith("/") ? (item.pdfFilename ?? true) : undefined} href={item.pdf} target={item.pdf.startsWith("/") ? undefined : "_blank"} rel="noopener noreferrer" className="btn-primary"><ArrowDownToLine size={15} aria-hidden="true" /> {item.pdf.startsWith("/") ? "下载论文 PDF" : "打开论文 PDF"}</a></div>
            <iframe title={item.title + " PDF"} src={item.pdf} className="block h-[37dvh] min-h-40 w-full rounded-xl border border-line bg-wash sm:h-96" />
            <a href={item.pdf} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-8 items-center gap-1 text-sm text-accent-deep underline"><FileText size={14} aria-hidden="true" />在新标签页打开 PDF</a>
          </>
        )}
        {item.officialUrl && <a href={item.officialUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-8 items-center text-sm text-accent-deep underline">查看赛事公示</a>}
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
  const [query,setQuery]=useState("");
  const [kind,setKind]=useState<Kind|"全部">("全部");
  const [open,setOpen]=useState<ArchiveEntry|null>(null);
  const [trigger,setTrigger]=useState<HTMLButtonElement|null>(null);
  const visible=entries.filter((entry)=>(kind==="全部"||entry.kind===kind)&&[entry.title,entry.line,entry.kind,String(entry.year)].some((value)=>value.toLowerCase().includes(query.trim().toLowerCase())));
  const years=[...new Set(visible.map((entry)=>entry.year))].sort((a,b)=>b-a);
  return (
    <>
      <div aria-label="成果档案">
        <dl aria-label="档案记录统计" className="mb-6 grid grid-cols-3 gap-2 sm:gap-4">
          {kinds.map(({name,unit,icon:Icon,color})=><div className="min-w-0 rounded-xl border border-line bg-paper px-2.5 py-3 sm:p-4" key={name}><dt className="flex items-center gap-1.5 text-xs font-semibold text-muted sm:text-sm"><Icon size={15} aria-hidden="true" className={color}/>{name}</dt><dd className="mt-1.5 font-serif text-2xl font-bold leading-none text-ink sm:text-3xl">{entries.filter((entry)=>entry.kind===name).length}<span className="ml-1 font-sans text-xs font-normal text-muted">{unit}</span></dd></div>)}
        </dl>
        <p className="-mt-3 mb-4 text-xs text-muted">数量按本档案内记录统计。</p>
        <section aria-label="成果记录" className="rounded-2xl border border-line bg-wash/70 p-3 sm:p-5">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5" aria-label="成果类型">{(["全部","论文","专利","获奖"] as const).map((value)=><button type="button" key={value} aria-pressed={kind===value} onClick={()=>setKind(value)} className={`min-h-9 rounded-full border px-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${kind===value?"border-accent-solid bg-accent-solid text-white":"border-line bg-paper text-muted hover:text-accent"}`}>{value}</button>)}</div>
            <label className="flex min-h-10 w-full items-center gap-2 rounded-lg border border-line bg-paper px-3 text-muted focus-within:border-accent sm:w-auto"><Search aria-hidden="true" size={16}/><span className="sr-only">搜索成果</span><input type="search" placeholder="搜索标题、年份" value={query} onChange={(event)=>setQuery(event.target.value)} className="w-full bg-transparent text-sm text-ink outline-none sm:w-44"/></label>
          </div>
          {years.length ? years.map((year)=><section className="mb-5 last:mb-0" key={year}><h2 className="mb-2 font-mono text-sm font-semibold tracking-wide text-accent-deep">{year} 年</h2><ul className="space-y-2">{visible.filter((entry)=>entry.year===year).map((entry)=><li key={entry.id}><button type="button" onClick={(event)=>{setTrigger(event.currentTarget);setOpen(entry)}} aria-haspopup="dialog" className="flex w-full items-start gap-3 rounded-xl border border-line bg-paper px-3 py-3 text-left transition hover:border-accent/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent sm:items-center sm:px-4"><span className="shrink-0 rounded-md bg-accent/10 px-2 py-1 text-xs font-semibold text-accent-deep">{entry.kind}</span><span className="min-w-0 flex-1"><span className="block break-words font-serif font-bold text-ink">{entry.title}</span><span className="mt-1 block text-xs text-muted">{entry.line}</span></span><span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-accent-deep"><Eye size={15} aria-hidden="true"/><span className="hidden sm:inline">{entry.pdf?"看论文":"看证书"}</span><ChevronRight size={13} aria-hidden="true"/></span></button></li>)}</ul></section>):<p className="rounded-xl border border-dashed border-line bg-paper px-4 py-6 text-center text-sm text-muted">没有匹配的记录。</p>}
        </section>
      </div>
      {open && <Viewer item={open} close={()=>{setOpen(null);requestAnimationFrame(()=>trigger?.focus())}}/>}
    </>
  );
}
