// Your own demo clips. A video or GIF you pick for an exercise replaces its
// drawn animation. Clips are stored on this device only (IndexedDB): they are
// never uploaded, never in the repo, and not part of the backup file.

import { mountExercise } from "./anatomy.js";
import { ANIM } from "./exanim.js";

const DB = "rep-quest-media", STORE = "clips";
export const MAX_MB = 100;
let dbp = null;
const cache = new Map(); // exId -> Blob | null

function open() {
  if (!dbp) dbp = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbp;
}
async function tx(mode, fn) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const r = fn(t.objectStore(STORE));
    t.oncomplete = () => resolve(r && "result" in r ? r.result : undefined);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error);
  });
}

export async function getClip(exId) {
  if (cache.has(exId)) return cache.get(exId);
  try {
    const blob = (await tx("readonly", (s) => s.get(exId))) || null;
    cache.set(exId, blob);
    return blob;
  } catch {
    return null;
  }
}

export async function setClip(exId, file) {
  if (!file) return;
  if (!/^video\/|^image\/gif$/.test(file.type)) throw new Error("Pick a video or a GIF.");
  if (file.size > MAX_MB * 1024 * 1024) throw new Error(`That file is over ${MAX_MB} MB. Trim it or pick a shorter clip.`);
  const blob = new Blob([await file.arrayBuffer()], { type: file.type });
  await tx("readwrite", (s) => s.put(blob, exId));
  cache.set(exId, blob);
}

export async function removeClip(exId) {
  await tx("readwrite", (s) => s.delete(exId));
  cache.set(exId, null);
}

/**
 * Show the demo for an exercise in `box`: your clip if you added one,
 * otherwise the drawn animation. Returns a stop() function.
 */
export function mountDemo(box, exId, opts = {}) {
  let stop = () => {}, url = null, dead = false;
  const zoom = opts.zoom ?? (box.tagName !== "A" && !box.classList.contains("rl-fig"));
  if (zoom && !box.dataset.zoomWired) {
    box.dataset.zoomWired = "1";
    box.classList.add("zoomable");
    box.setAttribute("role", "button");
    box.setAttribute("tabindex", "0");
    box.setAttribute("aria-label", `${opts.label || "Exercise demo"}. Open full screen`);
    const go = () => openViewer(box.dataset.anim || exId, opts.label);
    box.addEventListener("click", go);
    box.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
  }
  box.classList.remove("has-clip");
  getClip(exId).then((blob) => {
    if (dead) return;
    if (blob) {
      url = URL.createObjectURL(blob);
      box.textContent = "";
      box.classList.add("has-clip");
      if (blob.type === "image/gif") {
        const img = document.createElement("img");
        img.src = url;
        img.alt = opts.label || "Your demo clip";
        box.appendChild(img);
      } else {
        const v = document.createElement("video");
        Object.assign(v, { src: url, muted: true, loop: true, autoplay: true, playsInline: true });
        v.setAttribute("playsinline", "");
        v.setAttribute("muted", "");
        v.setAttribute("aria-label", opts.label || "Your demo clip");
        box.appendChild(v);
        v.play().catch(() => {});
      }
    } else {
      stop = mountExercise(box, ANIM[exId], opts);
    }
  });
  return () => { dead = true; stop(); if (url) URL.revokeObjectURL(url); };
}

// ---------- Full screen viewer ----------
let closeViewer = null;

/** Show an exercise demo (your clip or the animation) filling the screen. */
export async function openViewer(exId, label = "") {
  if (closeViewer) closeViewer();
  const blob = await getClip(exId);
  const layer = document.createElement("div");
  layer.className = "viewer";
  layer.setAttribute("role", "dialog");
  layer.setAttribute("aria-modal", "true");
  layer.setAttribute("aria-label", label || "Exercise demo");
  layer.innerHTML = `
    <div class="viewer-stage"></div>
    <div class="viewer-bar">
      ${blob && blob.type !== "image/gif" ? `<button class="chip" data-speed>Slow motion</button><button class="chip" data-native>Phone full screen</button>` : ""}
      ${blob ? `<button class="chip" data-rotate aria-pressed="false">⟳ Rotate</button>` : ""}
      <button class="chip viewer-close" data-close aria-label="Close full screen">✕ Close</button>
    </div>`;
  document.body.appendChild(layer);
  document.body.classList.add("viewing");
  const stage = layer.querySelector(".viewer-stage");
  let stop = () => {}, url = null, video = null;

  if (blob) {
    url = URL.createObjectURL(blob);
    if (blob.type === "image/gif") {
      const img = document.createElement("img");
      img.src = url; img.alt = label || "Your demo clip";
      stage.appendChild(img);
    } else {
      video = document.createElement("video");
      Object.assign(video, { src: url, muted: true, loop: true, autoplay: true, playsInline: true });
      video.setAttribute("playsinline", ""); video.setAttribute("muted", "");
      stage.appendChild(video);
      video.play().catch(() => {});
    }
  } else {
    const box = document.createElement("div");
    box.className = "viewer-fig";
    stage.appendChild(box);
    const aspect = Math.max(0.5, Math.min(2, window.innerWidth / Math.max(1, window.innerHeight - 70)));
    stop = mountExercise(box, ANIM[exId], { aspect, label });
  }

  const close = () => {
    stop();
    if (url) URL.revokeObjectURL(url);
    layer.remove();
    document.body.classList.remove("viewing");
    document.removeEventListener("keydown", onKey);
    closeViewer = null;
  };
  const onKey = (e) => { if (e.key === "Escape") close(); };
  document.addEventListener("keydown", onKey);
  closeViewer = close;

  layer.querySelector("[data-close]").addEventListener("click", close);
  stage.addEventListener("click", (e) => { if (!video) close(); else if (e.target === stage) close(); });
  const speed = layer.querySelector("[data-speed]");
  if (speed) speed.addEventListener("click", () => {
    const slow = video.playbackRate === 1;
    video.playbackRate = slow ? 0.5 : 1;
    speed.textContent = slow ? "Normal speed" : "Slow motion";
    speed.setAttribute("aria-pressed", String(slow));
  });
  const native = layer.querySelector("[data-native]");
  if (native) native.addEventListener("click", () => {
    try {
      if (video.requestFullscreen) video.requestFullscreen().catch(() => {});
      else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen();
    } catch {}
  });
  const rot = layer.querySelector("[data-rotate]");
  if (rot) rot.addEventListener("click", () => {
    const on = !layer.classList.contains("rotated");
    layer.classList.toggle("rotated", on);
    rot.setAttribute("aria-pressed", String(on));
    // fit the turned content to the screen
    stage.style.setProperty("--rw", `${stage.clientHeight}px`);
    stage.style.setProperty("--rh", `${stage.clientWidth}px`);
  });
  layer.querySelector("[data-close]").focus();
}

/**
 * Wire an "Add my video" / "Remove my video" control.
 * `onChange` re-renders the demo after a change.
 */
export function clipControls(container, exId, name, onChange, toast) {
  const draw = async () => {
    const has = !!(await getClip(exId));
    container.innerHTML = `
      <label class="chip clip-btn">${has ? "Change my video" : "Use my own video"}
        <input type="file" accept="video/*,image/gif" hidden aria-label="Pick a video or GIF for ${name.replace(/"/g, "")}">
      </label>
      ${has ? `<button class="chip" data-clip-remove>Back to the animation</button>` : ""}`;
    container.querySelector("input").addEventListener("change", async (e) => {
      const f = e.target.files[0];
      if (!f) return;
      try {
        await setClip(exId, f);
        toast("Your video is saved on this phone.");
      } catch (err) {
        toast(err.message || "Could not save that file.");
      }
      draw();
      onChange();
    });
    const rm = container.querySelector("[data-clip-remove]");
    if (rm) rm.addEventListener("click", async () => {
      await removeClip(exId);
      toast("Back to the animation.");
      draw();
      onChange();
    });
  };
  draw();
}
