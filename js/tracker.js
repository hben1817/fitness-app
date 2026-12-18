// Rep tracker screens: home, muscle group, log a set, quick log, progress.

import * as store from "./store.js";
import * as xp from "./xp.js";
import { GROUPS, groupById, exerciseById } from "./exercises.js";
import { LEVELS } from "./levels.js";
import { mountDemo, clipControls } from "./media.js";
import { ANIM } from "./exanim.js";
import { esc, fmtNum, fmtTime, ago, toast, beep, confirmInline, celebrate } from "./ui.js";

const ICON = {
  flame: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-4 2.5-5 .3 1.6 1 2.5 2 3 .5-3-.5-5.5.5-8z"/></svg>',
  trophy: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/></svg>',
  star: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l2.5 5 5.5.8-4 3.9.9 5.5-4.9-2.6-4.9 2.6.9-5.5-4-3.9 5.5-.8z"/></svg>',
};

const pct = (r) => `${Math.round(Math.min(1, Math.max(0, r)) * 100)}%`;

function lastTrained(groupId) {
  const list = xp.sets().filter((e) => e.group === groupId);
  return list.length ? list[list.length - 1].date : null;
}

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

// ---------- Home ----------
export function renderHome(view) {
  const lv = xp.overallLevel();
  const streak = store.streak();
  const week = xp.xpLastDays(7).reduce((a, d) => a + d.xp, 0);
  const q = xp.quest();
  const skill = store.currentLevel();

  view.innerHTML = `
    <section class="t-head">
      <div>
        <p class="muted small">${greeting()}</p>
        <h1 class="display">Level ${lv.level}</h1>
      </div>
      <span class="streak ${streak ? "" : "cold"}">${ICON.flame} ${streak} day streak</span>
    </section>

    <section class="card xp-card">
      <div class="row-between">
        <span class="xp-total">${fmtNum(xp.totalXP())} XP</span>
        <span class="muted small">${fmtNum(lv.toNext)} XP to level ${lv.level + 1}</span>
      </div>
      <div class="bar xp" role="progressbar" aria-label="Progress to the next level" aria-valuenow="${Math.round(lv.pct * 100)}" aria-valuemin="0" aria-valuemax="100"><span style="width:${pct(lv.pct)}"></span></div>
      <div class="pills">
        <span class="pill">Today +${fmtNum(xp.xpOnDay(store.dayKey()))} XP</span>
        <span class="pill">This week ${fmtNum(week)} XP</span>
        ${xp.streakMultiplier() > 1 ? `<span class="pill hot">Streak bonus +${Math.round((xp.streakMultiplier() - 1) * 100)}%</span>` : ""}
      </div>
    </section>

    <a class="card quest ${q.claimed ? "done" : ""}" href="#/group/${q.group.id}">
      <span class="quest-icon">${ICON.trophy}</span>
      <span class="quest-body">
        <span class="row-between"><strong>Daily quest: ${q.target} sets of ${esc(q.group.name.toLowerCase())}</strong><span class="quest-xp">${q.claimed ? "Done" : `+${xp.QUEST_BONUS} XP`}</span></span>
        <span class="bar thin blue"><span style="width:${pct(q.done / q.target)}"></span></span>
        <span class="small quest-sub">${q.done} of ${q.target} sets done${q.claimed ? ". Nice work." : ""}</span>
      </span>
    </a>

    <div class="row-between section-title">
      <h2>Muscle groups</h2>
      <span class="muted small">Tap to train</span>
    </div>
    <div class="group-grid">
      ${GROUPS.map((g) => {
        const gl = xp.groupLevel(g.id);
        return `
        <a class="group-card" href="#/group/${g.id}">
          <span class="row-between"><strong>${esc(g.name)}</strong><span class="lv">Lv ${gl.level}</span></span>
          <span class="bar thin"><span style="width:${pct(gl.pct)}"></span></span>
          <span class="muted small">${ago(lastTrained(g.id))}</span>
        </a>`;
      }).join("")}
    </div>

    <a class="card skill-card" href="#/skills">
      <span class="quest-icon orange">${ICON.star}</span>
      <span class="quest-body">
        <strong>Skill path: Handstand</strong>
        <span class="muted small">${skill ? `Level ${skill.number} of ${LEVELS.length}: ${esc(skill.name)}` : "Path complete"}. Sessions earn Shoulders XP.</span>
      </span>
    </a>
  `;
}

// ---------- Muscle group ----------
const MUSCLE_NAMES = { lats: "lats", traps: "upper back", lowback: "lower back", abs: "abs", obliques: "obliques", chest: "chest", shoulders: "shoulders", triceps: "triceps", biceps: "biceps", forearms: "forearms", glutes: "glutes", quads: "quads", hamstrings: "hamstrings", calves: "calves" };
export const workingMuscles = (exId) => (ANIM[exId]?.act || []).map((m) => MUSCLE_NAMES[m] || m);

function mountThumbs(view, cleanups) {
  view.querySelectorAll("[data-anim]").forEach((box) => {
    const id = box.dataset.anim;
    cleanups.push(mountDemo(box, id, { aspect: 4 / 3, label: box.dataset.label }));
  });
}

export function renderGroup(view, id, cleanups = []) {
  const g = groupById(id);
  if (!g) return false;
  const gl = xp.groupLevel(g.id);
  const groupSets = xp.sets().filter((e) => e.group === g.id);
  const totalReps = groupSets.filter((e) => e.type === "reps").reduce((a, e) => a + e.value, 0);

  view.innerHTML = `
    <a class="back" href="#/">← All muscle groups</a>
    <section class="group-head">
      <div class="ring" style="--p:${pct(gl.pct)}" aria-hidden="true"><div><span class="small muted">Level</span><strong>${gl.level}</strong></div></div>
      <div>
        <h1 class="display">${esc(g.name)}</h1>
        <p class="small">${fmtNum(gl.into)} / ${fmtNum(gl.need)} XP to level ${gl.level + 1}</p>
        <p class="muted small">${esc(g.about)}</p>
      </div>
    </section>
    <div class="mini-stats">
      <div><span>Sets this week</span><strong>${xp.setsInGroupSince(g.id, 7)}</strong></div>
      <div><span>Total reps</span><strong>${fmtNum(totalReps)}</strong></div>
      <div><span>Group XP</span><strong>${fmtNum(xp.groupXP(g.id))}</strong></div>
    </div>
    <h2>Exercises</h2>
    <ul class="ex-list">
      ${g.exercises.map((e) => {
        const b = xp.best(e.id);
        const list = xp.setsFor(e.id);
        const info = b ? `Best ${e.type === "hold" ? fmtTime(b) : `${b} reps`} · ${ago(list[list.length - 1].date).toLowerCase()}` : "Not tried yet";
        return `
        <li>
          <a class="ex-thumb" href="#/log/${e.id}" data-anim="${e.id}" data-label="Animation of ${esc(e.name)}" tabindex="-1" aria-hidden="true"></a>
          <div class="ex-text">
            <span class="ex-name">${esc(e.name)} <span class="mult">x${e.mult} XP</span></span>
            <span class="muted small">${e.type === "hold" ? "Timed hold · " : ""}${esc(info)}</span>
          </div>
          <a class="btn primary" href="#/log/${e.id}">Log</a>
        </li>`;
      }).join("")}
    </ul>
    <p class="muted small">Harder moves earn more XP. The badge next to each name shows its multiplier. Red muscles are the ones doing the work.</p>
  `;
  mountThumbs(view, cleanups);
  return true;
}

// ---------- Log a set ----------
export function renderLog(view, exId, cleanups) {
  const ex = exerciseById(exId);
  if (!ex) return false;
  const g = groupById(ex.group);
  const isHold = ex.type === "hold";
  const last = xp.setsFor(ex.id).slice(-1)[0];
  let value = last ? last.value : isHold ? 20 : 10;

  view.innerHTML = `
    <a class="back" href="#/group/${g.id}">← ${esc(g.name)}</a>
    <section>
      <h1 class="display">${esc(ex.name)} <span class="mult big">x${ex.mult} XP</span></h1>
      <p class="muted" id="best"></p>
    </section>
    <section class="ex-demo">
      <div class="ex-demo-fig" data-anim="${ex.id}" data-label="Animation of ${esc(ex.name)}, working muscles shown in red"></div>
      <p class="small"><span class="work-dot" aria-hidden="true"></span> Working muscles: ${esc(workingMuscles(ex.id).join(", "))}</p>
      <div class="row clip-ctl" id="clip-ctl"></div>
    </section>
    <section class="card counter-card">
      <span class="muted small">${isHold ? "Seconds held" : "Reps in this set"}</span>
      ${isHold ? `
        <div class="timer" id="timer" aria-live="polite">0s</div>
        <button class="btn primary" id="tbtn">Start timer</button>` : ""}
      <div class="counter">
        <button class="round" id="minus" aria-label="${isHold ? "One second less" : "One rep less"}">−</button>
        <label class="sr" for="val">${isHold ? "Seconds" : "Reps"}</label>
        <input id="val" class="count" type="number" inputmode="numeric" min="0" max="999" value="${value}">
        <button class="round plus" id="plus" aria-label="${isHold ? "One second more" : "One rep more"}">+</button>
      </div>
      <div class="chips-row">
        <button class="chip" data-add="${isHold ? 5 : 5}">+${isHold ? "5 s" : 5}</button>
        <button class="chip" data-add="${isHold ? 15 : 10}">+${isHold ? "15 s" : 10}</button>
        <button class="chip" data-reset>Reset</button>
      </div>
      <p class="pr-note" id="pr" hidden>New personal best! +${xp.PR_BONUS} XP bonus</p>
    </section>
    <button class="btn primary big add-set" id="add">Add set</button>
    <div class="row-between section-title">
      <h2>Today's sets</h2>
      <span class="xp-today" id="todayxp"></span>
    </div>
    <ul class="set-list" id="sets"></ul>
    <p class="muted small">Rest 60 to 90 seconds between sets. Stop on sharp or joint pain.</p>
  `;

  const input = document.getElementById("val");
  const addBtn = document.getElementById("add");

  function update() {
    value = Math.max(0, Math.min(999, Math.round(Number(input.value) || 0)));
    const p = xp.preview(ex.id, value);
    addBtn.textContent = value > 0 ? `Add set  ·  +${p.total} XP` : "Add set";
    document.getElementById("pr").hidden = !p.pr;
    const b = xp.best(ex.id);
    document.getElementById("best").textContent = b ? `Personal best: ${isHold ? fmtTime(b) : `${b} reps`} in one set` : "First time. Any set sets your first record.";
  }
  function setVal(v) { input.value = Math.max(0, Math.min(999, v)); update(); }

  function drawSets() {
    const today = xp.setsFor(ex.id).filter((e) => store.dayKey(e.date) === store.dayKey());
    document.getElementById("todayxp").textContent = today.length ? `+${today.reduce((a, e) => a + e.xp, 0)} XP` : "";
    document.getElementById("sets").innerHTML = today.length
      ? today.map((e, i) => `
        <li>
          <span>Set ${i + 1}</span>
          <strong>${xp.describeSet(e)}${e.pr ? ' <span class="tag">PR</span>' : ""}</strong>
          <span class="xp-pos">+${e.xp} XP</span>
          <button class="icon" data-del="${e.id}" aria-label="Delete set ${i + 1}">✕</button>
        </li>`).join("")
      : `<li class="empty muted">No sets yet today.</li>`;
  }

  input.addEventListener("input", update);
  document.getElementById("minus").addEventListener("click", () => setVal(value - 1));
  document.getElementById("plus").addEventListener("click", () => setVal(value + 1));
  view.querySelectorAll("[data-add]").forEach((b) => b.addEventListener("click", () => setVal(value + Number(b.dataset.add))));
  view.querySelector("[data-reset]").addEventListener("click", () => setVal(0));

  addBtn.addEventListener("click", () => {
    if (value <= 0) return toast(isHold ? "Hold for at least 1 second first." : "Add at least 1 rep first.");
    const res = xp.logSet(ex.id, value);
    celebrate(res);
    drawSets();
    update();
  });

  document.getElementById("sets").addEventListener("click", (e) => {
    const b = e.target.closest("[data-del]");
    if (!b || !confirmInline(b)) return;
    xp.deleteEntry(b.dataset.del);
    store.save();
    drawSets();
    update();
  });

  if (isHold) {
    const tEl = document.getElementById("timer"), tBtn = document.getElementById("tbtn");
    let startAt = 0, raf = 0, beeped = false;
    const target = xp.best(ex.id);
    const tick = () => {
      const s = (performance.now() - startAt) / 1000;
      tEl.textContent = fmtTime(s);
      if (target && !beeped && s > target) { beeped = true; beep(); tEl.classList.add("hit"); }
      raf = requestAnimationFrame(tick);
    };
    tBtn.addEventListener("click", () => {
      if (!startAt) {
        startAt = performance.now(); beeped = false; tEl.classList.remove("hit");
        tBtn.textContent = "Stop timer"; tick();
      } else {
        cancelAnimationFrame(raf);
        const s = Math.floor((performance.now() - startAt) / 1000);
        startAt = 0; tBtn.textContent = "Start timer"; tEl.classList.remove("hit");
        setVal(s);
      }
    });
    cleanups.push(() => cancelAnimationFrame(raf));
  }

  mountThumbs(view, cleanups);
  let demoStop = null;
  const demoBox = view.querySelector(".ex-demo-fig");
  clipControls(document.getElementById("clip-ctl"), ex.id, ex.name, () => {
    if (demoStop) demoStop();
    demoStop = mountDemo(demoBox, ex.id, { label: demoBox.dataset.label });
    cleanups.push(demoStop);
  }, toast);
  update();
  drawSets();
  return true;
}

// ---------- Quick log (the Log tab) ----------
export function renderQuick(view, cleanups = []) {
  const recent = [];
  for (const e of xp.sets().slice().reverse()) {
    if (!exerciseById(e.exId)) continue; // routine sets live in Workouts
    if (!recent.includes(e.exId)) recent.push(e.exId);
    if (recent.length === 5) break;
  }
  view.innerHTML = `
    <h1 class="display">Log a set</h1>
    ${recent.length ? `
      <h2>Recent</h2>
      <ul class="ex-list">
        ${recent.map((id) => {
          const e = exerciseById(id);
          return `<li><a class="ex-thumb" href="#/log/${e.id}" data-anim="${e.id}" tabindex="-1" aria-hidden="true"></a><div class="ex-text"><span class="ex-name">${esc(e.name)}</span><span class="muted small">${esc(groupById(e.group).name)}</span></div><a class="btn primary" href="#/log/${e.id}">Log</a></li>`;
        }).join("")}
      </ul>` : `<p class="muted">Pick a muscle group, then an exercise.</p>`}
    <h2>All muscle groups</h2>
    <div class="group-grid">
      ${GROUPS.map((g) => `<a class="group-card" href="#/group/${g.id}"><strong>${esc(g.name)}</strong><span class="muted small">${g.exercises.length} exercises</span></a>`).join("")}
    </div>
  `;
  mountThumbs(view, cleanups);
}

// ---------- Progress ----------
export function renderProgress(view) {
  const days = xp.xpLastDays(7);
  const max = Math.max(1, ...days.map((d) => d.xp));
  const week = days.reduce((a, d) => a + d.xp, 0);
  const bal = GROUPS.map((g) => ({ g, n: xp.setsInGroupSince(g.id, 7) }));
  const balMax = Math.max(1, ...bal.map((b) => b.n));
  const low = bal.filter((b) => b.n === Math.min(...bal.map((x) => x.n))).map((b) => b.g.name);
  const earned = xp.earnedBadges();
  const lv = xp.overallLevel();

  view.innerHTML = `
    <h1 class="display">Your progress</h1>
    <div class="mini-stats">
      <div><span>Level</span><strong>${lv.level}</strong></div>
      <div><span>Total XP</span><strong>${fmtNum(xp.totalXP())}</strong></div>
      <div><span>Sets logged</span><strong>${fmtNum(xp.sets().length)}</strong></div>
    </div>

    <section class="card">
      <div class="row-between"><strong>XP this week</strong><span class="xp-pos big">${fmtNum(week)}</span></div>
      <div class="week" role="img" aria-label="XP per day for the last 7 days: ${days.map((d) => `${d.date.toLocaleDateString(undefined, { weekday: "short" })} ${d.xp}`).join(", ")}">
        ${days.map((d, i) => `
          <div class="wk-col">
            <span class="wk-val">${d.xp || ""}</span>
            <span class="wk-bar ${i === 6 ? "today" : d.xp ? "" : "zero"}" style="height:${Math.max(4, Math.round((d.xp / max) * 90))}px"></span>
            <span class="wk-day">${d.date.toLocaleDateString(undefined, { weekday: "narrow" })}</span>
          </div>`).join("")}
      </div>
    </section>

    <section class="card">
      <strong>Muscle balance</strong>
      <p class="muted small">Sets in the last 7 days</p>
      <ul class="balance">
        ${bal.map((b) => `
          <li><span>${esc(b.g.name)}</span><span class="bar thin blue"><span style="width:${pct(b.n / balMax)}"></span></span><span class="num">${b.n}</span></li>`).join("")}
      </ul>
      ${xp.sets().length ? `<p class="muted small">${esc(low.join(", "))} ${low.length > 1 ? "are" : "is"} behind. The daily quest helps balance it.</p>` : ""}
    </section>

    <section class="card">
      <strong>Badges</strong>
      <p class="muted small">${earned.size} of ${xp.BADGES.length} earned</p>
      <ul class="badges">
        ${xp.BADGES.map((b) => `
          <li class="${earned.has(b.id) ? "on" : ""}">
            <span class="medal">${esc(b.icon)}</span>
            <span class="small">${esc(b.name)}</span>
            <span class="sr">${earned.has(b.id) ? "earned" : "not earned yet"}</span>
          </li>`).join("")}
      </ul>
    </section>
  `;
}
