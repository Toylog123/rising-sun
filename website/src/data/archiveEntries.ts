// Entries in the group archive; certificate images remain on their original host.
type Kind = "论文" | "专利" | "获奖";
export type ArchiveEntry = { id:string; kind:Kind; year:number; title:string; line:string; description:string; image?:string; pdf?:`https://${string}` | `/${string}`; officialUrl?:`https://${string}` };
export const archiveEntries: readonly ArchiveEntry[] = [
  { id:"award-2026", kind:"获奖", year:2026, title:"集成电路创新创业大赛 · 华中赛区二等奖", line:"第十届集创赛 · 七星微企业命题", description:"第十届全国大学生集成电路创新创业大赛华中赛区二等奖。", officialUrl:"https://univ.ciciec.com/h-nd-1090.html", image:"https://toylog123.github.io/honors/2026_%E9%9B%86%E6%88%90%E7%94%B5%E8%B7%AF%E5%88%9B%E6%96%B0%E5%88%9B%E4%B8%9A%E5%A4%A7%E8%B5%9B_%E5%8D%8E%E4%B8%AD%E8%B5%9B%E5%8C%BA%E4%BA%8C%E7%AD%89%E5%A5%96.jpg" },
  { id:"award-2025", kind:"获奖", year:2025, title:"EDA 精英挑战赛 · 全国三等奖", line:"中国研究生创“芯”大赛", description:"中国研究生创“芯”大赛·EDA 精英挑战赛全国三等奖。", officialUrl:"https://cpipc.acge.org.cn/cw/contestNews/detail/2c9080158ee9c272018f229208b610a6/2c9080179ac2cc93019addd36604182b?page=0", image:"https://toylog123.github.io/honors/2025_EDA%E7%B2%BE%E8%8B%B1%E6%8C%91%E6%88%98%E8%B5%9B_%E5%85%A8%E5%9B%BD%E4%B8%89%E7%AD%89%E5%A5%96.png" },
];
