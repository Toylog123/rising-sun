import type { PaperAchievement, PatentAchievement } from "@/store/achievements";
import { iceByKey, isLevel, PROGRAM_RULES, type AwardRule } from "@/data/degreeAwards";
import { iceGrades, gradeRank } from "@/data/venueGrades";
import type { AuditResult, Candidate, PaperVerdict, RuleResult } from "./degreeAudit";

export function icePaper(candidate: Candidate, paper: PaperAchievement) {
  const venue = iceByKey.get(paper.venueKey ?? "");
  const kind = venue?.kind ?? paper.venueKind;
  const cas = paper.cas || venue?.cas;
  const grades = iceGrades({ abbr: "", name: "", fields: [], note: "", ...venue, kind: kind ?? "期刊", cas });
  if (isLevel(paper.level) && paper.level !== "非目录") grades.push(paper.level);
  if (paper.ice?.indexed) grades.push("基本目录");
  if (grades.includes("A-1")) grades.push("B-1");
  if (grades.includes("A-2")) grades.push("B-3");
  if (grades.includes("A-3")) grades.push("B-2");
  const matches = [...new Set(grades)].sort((a, b) => gradeRank(a) - gradeRank(b));
  const level = matches[0] || "非目录";
  const reasons = [matches.join(" / ") || "目录依据待核"];
  if (paper.level) reasons.push("含手填档位，核对版本和依据");
  const ab = venue?.ccf === "A" || venue?.ccf === "B" || paper.level === "A-1";
  let weight = 1;
  if (kind === "会议" && ab) {
    if (paper.bestPaper) {
      if (paper.ice?.bestAtMostThree) weight = 1.5;
      else reasons.push("最佳论文免降，核实该届最佳总数后决定加权");
    } else if (paper.largeConference) weight = 0.7;
  }
  if (kind === "期刊" && paper.ice?.featured &&
      (venue?.ccf === "A" || paper.level === "A-1" || (cas === "1区" && venue?.casTop))) weight = 1.5;

  const published = paper.ice?.status === "发表";
  const verified = !!paper.ice?.verified;
  const first = paper.authorRole === "一作" || paper.authorRole === "共同一作";
  const corresponding = paper.authorRole === "通讯" || !!paper.correspondingAuthors?.includes(candidate.name);
  const masters = candidate.degree === "硕士";
  const eligible = verified && (masters ? published || paper.ice?.status === "录用" : published && !!paper.ice?.indexed);
  const credited = eligible && (first || (masters && paper.authorRole === "导师一作本人二作"));
  if (!verified || !paper.ice?.status) reasons.push("待核署名、来源、状态及使用条件");
  if (!masters && !paper.ice?.indexed) reasons.push("待核博士基本目录");
  if (!published) reasons.push("公开评阅须发表");
  const listed = paper.level === "A-1" || !!venue?.ccf || (kind === "期刊" && (venue?.abbr === "国防科技大学学报" ||
    [venue?.ccfTj, venue?.csee].some(t => t === "T1" || t === "T2")));
  const zone = kind === "期刊" && ["1区", "2区", "3区"].includes(cas ?? "");
  const verdict: PaperVerdict = { paper, level, weight, credited, reasons };
  return { ...verdict, matches, eligible, corresponding, listed, zone, published };
}

type IcePaper = ReturnType<typeof icePaper>;

export function auditIce(candidate: Candidate, papers: PaperAchievement[], patents: PatentAchievement[], early: boolean): AuditResult {
  const rules = PROGRAM_RULES[candidate.program].rules;
  const applicable = rules[candidate.degree];
  const all = papers.map(p => icePaper(candidate, p));
  const joint = all.filter(p => p.paper.authorRole === "共同一作" && p.eligible);
  // 每个候选组合至多使用一篇共一，基本和公开评阅同时在同一组合上判定。
  const choices = joint.length ? joint : [undefined];
  const manual = ["按已核记录估算，普通双盲与公开评阅分开。专著、奖项、重大项目、例外及申请时目录由学院复核"];
  if (joint.length > 1) manual.push("共一原则限 1 篇，展示可同时满足基本与公开条件的优先组合");
  const results = choices.map(selected => {
    const used = all.filter(p => !joint.includes(p) || p === selected);
    const score = (rule: AwardRule): RuleResult => {
      let count = 0;
      let review = "";
      const weighted = (accept: (p: IcePaper) => boolean) =>
        Math.round(used.filter(accept).reduce((sum, p) => sum + p.weight, 0) * 100) / 100;
      const inGroup = (prefix: string) => weighted(p => p.credited && p.matches.some(g => g.startsWith(prefix)));
      switch (rule.id) {
        case "ice-phd-basic-papers": count = weighted(p => p.credited); break;
        case "ice-phd-pub-tier1":
          count = weighted(p => p.eligible && (p.credited || p.corresponding) && p.matches.includes("一类目录")); break;
        case "ice-phd-pub-a2": count = inGroup("A-"); break;
        case "ice-phd-pub-a1-pre": count = inGroup("A-1"); review = "贡献、预审、推荐与审议待核"; break;
        case "ice-phd-pub-b4": count = inGroup("B-"); break;
        case "ice-phd-pub-b3-prize": count = inGroup("B-"); review = "专著或奖项待核"; break;
        case "ice-ms-basic-paper": count = weighted(p => p.credited); break;
        case "ice-ms-basic-patent": count = patents.filter(p => p.status === "授权" && p.ice?.verified).length; break;
        case "ice-ms-pub-listed": count = weighted(p => p.credited && p.published && p.listed); break;
        case "ice-ms-pub-cas3": count = weighted(p => p.credited && p.published && p.zone); break;
        default: return { rule, satisfied: false, progress: "人工核对" };
      }
      const need = rule.count ?? 1;
      return { rule, satisfied: !review && count >= need, progress: [`${count} / ${need}`, review].filter(Boolean).join(" · ") };
    };
    const basic = applicable.filter(r => r.kind === "basic").map(score);
    const basicReady = basic.some(r => r.satisfied);
    const checks = applicable.filter(r => r.kind === "public").map(score);
    const publicReady = basicReady && checks.some(r => r.satisfied);
    if (early) basic.push(...rules.博士提前.map(score));
    const publicGroups = [{ group: "任选", results: checks, ready: publicReady }];
    const shown = all.map(p => used.includes(p) ? p : { ...p, credited: false, reasons: [...p.reasons, "本组合未使用"] });
    return { candidate, papers: shown, basic, basicReady, publicGroups, publicReady, ready: basicReady && !early, manual };
  });
  return results.find(r => r.publicReady) ?? results.find(r => r.basicReady) ?? results[0];
}
