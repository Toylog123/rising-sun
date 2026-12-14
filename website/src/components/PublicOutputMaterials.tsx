import { useState } from "react";
import { ArrowUpRight, ChevronDown, Download } from "lucide-react";

export type PublicMaterial =
  | { status: "authorized"; media: "pdf" | "image"; path: string; filename: string; downloadable: boolean }
  | { status: "embargoed" | "expired" | "missing" | "official-only" };

export type PublicOutput = {
  id: string;
  kind: "论文" | "专利" | "竞赛获奖";
  title: string;
  year: number;
  summary: string;
  officialUrl?: `https://${string}`;
  material: PublicMaterial;
};

const stateLabel = {
  embargoed: "材料暂不开放，公开期开始且核验后再更新。",
  expired: "材料的公开许可已到期，不提供预览或下载。",
  missing: "暂缺可公开的材料。",
  "official-only": "全文未获公开授权，请通过官方来源查看。",
};

function MaterialCard({ output }: { output: PublicOutput }) {
  const [open, setOpen] = useState(false);
  const material = output.material;
  const href = material.status === "authorized" ? import.meta.env.BASE_URL + material.path : "";
  return (
    <article className="min-w-0 rounded-xl border border-line bg-paper px-4 py-4 sm:px-5">
      <p className="text-xs font-medium text-accent-deep">{output.kind} · {output.year}</p>
      <h3 className="mt-1 break-words font-serif text-lg font-semibold text-ink">{output.title}</h3>
      <p className="mt-1 text-sm leading-relaxed text-muted">{output.summary}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {output.officialUrl && (
          <a href={output.officialUrl} target="_blank" rel="noopener noreferrer" className="btn-secondary !px-3 !py-2 text-sm">
            {output.kind === "论文" ? "出版社 / DOI" : "官方记录"} <ArrowUpRight size={14} aria-hidden="true" />
          </a>
        )}
        {material.status === "authorized" && material.downloadable && (
          <a href={href} download={material.filename} className="btn-secondary !px-3 !py-2 text-sm">
            <Download size={14} aria-hidden="true" /> {output.kind === "论文" ? "下载 PDF" : "下载证书"}
          </a>
        )}
      </div>
      {material.status === "authorized" ? (
        <details className="group mt-3" onToggle={(event) => setOpen(event.currentTarget.open)}>
          <summary className="inline-flex min-h-9 cursor-pointer list-none items-center gap-1 rounded-sm text-sm font-semibold text-accent-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent [&::-webkit-details-marker]:hidden">
            {output.kind === "论文" ? "预览 PDF" : "预览证书"} <ChevronDown size={14} aria-hidden="true" className="group-open:rotate-180" />
          </summary>
          {open && (
            <div className="mt-2 overflow-hidden rounded-lg border border-line bg-wash">
              {material.media === "pdf" ? (
                <>
                  <iframe title={`${output.title} PDF 预览`} src={href} className="block h-80 w-full sm:h-[26rem]" />
                  <a href={href} target="_blank" rel="noopener noreferrer" className="block p-3 text-sm font-medium text-accent-deep underline underline-offset-2">
                    无法预览？在新标签页打开 PDF
                  </a>
                </>
              ) : (
                <img src={href} alt={`${output.title}证书预览`} className="mx-auto block max-h-[32rem] w-full object-contain" />
              )}
            </div>
          )}
        </details>
      ) : (
        <details className="group mt-3">
          <summary className="inline-flex min-h-9 cursor-pointer list-none items-center gap-1 rounded-sm text-sm font-semibold text-accent-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent [&::-webkit-details-marker]:hidden">
            查看材料状态 <ChevronDown size={14} aria-hidden="true" className="group-open:rotate-180" />
          </summary>
          <p className="mt-1 rounded-lg bg-wash/70 p-3 text-sm leading-relaxed text-muted">{stateLabel[material.status]}</p>
        </details>
      )}
    </article>
  );
}

export default function PublicOutputMaterials({ items }: { items: readonly PublicOutput[] }) {
  return (
    <section aria-labelledby="public-output-materials" className="mb-8 rounded-2xl border border-line bg-wash/60 px-4 py-5 sm:px-6">
      <h2 id="public-output-materials" className="font-serif text-xl font-bold text-ink">公开成果与材料</h2>
      <p className="mt-1 text-sm leading-relaxed text-muted">这里仅展示已核实可公开的成果。原文与证书有公开许可才会提供。</p>
      {items.length ? (
        <div className="mt-4 grid gap-3">
          {items.map((output) => <MaterialCard key={output.id} output={output} />)}
        </div>
      ) : (
        <p className="mt-4 rounded-lg border border-dashed border-line bg-paper px-4 py-3 text-sm text-muted">暂无已核实可公开的成果材料。</p>
      )}
    </section>
  );
}
