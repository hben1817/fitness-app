// Workouts: run a saved routine, log kg and reps for every set,
// rest timer between sets, and a history of past workouts.

import * as store from "./store.js";
import * as xp from "./xp.js";
import { ROUTINES, routineById, repsText } from "./routines.js";
import { mountDemo, clipControls } from "./media.js";
import * as music from "./music.js";
import { esc, fmtNum, fmtDate, toast, beep, confirmInline, celebrate } from "./ui.js";

const st = () => store.get();
const active = () => st().meta.active;

function newId() {
  return crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random());
}
const fmtClock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const kgText = (kg) => `${Number(kg).toLocaleString(undefined, { maximumFractionDigits: 2 })} kg`;

function lastWorkout(routineId) {
  const list = st().workouts.filter((w) => w.routineId === routineId);
  return list[list.length - 1] || null;
}

function volumeOf(sets, routine) {
  let v = 0;
  for (const ex of routine.exercises) for (const s of sets[ex.id] || []) v += (s.kg || 0) * s.reps * (ex.sides || 1);
  return Math.round(v);
}

function startWorkout(routine) {
  const last = lastWorkout(routine.id);
  const sets = {};
  for (const ex of routine.exercises) {
    const prev = last?.sets[ex.id] || [];
    sets[ex.id] = Array.from({ length: ex.sets }, (_, i) => ({
      kg: prev[i]?.kg ?? prev[prev.length - 1]?.kg ?? "",
      reps: prev[i]?.reps ?? ex.reps[0],
      done: false,
    }));
  }
  st().meta.active = { id: newId(), routineId: routine.id, start: new Date().toISOString(), sets, prs: [] };
  store.save();
}

// ---------- Workouts list ----------
export function renderWorkouts(view, cleanups = []) {
  const act = active();
  const history = st().workouts.slice().reverse();
  view.innerHTML = `
    <h1 class="display">Workouts</h1>
    <p class="muted">Pick a routine, log the weight and reps of every set, and beat last time.</p>
    ${ROUTINES.map((r) => {
      const last = lastWorkout(r.id);
      const running = act && act.routineId === r.id;
      return `
      <section class="card routine-card">
        <div class="row-between"><h2>${esc(r.name)}</h2><span class="muted small">${r.exercises.length} exercises</span></div>
        <p class="muted small">${esc(r.about)}</p>
        <ol class="routine-list">${r.exercises.map((e, i) => `<li><span class="rl-fig" data-anim="${e.id}" aria-hidden="true"></span><span class="rl-text"><span>${i + 1}. ${esc(e.name)}</span><span class="muted small">${e.sets} × ${esc(repsText(e))}</span></span></li>`).join("")}</ol>
        <p class="small muted">${last ? `Last done ${esc(fmtDate(last.end))} · ${fmtNum(last.volume)} kg lifted` : "Not done yet"}</p>
        <a class="btn primary big" href="#/workout/${r.id}" data-start>${running ? "Resume workout" : "Start workout"}</a>
      </section>`;
    }).join("")}
    <div class="row-between section-title"><h2>History</h2><span class="muted small">${history.length} workout${history.length === 1 ? "" : "s"}</span></div>
    ${history.length ? `<ul class="history">${history.map((w) => {
      const r = routineById(w.routineId);
      const mins = Math.max(1, Math.round((new Date(w.end) - new Date(w.start)) / 60000));
      const nSets = Object.values(w.sets).reduce((a, l) => a + l.length, 0);
      return `
      <li>
        <details>
          <summary>
            <span><strong>${esc(fmtDate(w.end))}</strong> · ${esc(r ? r.name : "Workout")}</span>
            <span class="muted small">${mins} min · ${nSets} sets · ${fmtNum(w.volume)} kg · <span class="xp-pos">+${w.xp} XP</span></span>
          </summary>
          <ul class="history-sets">${(r ? r.exercises : []).filter((e) => (w.sets[e.id] || []).length).map((e) => `
            <li><span>${esc(e.name)}</span><span class="muted small">${w.sets[e.id].map((s) => `${s.kg ? kgText(s.kg) : "BW"} × ${s.reps}`).join(", ")}</span></li>`).join("")}
          </ul>
        </details>
      </li>`;
    }).join("")}</ul>` : `<p class="muted">Finished workouts show here, with every set you logged.</p>`}
  `;
  view.querySelectorAll("[data-anim]").forEach((box) => cleanups.push(mountDemo(box, box.dataset.anim)));
  view.querySelectorAll("[data-start]").forEach((a) => a.addEventListener("click", () => { if (music.prefs().on) music.start(); }));
}

// ---------- Active workout ----------
export function renderWorkout(view, routineId, cleanups) {
  const routine = routineById(routineId);
  if (!routine) return false;
  const act0 = active();
  if (act0 && act0.routineId !== routineId) {
    view.innerHTML = `
      <a class="back" href="#/workouts">← Workouts</a>
      <section class="card"><h1>Another workout is running</h1>
      <p>Finish or discard ${esc(routineById(act0.routineId)?.name || "it")} first.</p>
      <a class="btn primary" href="#/workout/${act0.routineId}">Go to it</a></section>`;
    return true;
  }
  if (!act0) startWorkout(routine);
  const last = lastWorkout(routine.id);

  view.innerHTML = `
    <a class="back" href="#/workouts">← Workouts</a>
    <section class="wk-head">
      <div><h1 class="display">${esc(routine.name)}</h1><p class="muted small" id="wk-sum"></p></div>
      <div class="wk-clock" aria-label="Workout time"><span id="wk-time">0:00</span></div>
    </section>
    <div class="music-bar">
      <button class="chip" id="mu-btn" aria-pressed="false">♪ Music off</button>
      <label class="mu-vol"><span class="sr">Music volume</span><input type="range" id="mu-vol" min="0" max="100" step="5"></label>
    </div>
    <div id="wk-list"></div>
    <div class="row wk-actions">
      <button class="btn primary big" id="wk-finish">Finish workout</button>
      <button class="btn ghost danger" id="wk-discard">Discard workout</button>
    </div>
    <div class="rest-bar" id="rest" hidden>
      <div class="rest-fill" id="rest-fill"></div>
      <span class="rest-label">Rest <strong id="rest-left">2:00</strong></span>
      <button class="chip" id="rest-plus">+30 s</button>
      <button class="chip" id="rest-skip">Skip</button>
    </div>
  `;

  const list = document.getElementById("wk-list");

  // ----- Music -----
  const muBtn = document.getElementById("mu-btn"), muVol = document.getElementById("mu-vol");
  const showMusic = () => {
    const on = music.isPlaying();
    muBtn.textContent = on ? "♪ Music on" : "♪ Music off";
    muBtn.setAttribute("aria-pressed", String(on));
    muBtn.classList.toggle("on", on);
  };
  muVol.value = Math.round(music.prefs().vol * 100);
  muBtn.addEventListener("click", () => music.toggle());
  muVol.addEventListener("input", () => music.setVolume(Number(muVol.value) / 100));
  cleanups.push(music.onChange(showMusic));
  showMusic();

  let figStops = [];
  cleanups.push(() => figStops.forEach((f) => f()));
  function draw() {
    figStops.forEach((f) => f());
    figStops = [];
    const a = active();
    let done = 0, total = 0;
    list.innerHTML = routine.exercises.map((ex, xi) => {
      const sets = a.sets[ex.id];
      const prev = last?.sets[ex.id] || [];
      const b = xp.bestWeighted(ex.id);
      sets.forEach((s) => { total++; if (s.done) done++; });
      return `
      <section class="card wk-ex ${sets.every((s) => s.done) ? "complete" : ""}">
        <div class="row-between"><h2>${xi + 1}. ${esc(ex.name)}</h2></div>
        <div class="wk-info">
          <div class="wk-fig" data-anim="${ex.id}" data-label="Animation of ${esc(ex.name)}, working muscles in red"></div>
          <div>
            <p class="small muted">${ex.sets} sets × ${esc(repsText(ex))} · rest ${ex.rest / 60} min</p>
            <p class="small muted"><span class="work-dot" aria-hidden="true"></span> ${esc(ex.muscles)}</p>
          </div>
        </div>
        <div class="row clip-ctl" data-clip="${ex.id}"></div>
        <p class="small">${prev.length ? `Last time: ${prev.map((s) => `${s.kg ? kgText(s.kg) : "BW"} × ${s.reps}`).join(", ")}` : "First time. Pick a weight you can lift with good form."}${b ? ` · Best: ${kgText(b.kg)} × ${b.reps}` : ""}</p>
        <div class="set-head" aria-hidden="true"><span>Set</span><span>kg</span><span>Reps${ex.sides === 2 ? " / side" : ""}</span><span></span></div>
        ${sets.map((s, si) => `
          <div class="set-row ${s.done ? "done" : ""}">
            <span class="set-n">${si + 1}</span>
            <input type="number" inputmode="decimal" min="0" max="500" step="0.5" value="${s.kg}" placeholder="0" data-ex="${ex.id}" data-i="${si}" data-f="kg" aria-label="${esc(ex.name)}, set ${si + 1}, weight in kg" ${s.done ? "disabled" : ""}>
            <input type="number" inputmode="numeric" min="0" max="200" step="1" value="${s.reps}" data-ex="${ex.id}" data-i="${si}" data-f="reps" aria-label="${esc(ex.name)}, set ${si + 1}, reps" ${s.done ? "disabled" : ""}>
            <button class="check ${s.done ? "on" : ""}" data-ex="${ex.id}" data-i="${si}" data-act="toggle" aria-label="${s.done ? "Undo" : "Done"}: ${esc(ex.name)}, set ${si + 1}" aria-pressed="${s.done}">✓</button>
          </div>`).join("")}
        <div class="row wk-set-actions">
          <button class="chip" data-ex="${ex.id}" data-act="add">+ Add set</button>
          ${sets.length > 1 && !sets[sets.length - 1].done ? `<button class="chip" data-ex="${ex.id}" data-act="remove">Remove last set</button>` : ""}
        </div>
      </section>`;
    }).join("");
    const vol = volumeOf(Object.fromEntries(Object.entries(a.sets).map(([k, v]) => [k, v.filter((s) => s.done)])), routine);
    list.querySelectorAll("[data-anim]").forEach((box) => figStops.push(mountDemo(box, box.dataset.anim, { label: box.dataset.label })));
    list.querySelectorAll("[data-clip]").forEach((c) => {
      const ex = routine.exercises.find((x) => x.id === c.dataset.clip);
      clipControls(c, ex.id, ex.name, draw, toast);
    });
    document.getElementById("wk-sum").textContent = `${done} of ${total} sets done · ${fmtNum(vol)} kg lifted`;
  }

  list.addEventListener("change", (e) => {
    const t = e.target;
    if (!t.dataset.f) return;
    const s = active().sets[t.dataset.ex][Number(t.dataset.i)];
    const v = Number(t.value);
    s[t.dataset.f] = t.value === "" ? "" : Math.max(0, t.dataset.f === "reps" ? Math.round(v) : Math.round(v * 2) / 2);
    store.save();
  });

  list.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-act]");
    if (!b) return;
    const a = active();
    const ex = routine.exercises.find((x) => x.id === b.dataset.ex);
    const sets = a.sets[ex.id];
    if (b.dataset.act === "add") {
      const l = sets[sets.length - 1];
      sets.push({ kg: l?.kg ?? "", reps: l?.reps ?? ex.reps[0], done: false });
    } else if (b.dataset.act === "remove") {
      sets.pop();
    } else if (b.dataset.act === "toggle") {
      const s = sets[Number(b.dataset.i)];
      if (s.done) {
        if (s.entryId) xp.deleteEntry(s.entryId);
        if (s.pr) a.prs = a.prs.filter((x) => x !== ex.id);
        s.done = false; s.entryId = null; s.pr = false;
      } else {
        const reps = Number(s.reps), kg = Number(s.kg) || 0;
        if (!(reps > 0)) return toast("Enter the reps first.");
        if (music.prefs().on && !music.isPlaying()) music.start();
        const res = xp.logWeightedSet(ex, kg, reps, !a.prs.includes(ex.id));
        s.done = true; s.kg = kg; s.reps = reps; s.entryId = res.entryId; s.pr = res.pr;
        if (res.pr) a.prs.push(ex.id);
        celebrate(res);
        const isLast = routine.exercises.every((x) => a.sets[x.id].every((q) => q.done));
        if (!isLast) startRest(ex.rest);
      }
    }
    store.save();
    draw();
  });

  // ----- Workout clock -----
  const tEl = document.getElementById("wk-time");
  const clock = setInterval(() => { tEl.textContent = fmtClock((Date.now() - new Date(active()?.start || Date.now())) / 1000); }, 1000);
  tEl.textContent = fmtClock((Date.now() - new Date(active().start)) / 1000);
  cleanups.push(() => clearInterval(clock));

  // ----- Rest timer -----
  const restEl = document.getElementById("rest");
  let restEnd = 0, restTotal = 0, restTimer = 0;
  function startRest(sec) {
    restTotal = sec; restEnd = Date.now() + sec * 1000; restEl.hidden = false; document.body.classList.add("resting");
    clearInterval(restTimer); tickRest(); restTimer = setInterval(tickRest, 250);
  }
  function stopRest() { clearInterval(restTimer); restEl.hidden = true; document.body.classList.remove("resting"); }
  function tickRest() {
    const left = Math.max(0, (restEnd - Date.now()) / 1000);
    document.getElementById("rest-left").textContent = fmtClock(Math.ceil(left));
    document.getElementById("rest-fill").style.width = `${(1 - left / restTotal) * 100}%`;
    if (left <= 0) { stopRest(); beep(); toast("Rest done. Next set."); }
  }
  document.getElementById("rest-plus").addEventListener("click", () => { restEnd += 30000; restTotal += 30; });
  document.getElementById("rest-skip").addEventListener("click", stopRest);
  cleanups.push(() => { clearInterval(restTimer); document.body.classList.remove("resting"); });

  // ----- Finish / discard -----
  document.getElementById("wk-finish").addEventListener("click", () => {
    const a = active();
    const doneSets = {};
    let n = 0;
    for (const ex of routine.exercises) {
      doneSets[ex.id] = a.sets[ex.id].filter((s) => s.done).map((s) => ({ kg: s.kg, reps: s.reps }));
      n += doneSets[ex.id].length;
    }
    if (!n) return toast("Tick at least one set first.");
    stopRest();
    music.stop();
    let gained = 0;
    for (const ex of routine.exercises) for (const s of a.sets[ex.id]) if (s.done && s.entryId) gained += st().xpLog.find((e) => e.id === s.entryId)?.xp || 0;
    const bonus = n >= 6 ? xp.logWorkoutBonus() : null;
    const workout = { id: a.id, routineId: routine.id, start: a.start, end: new Date().toISOString(), sets: doneSets, xp: gained + (bonus ? xp.WORKOUT_BONUS : 0), volume: volumeOf(doneSets, routine), prs: a.prs.slice() };
    st().workouts.push(workout);
    st().meta.active = null;
    store.save();
    location.hash = "#/workouts";
    setTimeout(() => {
      celebrate({ gained: workout.xp, levelUp: bonus?.levelUp || 0, groupUps: bonus?.groupUps || [], badges: bonus?.badges || [], workout: !!bonus, pr: false,
        extra: `${n} sets · ${fmtNum(workout.volume)} kg lifted${workout.prs.length ? ` · ${workout.prs.length} new record${workout.prs.length > 1 ? "s" : ""}` : ""}` });
    }, 50);
  });

  document.getElementById("wk-discard").addEventListener("click", (e) => {
    const b = e.currentTarget;
    if (!confirmInline(b)) return;
    const a = active();
    for (const ex of routine.exercises) for (const s of a.sets[ex.id]) if (s.entryId) xp.deleteEntry(s.entryId);
    st().meta.active = null;
    store.save();
    music.stop();
    toast("Workout discarded.");
    location.hash = "#/workouts";
  });

  draw();
  return true;
}
