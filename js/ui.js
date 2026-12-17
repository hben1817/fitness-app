// Small helpers shared by every screen.

export const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export function fmtDate(iso) {
  return new Date(iso).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
}

export function fmtTime(sec) {
  const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
  return m ? `${m}:${String(s).padStart(2, "0")}` : `${s}s`;
}

export const fmtNum = (n) => Number(n).toLocaleString();

export function ago(iso) {
  if (!iso) return "Not trained yet";
  const days = Math.floor((startOfDay(new Date()) - startOfDay(new Date(iso))) / 86400000);
  return days <= 0 ? "Trained today" : days === 1 ? "Yesterday" : `${days} days ago`;
}
function startOfDay(d) { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; }

export function toast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove("show"), 2800);
}

export function beep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = 880;
    g.gain.value = 0.15;
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.25);
    o.onended = () => ctx.close();
  } catch {}
  if (navigator.vibrate) navigator.vibrate(200);
}

export function download(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Two-tap delete instead of a blocking browser dialog.
export function confirmInline(btn) {
  if (btn.dataset.armed) return true;
  btn.dataset.armed = "1";
  const old = btn.textContent;
  btn.textContent = "Delete?";
  btn.classList.add("armed");
  setTimeout(() => { delete btn.dataset.armed; btn.textContent = old; btn.classList.remove("armed"); }, 3000);
  return false;
}

/**
 * Show what a logged set earned. Big moments (level up, badge, quest, record)
 * get a card; a normal set gets a short toast.
 */
export function celebrate(res) {
  const lines = [];
  if (res.extra) lines.push(`<p>${esc(res.extra)}</p>`);
  if (res.levelUp) lines.push(`<p class="cel-big">Level ${res.levelUp}</p><p>You levelled up.</p>`);
  for (const g of res.groupUps || []) lines.push(`<p><strong>${esc(g.name)}</strong> reached level ${g.level}.</p>`);
  if (res.pr) lines.push(`<p>New personal best. <strong>+50 XP</strong> bonus.</p>`);
  if (res.workout) lines.push(`<p>Workout complete. <strong>+50 XP</strong> bonus.</p>`);
  if (res.quest) lines.push(`<p>Daily quest complete. <strong>+50 XP</strong>.</p>`);
  for (const b of res.badges || []) lines.push(`<p>Badge earned: <strong>${esc(b.name)}</strong></p>`);
  if (!lines.length) return toast(`+${res.gained} XP`);
  const box = document.getElementById("celebrate");
  box.innerHTML = `
    <div class="cel-card" role="dialog" aria-modal="true" aria-labelledby="cel-title">
      <p class="cel-xp" id="cel-title">+${res.gained} XP</p>
      ${lines.join("")}
      <button class="btn primary big" id="cel-ok">Keep going</button>
    </div>`;
  box.hidden = false;
  const ok = document.getElementById("cel-ok");
  ok.focus();
  const close = () => { box.hidden = true; box.innerHTML = ""; };
  ok.addEventListener("click", close);
  box.addEventListener("click", (e) => { if (e.target === box) close(); }, { once: true });
}
