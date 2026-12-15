import assert from "node:assert/strict";
import { CFP_ENTRIES } from "@/data/cfpDeadlines";
import { allGradedVenues } from "@/data/venueGrades";
import { getSubmissionSchedule, milestoneTime, beijingDate } from "@/lib/submissionSchedule";
import { filterVenues, referenceVenues, venueIdentity } from "@/lib/venueSearch";

const schedule = (name, time) => {
  const entry = CFP_ENTRIES.find((row) => row.abbr === name);
  assert.ok(entry, name);
  return getSubmissionSchedule(entry, Date.parse(time));
};

const ispass = schedule("ISPASS 2027", "2026-12-07T00:00:00+08:00");
assert.equal(ispass.phase, "upcoming");
assert.equal(ispass.next.type, "abstract");
assert.equal(ispass.next.date, "2026-12-11");
const registered = schedule("ISPASS 2027", "2026-12-14T00:00:00+08:00");
assert.equal(registered.phase, "registered");
assert.equal(registered.next.type, "paper");
assert.equal(registered.next.date, "2026-12-18");

const aoe = { date: "2026-12-18", time: "23:59", zone: "AoE" };
assert.equal(milestoneTime(aoe), Date.parse("2026-12-19T19:59:00+08:00"));
assert.equal(beijingDate(aoe), "2026-12-19");
assert.equal(beijingDate({ date: "2026-12-18" }), "2026-12-18");
assert.equal(beijingDate({ date: "2027-06-30", time: "24:00", zone: "UTC+8" }), "2027-07-01");
assert.equal(getSubmissionSchedule({}, Date.parse("2026-12-07T00:00:00+08:00")).phase, "pending");
assert.equal(schedule("ISCA 2027 · 工业赛道", "2026-12-07T19:58:00+08:00").next.type, "abstract");
assert.equal(schedule("ISCA 2027 · 工业赛道", "2026-12-07T20:00:00+08:00").phase, "registered");
assert.equal(schedule("VTS 2027 · Late-breaking", "2026-12-07T00:00:00+08:00").next.date, "2027-02-05");
assert.equal(schedule("TCAD", "2026-12-07T00:00:00+08:00").phase, "rolling");
assert.equal(getSubmissionSchedule({ milestones: [
  { type: "open", date: "2026-12-10", time: "08:00", zone: "UTC+8", label: "开放投稿" },
  { type: "paper", date: "2027-01-10", time: "09:00", zone: "UTC+8", label: "全文截稿" },
] }, Date.parse("2026-12-07T00:00:00+08:00")).next.type, "open");

const ice = allGradedVenues("集成电路科学与工程");
const cs = allGradedVenues("计算机科学与技术");
const search = (rows, query, filters = {}) => filterVenues(rows, { query, ...filters });
assert.equal(search(ice, "ＴＣＡＤ")[0].abbr, "TCAD");
assert.equal(search(ice, "02780070")[0].abbr, "TCAD");
assert.equal(search(ice, "cad integrated circuits")[0].abbr, "TCAD");
assert.equal(search(ice, "TCAD", { grade: "B-1" }).filter((row) => row.abbr === "TCAD").length, 1);
assert.deepEqual(search(ice, "TCAD")[0].matches, ["A-1", "B-1", "B-2"]);
assert.deepEqual(search(cs, "TCAD")[0].matches.filter(Boolean), ["B-1"]);
assert.equal(search(ice, "TCAD", { classification: "ccf", rank: "B" }).some((row) => row.abbr === "TCAD"), false);
assert.equal(search(cs, "NSREC")[0].grade, "");
const homonyms = search(ice, "TR").filter((row) => row.abbr === "TR");
assert.equal(homonyms.length, 2);
assert.equal(new Set(homonyms.map(venueIdentity)).size, 2);
assert.equal(search(ice, "FITEE")[0].cnNo, "33-1389/TP");
assert.equal(search(ice, "EITEE")[0].cnNo, "33-1389/TP");
assert.equal(filterVenues([...ice, ice.find((row) => row.abbr === "TCAD")], { query: "TCAD" })
  .filter((row) => row.abbr === "TCAD").length, 1);

const csReference = referenceVenues("计算机科学与技术");
assert.equal(search(csReference, "TR").filter((row) => row.abbr === "TR").length, 2);
assert.equal(search(csReference, "IEEE Transactions on Robotics")[0].grade, "");
assert.equal(search(ice, "NSREC", { classification: "ccf" }).length, 0);

assert.equal(schedule("FCCM 2027", "2027-01-11T12:00:00+08:00").next.type, "abstract");
assert.equal(schedule("FCCM 2027", "2027-01-11T20:00:00+08:00").phase, "registered");
assert.equal(search(csReference, "0140-3664")[0].name, "Computer Communications");
assert.equal(search(csReference, "Computer Communications")[0].name, "Computer Communications");
assert.equal(search(csReference, "SCIS")[0].ccf, "A");
assert.equal(search(csReference, "FSTTCS").filter((row) => row.abbr === "FSTTCS").length, 1);
assert.equal(search(csReference, "FSTTCS")[0].kind, "会议");

assert.equal(schedule("CHES 2027 · 第 3 期", "2026-12-07T00:00:00+08:00").next.date, "2027-02-15");
assert.equal(schedule("CHES 2027 · 第 4 期", "2026-12-07T00:00:00+08:00").phase, "closed");

console.log("degree guide: all passed");

const union = new Set([...search(ice, "", { grade: "A-2" }), ...search(ice, "", { grade: "A-3" })].map(venueIdentity));
assert.ok(union.size > 0);
assert.deepEqual(new Set(search(ice, "", { grades: ["A-2", "A-3"] }).map(venueIdentity)), union);
assert.deepEqual(new Set(search(ice, "", { grades: ["A-2", "A-3"], kinds: ["会议"] }).map(venueIdentity)),
  new Set([...search(ice, "", { grade: "A-2", kind: "会议" }), ...search(ice, "", { grade: "A-3", kind: "会议" })].map(venueIdentity)));
const externalUnion = new Set([...search(ice, "", { classification: "ccf", rank: "A" }), ...search(ice, "", { classification: "cas", rank: "2区" })].map(venueIdentity));
assert.deepEqual(new Set(search(ice, "", { external: [{ classification: "ccf", rank: "A" }, { classification: "cas", rank: "2区" }] }).map(venueIdentity)), externalUnion);
