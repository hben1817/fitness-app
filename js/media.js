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
