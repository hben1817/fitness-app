// Keyframes for every tracker exercise, drawn by anatomy.js.
// Coordinates: floor at y = 285, figure faces right unless lying on its back
// (head to the left). Each limb is { to: [x, y] } (end point: wrist or ankle),
// with b = elbow/knee bend direction and t = hand/foot angle (0 up, 90 right).

import { G, bodyLine } from "./anatomy.js";

const WY = G - 3;      // wrist on the floor
const TOE = G - 14;    // ankle height when on the toes (plank)
const FLAT = G - 5;    // ankle height with the foot flat

const k = (hip, sh, limbs, head) => ({ hip, sh, head, ...limbs });
const arms = (n, f, b = 1, t) => ({ aN: { to: n, b, t }, aF: { to: f ?? [n[0] + 4, n[1]], b, t } });
const legs = (n, f, b = -1, t = 90) => ({ lN: { to: n, b, t }, lF: { to: f ?? [n[0] + 3, n[1] - 1], b, t } });
const shift = (key, dx, dy) => {
  const m = (p) => [p[0] + dx, p[1] + dy];
  const out = { ...key, hip: m(key.hip), sh: m(key.sh) };
  for (const n of ["aN", "aF", "lN", "lF"]) out[n] = { ...key[n], to: m(key[n].to) };
  return out;
};

// ---------- Push-up family ----------
function pushupKeys({ wristY = WY, ankle = [80, TOE], top = 64, bottom = 30, footT = 165, wristDX = -6 } = {}) {
  const hi = bodyLine(ankle, wristY - top);
  const lo = bodyLine(ankle, wristY - bottom);
  const w = [hi.sh[0] + wristDX, wristY];
  const limbs = { ...arms(w, [w[0] + 4, wristY], 1, 90), ...legs(ankle, [ankle[0] + 3, ankle[1] - 1], -1, footT) };
  return [k(hi.hip, hi.sh, limbs), k(lo.hip, lo.sh, limbs)];
}
const pushupAnim = (act, opts, props) => ({ act, keys: pushupKeys(opts), seq: [[0, 250], [1, 120]], move: 650, props });

const plankTop = (ankle = [80, TOE]) => pushupKeys({ ankle })[0];

// ---------- Hanging (pull-up bar) ----------
const BAR = 20;
const hangKey = (dx = 0, lift = 0) => k([182 + dx, 154 - lift], [186, 92 - lift],
  { ...arms([190, BAR + 7], [194, BAR + 7], -1, 0), ...legs([164 + dx * 2, 250 - lift], [160 + dx * 2, 248 - lift], 1, 175) }, 0);
const pullTop = k([160, 102], [164, 40], { ...arms([194, BAR + 7], [198, BAR + 7], -1, 0), ...legs([148, 198], [144, 196], 1, 175) }, -4);
const barProp = [{ type: "bar", x1: 110, x2: 270, y: BAR }];

// ---------- Standing ----------
const standKey = (dy = 0, armsTo) => k([176, 176 + dy], [178, 114 + dy],
  { ...arms(armsTo ?? [182, 182 + dy], null, -1, 180), ...legs([180, FLAT + Math.min(0, dy)], [183, FLAT - 1 + Math.min(0, dy)], -1, 90) }, 0);
const squatBottom = k([146, 226], [182, 177], { ...arms([250, 180], [253, 181], -1, 90), ...legs([180, FLAT], [183, FLAT - 1], -1, 90) }, 20);

const db = (to, b = -1, t = 0) => ({ to, b, t, db: true });
const STAND_LEGS = legs([180, FLAT], [183, FLAT - 1], -1, 90);

const ROUTINE_ANIM = {
  "lat-lunge-press": (() => {
    const stand = k([176, 176], [178, 114], { aN: db([196, 112], -1, 0), aF: { to: [182, 182], b: -1, t: 180 }, ...STAND_LEGS }, 0);
    const lunge = k([150, 222], [176, 166], { aN: db([196, 164], -1, 0), aF: { to: [168, 226], b: -1, t: 180 }, lN: { to: [182, FLAT], b: -1, t: 90 }, lF: { to: [236, FLAT], b: -1, t: 90 } }, 15);
    const press = k([176, 176], [178, 114], { aN: db([181, 48], -1, 0), aF: { to: [182, 182], b: -1, t: 180 }, ...STAND_LEGS }, 0);
    return { act: ["quads", "glutes", "shoulders", "triceps"], keys: [stand, lunge, press], seq: [[0, 150], [1, 250], [0, 100], [2, 350]], move: 650 };
  })(),
  "rdl": {
    act: ["hamstrings", "glutes", "lowback", "forearms"], seq: [[0, 250], [1, 200]], move: 900,
    keys: [
      k([176, 176], [178, 114], { aN: db([186, 182], -1, 180), aF: db([189, 182], -1, 180), ...STAND_LEGS }, 0),
      k([146, 186], [205, 167], { aN: db([205, 233], -1, 180), aF: db([208, 233], -1, 180), ...STAND_LEGS }, 80),
    ],
  },
  "gorilla-row": (() => {
    const L2 = { lN: { to: [222, FLAT], b: -1, t: 90 }, lF: { to: [128, FLAT], b: -1, t: 90 } };
    const hang = [230, 246], hang2 = [233, 246], row = [212, 196], row2 = [215, 196];
    const base = k([170, 196], [230, 180], { aN: db(hang, -1, 180), aF: db(hang2, -1, 180), ...L2 }, 85);
    const rowN = { ...base, aN: db(row, 1, 180) };
    const rowF = { ...base, aF: db(row2, 1, 180) };
    return { act: ["lats", "traps", "biceps", "hamstrings"], keys: [base, rowN, rowF], seq: [[0, 100], [1, 250], [0, 100], [2, 250]], move: 550 };
  })(),
  "incline-db-press": {
    act: ["chest", "shoulders", "triceps"], seq: [[0, 200], [1, 250]], move: 850,
    props: [{ type: "incline", x: 150, y: 228, w: 80, ang: 315, len: 110 }],
    keys: [
      k([162, 218], [118, 174], { aN: db([140, 158], 1, 0), aF: db([143, 158], 1, 0), ...legs([238, FLAT], [241, FLAT - 1], -1, 90) }, 320),
      k([162, 218], [118, 174], { aN: db([122, 108], 1, 0), aF: db([125, 108], 1, 0), ...legs([238, FLAT], [241, FLAT - 1], -1, 90) }, 320),
    ],
  },
  "db-pullover": {
    act: ["lats", "chest", "serratus", "abs"], seq: [[0, 250], [1, 250]], move: 1100,
    props: [{ type: "box", x: 80, y: 228, w: 150 }],
    keys: [
      k([176, 216], [114, 214], { aN: db([116, 148], -1, 0), aF: db([119, 148], -1, 0), ...legs([252, FLAT], [255, FLAT - 1], -1, 90) }, 270),
      k([176, 216], [114, 214], { aN: db([50, 226], -1, 265), aF: db([53, 226], -1, 265), ...legs([252, FLAT], [255, FLAT - 1], -1, 90) }, 270),
    ],
  },
  "core-halo": (() => {
    const kneel = { lN: { to: [124, G - 7], b: -1, t: 262 }, lF: { to: [121, G - 8], b: -1, t: 262 } };
    const at = (w, b) => k([176, 224], [178, 162], { aN: db(w, b, 0), aF: db([w[0] + 3, w[1]], b, 0), ...kneel }, 0);
    return { act: ["abs", "obliques", "shoulders"], keys: [at([206, 138], -1), at([184, 110], -1), at([156, 132], 1)], seq: [[0, 80], [1, 0], [2, 80], [1, 0]], move: 520 };
  })(),
};

export const ANIM = {
  // ----- Shoulders -----
  "pike-pushup": {
    act: ["shoulders", "triceps", "traps"], seq: [[0, 300], [1, 150]], move: 850,
    keys: [
      k([150, 190], [201, 222], { ...arms([225, WY], [229, WY], 1, 90), ...legs([100, G - 8], [103, G - 9], -1, 120) }, 150),
      k([172, 213], [222, 250], { ...arms([225, WY], [229, WY], 1, 90), ...legs([100, G - 8], [103, G - 9], -1, 120) }, 168),
    ],
  },
  "wall-walk": {
    act: ["shoulders", "triceps", "traps", "abs"], props: [{ type: "wall", x: -200, w: 248 }],
    seq: [[0, 450], [1, 0], [2, 900], [1, 0]], move: 950,
    keys: [
      (() => { const b = bodyLine([62, TOE], WY - 64); return k(b.hip, b.sh, { ...arms([b.sh[0] - 6, WY], null, 1, 90), ...legs([62, TOE], [65, TOE - 1], -1, 165) }); })(),
      k([108, 168], [146, 216], { ...arms([150, WY], [154, WY], 1, 90), ...legs([62, 76], [64, 75], 1, 255) }, 150),
      k([80, 154], [84, 216], { ...arms([84, WY], [88, WY], 1, 90), ...legs([70, 52], [72, 51], 1, 270) }, 182),
    ],
  },
  "chest-wall-hold": {
    act: ["shoulders", "triceps", "traps", "abs", "forearms"], props: [{ type: "wall", x: -200, w: 248 }],
    seq: [[0, 700], [1, 700]], move: 1100,
    keys: [
      k([79, 154], [82, 216], { ...arms([82, WY], [86, WY], 1, 90), ...legs([72, 52], [74, 53], 1, 270) }, 182),
      k([79, 150], [82, 212], { ...arms([82, WY], [86, WY], 1, 90), ...legs([72, 48], [74, 49], 1, 270) }, 182),
    ],
  },
  "shoulder-taps": (() => {
    const base = plankTop();
    const tapN = { ...base, aN: { ...base.aN, to: [base.sh[0] - 4, base.sh[1] + 8], t: 300 } };
    const tapF = { ...base, aF: { ...base.aF, to: [base.sh[0] - 2, base.sh[1] + 8], t: 300 } };
    return { act: ["shoulders", "abs", "obliques"], keys: [base, tapN, tapF], seq: [[0, 120], [1, 220], [0, 120], [2, 220]], move: 420 };
  })(),
  "plank-down-dog": {
    act: ["shoulders", "abs", "hamstrings"], seq: [[0, 400], [1, 500]], move: 900,
    keys: [
      (() => { const b = bodyLine([80, TOE], WY - 64); return k(b.hip, b.sh, { ...arms([225, WY], [229, WY], 1, 90), ...legs([80, TOE], [83, TOE - 1], -1, 165) }); })(),
      k([140, 190], [182, 236], { ...arms([225, WY], [229, WY], 1, 90), ...legs([80, TOE + 2], [83, TOE + 1], -1, 130) }, 160),
    ],
  },

  // ----- Chest -----
  "pushup": pushupAnim(["chest", "triceps", "shoulders", "abs"]),
  "wide-pushup": pushupAnim(["chest", "shoulders"]),
  "incline-pushup": (() => {
    const wy = G - 58;
    const keys = pushupKeys({ wristY: wy, ankle: [70, TOE] });
    const wx = keys[0].aN.to[0];
    return { act: ["chest", "triceps", "shoulders"], keys, seq: [[0, 250], [1, 120]], move: 650, props: [{ type: "box", x: wx - 30, y: wy + 3, w: 70 }] };
  })(),
  "decline-pushup": {
    act: ["chest", "shoulders", "triceps"], seq: [[0, 250], [1, 120]], move: 650,
    keys: pushupKeys({ ankle: [70, TOE - 45] }), props: [{ type: "box", x: 30, y: G - 45, w: 75 }],
  },
  "dips": {
    act: ["chest", "triceps", "shoulders"], seq: [[0, 250], [1, 150]], move: 800,
    props: [{ type: "bar", x1: 150, x2: 235, y: 150, posts: true }],
    keys: [
      k([185, 146], [189, 84], { ...arms([192, 150], [196, 150], 1, 90), ...legs([166, 244], [162, 242], -1, 200) }, 4),
      k([180, 175], [200, 116], { ...arms([192, 150], [196, 150], 1, 90), ...legs([158, 272], [154, 270], -1, 200) }, 22),
    ],
  },

  // ----- Back -----
  "pullup": { act: ["lats", "biceps", "forearms", "traps"], props: barProp, keys: [hangKey(), pullTop], seq: [[0, 300], [1, 200]], move: 900 },
  "scap-pullup": { act: ["lats", "traps"], props: barProp, keys: [hangKey(), hangKey(0, 8)], seq: [[0, 400], [1, 400]], move: 600 },
  "dead-hang": { act: ["forearms", "lats"], props: barProp, keys: [hangKey(-3), hangKey(3)], seq: [[0, 100], [1, 100]], move: 1500 },
  "inverted-row": (() => {
    const ankle = [316, G - 9];
    const lo = bodyLine(ankle, 266, -1), hi = bodyLine(ankle, 214, -1);
    const limbs = { ...arms([150, 201], [154, 201], -1, 0), ...legs(ankle, [ankle[0] + 3, ankle[1] - 1], 1, 10) };
    return { act: ["lats", "traps", "biceps"], props: [{ type: "table", x: 30, y: 192, w: 140 }], keys: [k(lo.hip, lo.sh, limbs), k(hi.hip, hi.sh, limbs)], seq: [[0, 250], [1, 200]], move: 750 };
  })(),
  "superman": {
    act: ["lowback", "glutes", "hamstrings"], seq: [[0, 400], [1, 600]], move: 800,
    keys: [
      k([170, 271], [232, 271], { ...arms([300, WY - 4], [302, WY - 4], 1, 90), ...legs([66, G - 9], [64, G - 10], 1, 250) }, 90),
      k([170, 271], [231, 262], { ...arms([296, 250], [298, 251], 1, 75), ...legs([68, 252], [66, 251], 1, 245) }, 75),
    ],
  },

  // ----- Arms -----
  "diamond-pushup": pushupAnim(["triceps", "chest"]),
  "close-pushup": pushupAnim(["triceps", "chest"]),
  "chinup": { act: ["biceps", "lats", "forearms"], props: barProp, keys: [hangKey(), pullTop], seq: [[0, 300], [1, 200]], move: 900 },
  "bench-dip": {
    act: ["triceps", "chest", "shoulders"], seq: [[0, 250], [1, 150]], move: 800,
    props: [{ type: "box", x: 40, y: 228, w: 110 }],
    keys: [
      k([162, 222], [150, 163], { ...arms([146, 228], [142, 228], -1, 90), ...legs([250, G - 9], [253, G - 10], -1, 20) }, 0),
      k([166, 256], [154, 196], { ...arms([146, 228], [142, 228], -1, 90), ...legs([250, G - 9], [253, G - 10], -1, 20) }, 10),
    ],
  },

  // ----- Core -----
  "hollow-hold": {
    act: ["abs", "obliques"], seq: [[0, 200], [1, 200]], move: 1200,
    keys: [
      k([180, 272], [119, 262], { ...arms([52, 240], [54, 241], -1, 285), ...legs([281, 252], [283, 253], 1, 80) }, 285),
      k([180, 272], [119, 258], { ...arms([52, 236], [54, 237], -1, 285), ...legs([281, 247], [283, 248], 1, 80) }, 285),
    ],
  },
  "plank": (() => {
    const mk = (shY) => { const b = bodyLine([80, TOE], shY); return k(b.hip, b.sh, { ...arms([b.sh[0] + 30, WY], [b.sh[0] + 34, WY], 1, 90), ...legs([80, TOE], [83, TOE - 1], -1, 165) }); };
    return { act: ["abs", "obliques", "shoulders"], keys: [mk(G - 39), mk(G - 41)], seq: [[0, 300], [1, 300]], move: 1300 };
  })(),
  "side-plank": (() => {
    const mk = (shY) => { const b = bodyLine([80, TOE], shY); return k(b.hip, b.sh, { aN: { to: [b.sh[0] + 4, b.sh[1] - 66], b: 1, t: 0 }, aF: { to: [b.sh[0] + 34, WY], b: 1, t: 90 }, ...legs([80, TOE], [82, TOE - 3], -1, 165) }); };
    return { act: ["obliques", "abs", "shoulders"], keys: [mk(G - 41), mk(G - 44)], seq: [[0, 300], [1, 300]], move: 1300 };
  })(),
  "leg-raise": {
    act: ["abs"], seq: [[0, 250], [1, 250]], move: 1000,
    keys: [
      k([176, 273], [114, 273], { ...arms([186, WY], [188, WY], 1, 90), ...legs([280, G - 9], [282, G - 10], 1, 0) }, 270),
      k([176, 273], [114, 273], { ...arms([186, WY], [188, WY], 1, 90), ...legs([180, 170], [182, 171], 1, -60) }, 270),
    ],
  },
  "mountain-climber": (() => {
    const base = plankTop();
    const drive = (n) => ({ ...base, hip: [base.hip[0], base.hip[1] - 8], [n]: { ...base[n], to: [base.hip[0] + 40, G - 40], b: 1, t: 150 } });
    return { act: ["abs", "shoulders", "quads"], keys: [base, drive("lN"), drive("lF")], seq: [[1, 60], [0, 0], [2, 60], [0, 0]], move: 300 };
  })(),

  // ----- Legs -----
  "squat": { act: ["quads", "glutes", "hamstrings"], keys: [standKey(0, [246, 122]), squatBottom], seq: [[0, 250], [1, 150]], move: 850 },
  "jump-squat": {
    act: ["quads", "glutes", "calves"], move: 380,
    keys: [squatBottom, standKey(0, [190, 150]),
      (() => { const s = shift(standKey(0, [196, 60]), 0, -34); s.lN.t = 160; s.lF.t = 160; return s; })()],
    seq: [[0, 200], [1, 0], [2, 80], [1, 0]],
  },
  "lunge": {
    act: ["quads", "glutes", "hamstrings"], seq: [[0, 250], [1, 200]], move: 850,
    keys: [
      k([165, 196], [167, 134], { ...arms([170, 200], [173, 200], -1, 180), lN: { to: [220, FLAT], b: -1, t: 90 }, lF: { to: [110, G - 13], b: -1, t: 150 } }, 0),
      k([165, 228], [167, 166], { ...arms([170, 232], [173, 232], -1, 180), lN: { to: [220, FLAT], b: -1, t: 90 }, lF: { to: [110, G - 13], b: -1, t: 150 } }, 0),
    ],
  },
  "glute-bridge": {
    act: ["glutes", "hamstrings"], seq: [[0, 250], [1, 450]], move: 800,
    keys: [
      k([174, 274], [112, 276], { ...arms([176, WY], [178, WY], 1, 90), ...legs([236, FLAT], [239, FLAT - 1], -1, 90) }, 268),
      k([170, 251], [112, 276], { ...arms([176, WY], [178, WY], 1, 90), ...legs([236, FLAT], [239, FLAT - 1], -1, 90) }, 268),
    ],
  },
  "calf-raise": {
    act: ["calves"], seq: [[0, 200], [1, 350]], move: 600,
    keys: [standKey(0), (() => { const s = shift(standKey(0), 0, -16); s.lN.t = 150; s.lF.t = 150; return s; })()],
  },
  "wall-sit": {
    act: ["quads", "glutes"], props: [{ type: "wall", x: -200, w: 312 }], seq: [[0, 400], [1, 400]], move: 1400,
    keys: [
      k([126, 226], [126, 164], { ...arms([164, 222], [168, 222], -1, 90), ...legs([180, FLAT], [183, FLAT - 1], -1, 90) }, 0),
      k([126, 226], [126, 162], { ...arms([164, 222], [168, 222], -1, 90), ...legs([180, FLAT], [183, FLAT - 1], -1, 90) }, 0),
    ],
  },

  // ----- Dumbbell full body routine (original drawings) -----
  ...ROUTINE_ANIM,
};
