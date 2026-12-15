import { allGradedVenues, gradeRank, graderFor, type GradeId, type GradedVenue } from "@/data/venueGrades";
import { ALL_VENUES } from "@/data/venueIndex";
import type { ProgramId } from "@/store/tasks";
import type { FieldTag, VenueKind } from "@/data/venueCatalog";

export const CLASSIFICATIONS = {
  ccf: { label: "CCF 国际目录", ranks: ["A", "B", "C"] },
  cas: { label: "中科院大类分区", ranks: ["1区", "2区", "3区", "4区"] },
  ccftj: { label: "CCF 计算领域期刊", ranks: ["T1", "T2", "T3"] },
  csee: { label: "中国电子学会期刊", ranks: ["T1", "T2", "T3"] },
  cie: { label: "中国电子学会会议", ranks: ["I 类", "II 类", "III 类"] },
} as const;

export type Classification = keyof typeof CLASSIFICATIONS;

interface VenueFilters {
  query: string;
  kind?: VenueKind;
  field?: FieldTag;
  grade?: GradeId;
  classification?: Classification;
  rank?: string;
  kinds?: readonly VenueKind[];
  fields?: readonly FieldTag[];
  grades?: readonly GradeId[];
  external?: readonly { classification: Classification; rank?: string }[];
}

function normalize(value: string): string {
  return value.normalize("NFKD").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
}

export function venueIdentity(row: Pick<GradedVenue, "kind" | "name">): string {
  return `${row.kind}:${normalize(row.name)}`;
}

/** A shared serial needs a corroborating title. Legacy rows reuse some serials for unrelated entries. */
function matchingTitle(a: string, b: string): boolean {
  a = normalize(a);
  b = normalize(b);
  return a === b || (Math.min(a.length, b.length) >= 12 && (a.includes(b) || b.includes(a)));
}

/** 外部目录补全可查询身份。未收进本学科快照的刊会保留待核。 */
export function referenceVenues(program: ProgramId): GradedVenue[] {
  const rows = allGradedVenues(program);
  if (program === "集成电路科学与工程") return rows;

  const currentByName = new Map(ALL_VENUES.map((row) => [venueIdentity(row), row]));
  const currentBySerial = new Map(ALL_VENUES.filter((row) => row.issn).map((row) => [row.issn, row]));
  const gradeForProgram = graderFor(program);
  const canonical = new Map<string, GradedVenue>();

  for (const original of rows) {
    const known = currentByName.get(venueIdentity(original))
      ?? (original.source === "ccf" && original.kind === "期刊"
        ? currentByName.get(venueIdentity({ ...original, kind: "会议" })) : undefined);
    const serialMatch = currentBySerial.get(original.issn);
    const serialIsOtherVenue = serialMatch && !matchingTitle(original.name, serialMatch.name);
    const identityMatch = known ?? (serialIsOtherVenue ? undefined : serialMatch);
    let row = original;
    if (identityMatch && identityMatch.kind !== row.kind) {
      row = { ...row, kind: identityMatch.kind, issn: undefined, cas: undefined, casTop: undefined, casMajor: undefined, ccfTj: undefined, csee: undefined };
      const grade = gradeForProgram(row);
      row = { ...row, grade, matches: grade ? [grade] : [] };
    } else if (serialIsOtherVenue) {
      row = { ...row, issn: known?.issn, cas: known?.cas, casTop: known?.casTop, casMajor: known?.casMajor, csee: known?.csee };
      const grade = gradeForProgram(row);
      row = { ...row, grade, matches: grade ? [grade] : [] };
    }

    const key = venueIdentity(identityMatch ?? row);
    const previous = canonical.get(key);
    // Keep the source used by the existing academic mapping when alternate names describe the same entity.
    const preferred = previous && (previous.source === "verified" || row.source !== "verified") ? previous : row;
    const aliases = [row.abbr, row.name, ...(row.aliases ?? []), ...(previous?.aliases ?? [])];
    if (identityMatch) aliases.push(identityMatch.abbr, identityMatch.name, ...(identityMatch.aliases ?? []));
    canonical.set(key, { ...preferred, aliases: [...new Set(aliases)] });
  }

  return [
    ...canonical.values(),
    ...ALL_VENUES.filter((row) => !canonical.has(venueIdentity(row)))
      .map((row) => ({ ...row, grade: "" as const, matches: [] })),
  ];
}

function externalRank(row: GradedVenue, classification: Classification): string | undefined {
  if (classification === "ccf") return row.ccf;
  if (classification === "cas") return row.cas;
  if (classification === "ccftj") return row.ccfTj;
  if (classification === "csee") return row.csee;
  return row.cieRank ? CLASSIFICATIONS.cie.ranks[row.cieRank - 1] : undefined;
}

function searchRank(row: GradedVenue, query: string, tokens: string[]): number {
  if (!query) return 0;

  const identifiers = [row.abbr, row.name, row.issn, row.cnNo, ...(row.aliases ?? [])]
    .filter((value): value is string => Boolean(value))
    .map(normalize);
  if (identifiers.includes(query)) return 0;
  if (identifiers.some((value) => value.startsWith(query))) return 1;
  if (identifiers.some((value) => value.includes(query))) return 2;
  if (tokens.every((token) => identifiers.some((value) => value.includes(token)))) return 3;
  return -1;
}

export function filterVenues(rows: GradedVenue[], filters: VenueFilters): GradedVenue[] {
  const { classification, rank, field, grade, kind } = filters;
  const query = normalize(filters.query);
  const tokens = filters.query.trim().split(/[\s,，]+/).map(normalize).filter(Boolean);
  const results = rows.flatMap((row) => {
    if (kind && row.kind !== kind) return [];
    if (field && !row.fields.includes(field)) return [];
    if (grade === "" && row.grade) return [];
    if (grade && !row.matches.includes(grade)) return [];
    if (filters.kinds?.length && !filters.kinds.includes(row.kind)) return [];
    if (filters.fields?.length && !filters.fields.some((f) => row.fields.includes(f))) return [];
    if (filters.grades?.length && !filters.grades.some((g) => g ? row.matches.includes(g) : !row.grade)) return [];
    if (filters.external?.length && !filters.external.some(({ classification, rank }) => {
      const value = externalRank(row, classification);
      return Boolean(value && (!rank || value === rank));
    })) return [];
    if (classification) {
      const value = externalRank(row, classification);
      if (!value || (rank && value !== rank)) return [];
    }
    const order = searchRank(row, query, tokens);
    return order < 0 ? [] : [{ row, order }];
  });

  results.sort((a, b) =>
    a.order - b.order || gradeRank(a.row.grade) - gradeRank(b.row.grade) ||
    a.row.abbr.localeCompare(b.row.abbr, "zh") || a.row.name.localeCompare(b.row.name, "zh"),
  );
  const seen = new Set<string>();
  return results.flatMap(({ row }) => {
    const identity = venueIdentity(row);
    if (seen.has(identity)) return [];
    seen.add(identity);
    return [row];
  });
}
