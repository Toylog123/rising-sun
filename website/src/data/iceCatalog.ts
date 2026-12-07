import { ccf2026 } from "./ccf2026";
import { ccfTjJournals } from "./ccfCatalog";
import { CCF_ISSN } from "./ccfIssn";
import { CSEE_ENTRIES } from "./cseeFull";
import { cieMeetings } from "./cieMeetings";
import { casOf } from "./casFull";
import { VENUES, type VenueKind, type VenueRow } from "./venueCatalog";

// 1401 用带类型和序号的原表。简称会重名，也可能为空。
function normalize(name: string) {
  return name.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
}

function buildIceCatalog(): VenueRow[] {
  const rows: VenueRow[] = [];
  const names = new Map<string, VenueRow>();
  const serials = new Map<string, VenueRow>();
  function register(row: VenueRow, ...aliases: string[]) {
    for (const name of [row.name, ...aliases]) {
      if (name) names.set(row.kind + normalize(name), row);
    }
    const otherNames = aliases.filter((name) => name && name !== row.name && name !== row.abbr);
    if (otherNames.length) row.aliases = [...new Set([...(row.aliases ?? []), ...otherNames])];
    if (row.issn) serials.set(row.issn, row);
  }
  function add(kind: VenueKind, abbr: string, name: string): VenueRow {
    const row: VenueRow = { kind, abbr: abbr || name, name, fields: ["综合/交叉"], note: "", evidence: [] };
    rows.push(row);
    register(row);
    return row;
  }

  for (const v of VENUES) {
    if (names.has(v.kind + normalize(v.name))) continue;
    const row = add(v.kind, v.abbr, v.name);
    row.fields = v.fields;
    row.tier1 = v.tier1;
    row.namedInDoc = v.abbr === "NSREC";
    row.issn = v.issn;
    row.note = v.note;
    register(row, v.name.split("（")[0], v.abbr === "AEÜ" ? "AEU - International Journal of Electronics and Communications" : "");
  }
  const curated = [...rows];
  for (const entry of ccf2026) {
    const { kind, domain, rank } = entry;
    const abbr = entry.abbr.split("（原")[0] || entry.abbr;
    const alias = abbr === "EITEE" ? "FITEE" : abbr;
    const known = curated.find(v => v.kind === kind && v.abbr === alias && alias !== "TR");
    const row = names.get(kind + normalize(entry.name)) ?? known ?? add(kind, abbr, entry.name);
    if (!known && domain.startsWith("体系结构")) row.fields = ["体系结构"];
    if (!known && domain === "人工智能") row.fields = ["AI for EDA"];
    if (["TCAD", "TODAES", "TVLSI", "TECS", "TRETS"].includes(row.abbr)) {
      row.fields = ["体系结构", "EDA/物理设计"];
    }
    if (!row.ccf || rank < row.ccf) row.ccf = rank;
    row.ccfDomain = domain;
    row.evidence!.push(`CCF ${rank} p.${entry.page} #${entry.index} ${entry.abbr} ${entry.name}`);
    if (kind === "期刊") {
      const serial = CCF_ISSN[entry.name] ?? (abbr !== "CC" && CCF_ISSN[alias]);
      if (serial && serial[1]) row.issn ??= serial[0];
    }
    register(row, entry.name, entry.abbr);
  }
  for (const entry of CSEE_ENTRIES) {
    const english = entry.name.split(/ [一-鿿]/)[0];
    const previous = entry.cn === "33-1389/TP" ? "Frontiers of Information Technology & Electronic Engineering" : english;
    const row = serials.get(entry.issn) ?? names.get("期刊" + normalize(entry.name))
      ?? names.get("期刊" + normalize(previous))
      ?? add("期刊", entry.name, entry.name);
    // 名称命中而刊号有异时以分表所列刊号查分区。
    if (row.issn && row.issn !== entry.issn) serials.delete(row.issn);
    row.issn = entry.issn;
    row.cnNo = entry.cn || undefined;
    if (!row.csee || entry.level < row.csee) row.csee = entry.level;
    row.evidence!.push(`电子通信 ${entry.level} p.${entry.page} #${entry.no} ${entry.name}`);
    register(row, entry.name, english);
  }
  for (const entry of ccfTjJournals) {
    const row = names.get("期刊" + normalize(entry.cn)) ?? names.get("期刊" + normalize(entry.en))
      ?? rows.find(v => v.cnNo === entry.cnNo)
      ?? add("期刊", entry.cn, entry.en || entry.cn);
    row.ccfTj = entry.tier;
    row.cnNo = entry.cnNo;
    row.evidence!.push(`计算 ${entry.tier} #${entry.index} ${entry.cn}`);
    register(row, entry.cn, entry.en);
  }
  for (const entry of cieMeetings) {
    const meeting = entry.abbr === "USENIX ATC" ? "ACM SIGOPS ATC" : entry.abbr.replace("/IMWUT", "");
    const aliases = meeting === "ESSCIRC" ? ["ESSDERC", "ESSCIRC"] : [meeting];
    for (const abbr of aliases) {
      const row = rows.find(v => v.kind === "会议" && v.abbr === abbr)
        ?? add("会议", abbr, entry.name);
      row.evidence!.push(`电子学会试行 p.${entry.page} ${"ⅠⅡⅢ"[entry.rank - 1]}-${entry.no} ${entry.name}`);
      if (!abbr) {
        row.note = "原行仅列学会名，具体会议待核。";
      } else if (row.cieRank && row.cieRank !== entry.rank) {
        row.cieRank = undefined;
        row.note = "原表存在不同类别记录，需核对具体会议和届次。";
      } else {
        row.cieRank = entry.rank;
      }
    }
  }
  // 逐刊核过的刊号。仅补身份，分区仍通过同一 ISSN 表查取。
  const supplements: [string, string, string][] = [
    ["ASOC", "Applied Soft Computing", "1568-4946"],
    ["SWEVO", "Swarm and Evolutionary Computation", "2210-6502"],
    ["TCST", "IEEE Transactions on Control Systems Technology", "1063-6536"],
    ["TETC", "IEEE Transactions on Emerging Topics in Computing", "2168-6750"],
    ["TCDS", "IEEE Transactions on Cognitive and Developmental Systems", "2379-8920"],
    ["TMLCN", "IEEE Transactions on Machine Learning in Communications and Networking", "2831-316X"],
    ["DT", "IEEE Design & Test", "2168-2356"],
    ["Micro", "IEEE Micro", "0272-1732"],
    ["JSA", "Journal of Systems Architecture: Embedded Software Design", "1383-7621"],
    ["STTT", "International Journal of Software Tools for Technology Transfer", "1433-2779"],
    ["TIST", "ACM Transactions on Intelligent Systems and Technology", "2157-6904"],
    ["JAIR", "Journal of Artificial Intelligence Research", "1076-9757"],
    ["JCRD", "计算机研究与发展", "1000-1239"],
    ["JCAD", "计算机辅助设计与图形学学报", "1003-9775"],
    ["软件学报", "软件学报", "1000-9825"],
    ["计算机学报", "计算机学报", "0254-4164"],
  ];
  for (const [abbr, name, issn] of supplements) {
    const row = serials.get(issn) ?? names.get("期刊" + normalize(name)) ?? add("期刊", abbr, name);
    row.issn = issn;
    if (abbr !== row.abbr) row.evidence!.push(abbr);
    if (["ASOC", "SWEVO", "TCDS"].includes(abbr)) row.fields = ["AI for EDA"];
    if (["DT", "TETC", "Micro"].includes(abbr)) row.fields = ["体系结构", "EDA/物理设计"];
    register(row, name, abbr);
  }
  for (const row of rows) {
    if (row.kind !== "期刊") continue;
    const cas = casOf(row.issn);
    if (cas) {
      row.cas = `${cas.quartile}区`;
      row.casTop = cas.top;
      row.casMajor = cas.major;
    }
  }
  return rows;
}

export const ICE_VENUES = buildIceCatalog();
