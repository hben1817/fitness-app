// XP, levels, daily quest and badges.
// Every XP gain is one entry in state.xpLog:
//   { id, date, xp, reason: "set"|"skill"|"quest", group, exId?, type?, value?, pr? }

import * as store from "./store.js";
import { GROUPS, exerciseById } from "./exercises.js";
import { LEVELS } from "./levels.js";

export const PR_BONUS = 50;
export const QUEST_BONUS = 50;
export const QUEST_SETS = 3;

const log = () => store.get().xpLog;
const today = () => store.dayKey();

// ---------- Levels ----------
// XP needed to go from level L to L+1 = base + step * (L - 1)
function levelInfo(xp, base, step) {
  let level = 1, need = base, left = xp;
  while (left >= need) { left -= need; level++; need = base + step * (level - 1); }
  return { level, into: left, need, pct: need ? left / need : 0, toNext: need - left };
}
export const totalXP = () => log().reduce((a, e) => a + e.xp, 0);
export const groupXP = (g) => log().filter((e) => e.group === g).reduce((a, e) => a + e.xp, 0);
export const overallLevel = () => levelInfo(totalXP(), 100, 50);
export const groupLevel = (g) => levelInfo(groupXP(g), 60, 30);

export function xpOnDay(day) {
  return log().filter((e) => store.dayKey(e.date) === day).reduce((a, e) => a + e.xp, 0);
}
export function xpLastDays(n) {
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    out.push({ date: d, xp: xpOnDay(store.dayKey(d)) });
  }
  return out;
}

// ---------- Sets ----------
export const sets = () => log().filter((e) => e.reason === "set");
export const setsFor = (exId) => sets().filter((e) => e.exId === exId);
export const best = (exId) => setsFor(exId).reduce((m, e) => Math.max(m, e.value), 0);
export function setsInGroupSince(g, days) {
  const from = Date.now() - days * 86400000;
  return sets().filter((e) => e.group === g && new Date(e.date).getTime() >= from).length;
}
export const setsToday = (g) => sets().filter((e) => e.group === g && store.dayKey(e.date) === today()).length;

export function streakMultiplier() {
  const s = store.streak();
  return s >= 7 ? 1.2 : s >= 3 ? 1.1 : 1;
}

/** XP a set would earn, without saving it. */
export function preview(exId, value) {
  const ex = exerciseById(exId);
  if (!ex || value <= 0) return { base: 0, pr: false, total: 0 };
  const units = ex.type === "hold" ? Math.floor(value / 2) : value;
  const base = Math.round(units * ex.mult * streakMultiplier());
  const prev = best(exId);
  const pr = prev > 0 && value > prev;
  return { base, pr, total: base + (pr ? PR_BONUS : 0) };
}

function snapshot() {
  return { overall: overallLevel().level, groups: Object.fromEntries(GROUPS.map((g) => [g.id, groupLevel(g.id).level])) };
}

function newId() {
  return crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random());
}

/** Log a set. Returns what happened so the screen can celebrate it. */
export function logSet(exId, value) {
  const ex = exerciseById(exId);
  const before = snapshot();
  const p = preview(exId, value);
  log().push({ id: newId(), date: new Date().toISOString(), xp: p.total, reason: "set", group: ex.group, exId, type: ex.type, value, pr: p.pr });
  const quest = checkQuest();
  return finish(before, { gained: p.total + (quest ? QUEST_BONUS : 0), pr: p.pr, quest });
}

/** XP for a handstand path session: counts toward Shoulders. */
export function logSkillSession(level, values) {
  const before = snapshot();
  let xp = 20; // showing up
  for (const v of values) xp += level.pass.type === "hold" ? Math.floor(v / 2) * 3 : v * 2;
  xp = Math.round(xp * streakMultiplier());
  log().push({ id: newId(), date: new Date().toISOString(), xp, reason: "skill", group: "shoulders", levelId: level.id });
  return finish(before, { gained: xp, pr: false, quest: false });
}

// ---------- Weighted sets (routines) ----------
export const WORKOUT_BONUS = 50;
const wid = (id) => `w:${id}`;

/** Heaviest set so far for a routine exercise: { kg, reps } or null. */
export function bestWeighted(exId) {
  let b = null;
  for (const e of setsFor(wid(exId))) {
    if (!b || e.kg > b.kg || (e.kg === b.kg && e.reps > b.reps)) b = { kg: e.kg, reps: e.reps };
  }
  return b;
}

export function previewWeighted(ex, kg, reps) {
  if (!(reps > 0)) return { base: 0, pr: false, total: 0 };
  const sides = ex.sides || 1;
  const base = Math.round((reps * sides * 2 + Math.round((kg * reps * sides) / 10)) * streakMultiplier());
  const b = bestWeighted(ex.id);
  const pr = !!b && (kg > b.kg || (kg === b.kg && reps > b.reps));
  return { base, pr, total: base + (pr ? PR_BONUS : 0) };
}

/** Log one set of a routine exercise. allowPR: only one record bonus per exercise per workout. */
export function logWeightedSet(ex, kg, reps, allowPR = true) {
  const before = snapshot();
  const p = previewWeighted(ex, kg, reps);
  const pr = p.pr && allowPR;
  const xpGain = p.base + (pr ? PR_BONUS : 0);
  const id = newId();
  log().push({ id, date: new Date().toISOString(), xp: xpGain, reason: "set", group: ex.group, exId: wid(ex.id), type: "reps", value: reps * (ex.sides || 1), kg, reps, pr });
  const quest = checkQuest();
  const res = finish(before, { gained: xpGain + (quest ? QUEST_BONUS : 0), pr, quest });
  res.entryId = id;
  return res;
}

export function logWorkoutBonus() {
  const before = snapshot();
  log().push({ id: newId(), date: new Date().toISOString(), xp: WORKOUT_BONUS, reason: "workout", group: null });
  return finish(before, { gained: WORKOUT_BONUS, pr: false, quest: false, workout: true });
}

export function deleteEntry(id) {
  const st = store.get();
  st.xpLog = st.xpLog.filter((e) => e.id !== id);
}

function finish(before, res) {
  const after = snapshot();
  res.levelUp = after.overall > before.overall ? after.overall : 0;
  res.groupUps = GROUPS.filter((g) => after.groups[g.id] > before.groups[g.id]).map((g) => ({ name: g.name, level: after.groups[g.id] }));
  res.badges = newBadges();
  store.save();
  return res;
}

// ---------- Daily quest ----------
/** Train the group you have trained least in the last 7 days. Picked once per day. */
export function quest() {
  const st = store.get();
  const day = today();
  if (st.meta.quest?.day !== day) {
    const ranked = GROUPS.map((g) => ({ g, n: setsInGroupSince(g.id, 7) })).sort((a, b) => a.n - b.n);
    st.meta.quest = { day, group: ranked[0].g.id };
    store.save();
  }
  const g = GROUPS.find((x) => x.id === st.meta.quest.group);
  const done = setsToday(g.id);
  const claimed = log().some((e) => e.reason === "quest" && store.dayKey(e.date) === day);
  return { group: g, done: Math.min(done, QUEST_SETS), target: QUEST_SETS, claimed };
}

function checkQuest() {
  const q = quest();
  if (q.claimed || q.done < q.target) return false;
  log().push({ id: newId(), date: new Date().toISOString(), xp: QUEST_BONUS, reason: "quest", group: null });
  return true;
}

// ---------- Badges ----------
const totalReps = () => sets().filter((e) => e.type === "reps").reduce((a, e) => a + e.value, 0);
function groupsThisWeek() {
  return new Set(sets().filter((e) => Date.now() - new Date(e.date).getTime() < 7 * 86400000).map((e) => e.group)).size;
}

export const BADGES = [
  { id: "first-set", icon: "1", name: "First set", test: () => sets().length >= 1 },
  { id: "reps-100", icon: "100", name: "100 reps", test: () => totalReps() >= 100 },
  { id: "reps-1000", icon: "1K", name: "1,000 reps", test: () => totalReps() >= 1000 },
  { id: "first-pr", icon: "PR", name: "First record", test: () => sets().some((e) => e.pr) },
  { id: "streak-7", icon: "7d", name: "7-day streak", test: () => store.streak() >= 7 },
  { id: "streak-30", icon: "30d", name: "30-day streak", test: () => store.streak() >= 30 },
  { id: "group-5", icon: "L5", name: "A group at level 5", test: () => GROUPS.some((g) => groupLevel(g.id).level >= 5) },
  { id: "all-groups", icon: "6/6", name: "All groups in a week", test: () => groupsThisWeek() >= GROUPS.length },
  { id: "quest-1", icon: "Q", name: "First quest", test: () => log().some((e) => e.reason === "quest") },
  { id: "handstand-30", icon: "HS", name: "30 s handstand", test: () => store.isPassed(LEVELS.find((l) => l.id === "freestanding").id) },
];

export function earnedBadges() {
  return new Set(store.get().meta.badges || []);
}

function newBadges() {
  const st = store.get();
  const have = new Set(st.meta.badges || []);
  const fresh = BADGES.filter((b) => !have.has(b.id) && b.test());
  if (fresh.length) st.meta.badges = [...have, ...fresh.map((b) => b.id)];
  return fresh;
}

/** Re-check badges, for example after a restore. */
export function refreshBadges() {
  const fresh = newBadges();
  if (fresh.length) store.save();
  return fresh;
}

export function describeSet(e) {
  if (e.type === "hold") {
    const m = Math.floor(e.value / 60), s = e.value % 60;
    return m ? `${m}:${String(s).padStart(2, "0")}` : `${s} s`;
  }
  return `${e.value} reps`;
}
