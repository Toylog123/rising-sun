import assert from "node:assert/strict";
import { auditCandidate, auditPapers } from "@/lib/degreeAudit";

import { CSEE_ENTRIES, ALL_VENUES } from "@/data/venueIndex";
import { iceGrades, gradeIce } from "@/data/venueGrades";
import { iceByKey, iceVenueList } from "@/data/degreeAwards";
import { ccf2026 } from "@/data/ccf2026";
import { cieMeetings } from "@/data/cieMeetings";

const ICE = { name: "测试学生", program: "集成电路科学与工程", degree: "硕士" };

function paper(p) {
  return {
    id: p.title,
    category: "论文",
    year: "2025",
    authors: ["测试学生"],
    owner: "测试学生",
    graduate: true,
    title: p.title,
    venue: p.venueKey ?? "TBD",
    ice: { status: "发表", verified: true, indexed: true },
    ...p,
  };
}

// 1. 目录内 A 类会议 → A-1
{
  const v = auditPapers(ICE, [paper({ title: "p1", venueKey: "c:DAC", authorRole: "一作" })]);
  assert.equal(v.length, 1);
  assert.equal(v[0].level, "A-1", "DAC 是 CCF A，集成电路判 A-1");
  assert.equal(v[0].credited, true);
  assert.equal(v[0].weight, 1);
}

// 共一原则限一篇，共同署名本身不折半。
{
  const records = ["a", "b"].map(title => paper({ title, venueKey: "c:ICCAD", authorRole: "共同一作", coAuthor: true }));
  const result = auditCandidate({ ...ICE, degree: "博士" }, records);
  assert.deepEqual(result.papers.map(p => p.weight), [1, 1]);
  assert.equal(result.basicReady, false);
  assert.equal(result.publicReady, false);
}

// 3. 最佳论文 ×1.5、大会议 ×0.7
{
  const [v] = auditPapers(ICE, [paper({ title: "c", venueKey: "c:DAC", bestPaper: true, largeConference: true, ice: { bestAtMostThree: true } })]);
  assert.ok(Math.abs(v.weight - 1.5) < 1e-9);
  const [w] = auditPapers(ICE, [paper({ title: "d", venueKey: "c:DAC", largeConference: true })]);
  assert.ok(Math.abs(w.weight - 0.7) < 1e-9);
}

// 4. 通讯作者不计入本人成果
{
  const [v] = auditPapers(ICE, [paper({ title: "e", venueKey: "c:DAC", authorRole: "通讯" })]);
  assert.equal(v.credited, false);
}

// 5. 不在目录里 → 非目录
{
  const [v] = auditPapers(ICE, [paper({ title: "f", ice: undefined })]);
  assert.equal(v.level, "非目录");
}

// 6. 硕士：一篇 A-1 即满足基本要求与公开评审
{
  const list = [paper({ title: "g", venueKey: "j:TCAD", authorRole: "一作" })];
  const r = auditCandidate(ICE, list);
  assert.equal(r.basicReady, true, "目录内论文一篇满足硕士基本要求");
  assert.equal(r.publicReady, true, "A-1 命中公开评审通道①");
  assert.equal(r.ready, true);
}

// 7. 硕士：没有成果 → 都不满足
{
  const r = auditCandidate(ICE, []);
  assert.equal(r.basicReady, false);
  assert.equal(r.publicReady, false);
  assert.equal(r.ready, false);
}

// 8. 别人名下的成果不参与本人判定
{
  const other = { ...paper({ title: "h", venueKey: "j:TCAD", authorRole: "一作" }), owner: "别人" };
  const r = auditCandidate(ICE, [other]);
  assert.equal(r.basicReady, false);
}

// 9. 博士：基本要求需 ≥2 篇
{
  const phd = { ...ICE, degree: "博士" };
  const one = auditCandidate(phd, [paper({ title: "i", venueKey: "j:TCAD", authorRole: "一作" })]);
  assert.equal(one.basicReady, false);
  const two = auditCandidate(phd, [
    paper({ title: "j", venueKey: "j:TCAD", authorRole: "一作" }),
    paper({ title: "k", venueKey: "j:TVLSI", authorRole: "一作" }),
  ]);
  assert.equal(two.basicReady, true);
}

const phd = { ...ICE, degree: "博士" };
const first = (title, venueKey, extra = {}) => paper({ title, venueKey, authorRole: "一作", ...extra });
const grade = key => iceGrades(iceByKey.get(key));
assert.deepEqual(grade("c:ICCAD"), ["A-3", "B-1", "B-2"]);
assert.deepEqual(grade("c:ISCAS"), ["B-1", "B-2"]);
for (const abbr of ["ASOC", "SWEVO", "TCST", "TETC"]) assert.deepEqual(grade("j:" + abbr), ["B-3"]);
for (const abbr of ["JSA", "JAIR"]) assert.equal(iceByKey.get("j:" + abbr).cas, "3区");
assert.deepEqual(grade("c:FMCAD"), ["B-1"]);
assert.deepEqual(grade("c:NSREC"), ["A-4"]);
assert.deepEqual(grade("j:TED"), ["B-2"]);
assert.deepEqual(grade("j:TVLSI"), ["B-1", "B-2", "B-3"]);
assert.deepEqual(grade("c:FPGA"), ["B-1"]);
assert.deepEqual(grade("c:ASP-DAC"), []);
assert.deepEqual(grade("c:ISSCC"), ["A-3", "B-2"]);
assert.deepEqual(grade("j:电子与信息学报"), ["B-1"]);
assert.equal(gradeIce({kind: "期刊", ccfTj: "T2", csee: "T2", issn: "1234-5678", cas: "3区"}), "");
assert.equal(gradeIce({kind: "期刊", cscdCore: true}), "基本目录");
assert.equal(gradeIce({kind: "会议", cas: "1区", csee: "T1", ccfTj: "T1"}), "");
assert.equal(ALL_VENUES.filter(v => v.tier1).length, 13);
assert.equal(new Set(iceVenueList.map(v => v.key)).size, ALL_VENUES.length);
assert.equal(ccf2026.length, 681);
assert.equal(cieMeetings.length, 125);
for (const entry of ccf2026) {
  const ref = `CCF ${entry.rank} p.${entry.page} #${entry.index} `;
  const hits = ALL_VENUES.filter(v => v.evidence.some(e => e.startsWith(ref)));
  assert.equal(hits.length, 1, ref);
  assert.equal(hits[0].kind, entry.kind, ref);
  assert.equal(hits[0].ccf, entry.rank, ref);
}
for (const entry of cieMeetings) {
  const ref = `试行 p.${entry.page} ${"ⅠⅡⅢ"[entry.rank - 1]}-${entry.no} `;
  assert.ok(ALL_VENUES.some(v => v.kind === "会议" && v.evidence.some(e => e.includes(ref))), ref);
}
assert.equal(CSEE_ENTRIES.length, 368);
for (const entry of CSEE_ENTRIES) {
  const hits = ALL_VENUES.filter(v => v.issn === entry.issn);
  assert.equal(hits.length, 1, entry.name);
  assert.equal(hits[0].csee, entry.level, entry.name);
}
assert.equal(ALL_VENUES.filter(v => v.ccfTj).length, 68);
assert.equal(ALL_VENUES.filter(v => v.ccf).length, 677);
assert.equal(iceByKey.get("c:SoCC").ccf, "B");
assert.equal(iceByKey.get("c:IEEE International System-on-Chip Conference").ccf, undefined);
assert.equal(iceByKey.get("j:TR").ccf, "B");
assert.equal(iceByKey.get("j:IEEE Transactions on Reliability").ccf, "C");
const accepted = first("accepted", "c:DAC", { ice: { verified: true, status: "录用" } });
assert.equal(auditCandidate(ICE, [accepted]).basicReady, true);
assert.equal(auditCandidate(ICE, [accepted]).publicReady, false);
assert.equal(auditCandidate(phd, [accepted, first("b", "c:DAC")]).basicReady, false);
assert.equal(auditCandidate(ICE, [first("old", "c:DAC", { ice: undefined })]).basicReady, false);
assert.equal(auditCandidate(ICE, [first("outside", undefined)]).ready, true);
assert.equal(auditCandidate(ICE, [first("outside", undefined)]).publicReady, false);
assert.equal(auditCandidate(ICE, [first("zone", undefined, { venueKind: "期刊", cas: "3区" })]).publicReady, true);
assert.equal(auditCandidate(ICE, [first("school", "j:国防科技大学学报")]).publicReady, true);
const a = first("a", "c:DAC");
const b = first("b", "c:ICCAD");
assert.equal(auditCandidate(phd, [a, b]).publicReady, true);
assert.equal(auditCandidate(phd, [a, first("c", "c:FPGA")]).publicReady, false);
assert.equal(auditCandidate(phd, [a, { ...b, authorRole: "导师一作本人二作" }]).basicReady, false);
assert.equal(auditCandidate(phd, [a, b], { includeEarly: true }).ready, false);
assert.equal(auditPapers(ICE, [{ ...a, bestPaper: true, largeConference: true }])[0].weight, 1);
assert.equal(auditPapers(ICE, [first("ns", "c:NSREC", { largeConference: true })])[0].weight, 1);
assert.equal(auditPapers(ICE, [first("cover", "j:TCAD", { ice: { featured: true } })])[0].weight, 1.5);
const basicOnly = [first("base1", "c:ASP-DAC"), first("base2", "c:ASP-DAC")];
const corresponding = first("corr", "j:Nature", { authorRole: "通讯" });
assert.equal(auditCandidate(phd, [...basicOnly, corresponding]).publicReady, true);
assert.equal(auditCandidate(phd, [corresponding]).basicReady, false);
const patent = { category: "专利", owner: ICE.name, status: "授权" };
assert.equal(auditCandidate(ICE, [patent]).basicReady, false);
assert.equal(auditCandidate(ICE, [{ ...patent, ice: { verified: true } }]).basicReady, true);
assert.equal(auditCandidate(phd, [a, { ...b, largeConference: true }]).basicReady, false);
assert.equal(auditCandidate(phd, [a, ...basicOnly]).publicReady, false);
console.log("degreeAudit: all passed");