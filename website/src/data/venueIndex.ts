// 1401 使用分表逐项匹配目录。其他学科保留旧数据来源。

import { ICE_VENUES as ALL_VENUES } from "./iceCatalog";
import { CCF_INDEX } from "./ccfFull";
import { buildCatalog } from "./venueFull";

export * from "./venueCatalog";
export { CCF_DOMAINS } from "./ccfFull";
export { CAS_TABLE, CSEE_TABLE, cseeOf, CORE_ABBRS, CN_ABBRS, TIER1_ABBRS } from "./venueFull";
export { CSEE_ENTRIES, CSEE_STATS } from "./cseeFull";

import { VENUES as BASE_VENUES } from "./venueCatalog";

const built = buildCatalog({ ccfIndex: CCF_INDEX, baseRows: BASE_VENUES });

export const LEGACY_VENUES = built.rows;
export { ALL_VENUES };

export const CATALOG_STATS = {
  total: ALL_VENUES.length,
  journals: ALL_VENUES.filter((v) => v.kind === "期刊").length,
  conferences: ALL_VENUES.filter((v) => v.kind === "会议").length,
  fromCcf: ALL_VENUES.filter(v => v.ccf).length,
  ccfA: ALL_VENUES.filter((v) => v.ccf === "A").length,
  ccfB: ALL_VENUES.filter((v) => v.ccf === "B").length,
  ccfC: ALL_VENUES.filter((v) => v.ccf === "C").length,
  cas: ALL_VENUES.filter((v) => v.cas).length,
  csee: ALL_VENUES.filter((v) => v.csee).length,
};