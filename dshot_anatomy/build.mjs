// Builds bidirectional-dshot.html: an isometric bench that explains bidirectional DShot600.
// Run: node build.mjs            (dark theme)
//      node build.mjs --light    (light theme)
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as k from "./kit/iso-kit.mjs";
import * as D from "./dshot.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const theme = process.argv.includes("--light") ? "light" : "dark";
const strip = (file) => readFileSync(join(HERE, file), "utf8").replace(/^export /gm, "");

const WIDTH = 680;
const HEIGHT = 330;

// ---------- world plan (units ~ px, x along the wire, y toward the viewer, z up) ----------
const PLATE = { x: -200, y: -60, w: 414, d: 116, r: 8 };
const PLATE_H = 12;
const FOOT_H = 5;

const BOARD_Z = 10;
const BOARD_T = 1.6;
const BOARD_TOP = BOARD_Z + BOARD_T;
const FCB = { x: -192, y: -52, w: 74, d: 66, r: 4 };
const ESB = { x: 116, y: -52, w: 62, d: 62, r: 4 };

const GATE_H = 22;
const TY = -26; // the wire's centre line
const FCG = { x: -104, y: TY - 14, w: 14, d: 28, r: 2 };
const ESG = { x: 90, y: TY - 14, w: 14, d: 28, r: 2 };
const WIRE_FROM = -90; // the FC gate's face
const WIRE_TO = 90; // the ESC gate's face

const BED = { x: WIRE_FROM, y: TY - 11, w: WIRE_TO - WIRE_FROM, d: 22, r: 1.2 };
const BED_H = 3;
const LIP_H = 4.5;
const STUD_Y = TY - 7;
const STUD_D = 14;
const STUD_H = 6.5;
const UNITS_PER_US = 6; // the track is a strip of time: 6 units = 1 µs, 180 units = 30 µs

const RULER = { x: WIRE_FROM, y: TY + 13, w: WIRE_TO - WIRE_FROM, d: 7, r: 1 };
const ROW_A = { x: -84, y: -2, w: 152, d: 12, r: 1.5 };
const ROW_B = { x: -84, y: 14, w: 152, d: 12, r: 1.5 };
const ROW_H = 2;
const TAB_PITCH = 9;

const KNOB = [-172, 36];
const GAUGE = [-132, 35];
const GAUGE_R = 16;
const GAUGE_TOP = 12;
const TIMER = [ESG.x + 7, TY];
const TIMER_TOP = GATE_H + 2.4;
const MOTOR = [190, 34];
const MOTOR_MOUNT = { x: 174, y: 18, w: 32, d: 32, r: 3 };
const BELL_Z = 7.5;
const BELL_H = 12;
const BELL_TOP = BELL_Z + BELL_H;
const LEVER = [FCG.x + 7, TY, GATE_H + 3];
const LEVER_LEN = 11;

const P = k.fitProjection(
  [...k.boxCorners(PLATE, -PLATE_H - FOOT_H, 0), [FCG.x, TY, GATE_H + 16], [MOTOR[0], MOTOR[1], BELL_TOP + 6]],
  WIDTH,
  HEIGHT,
  { pad: 26, azimuth: 64 },
);

const at = (point) => k.iso(point, P);
const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const Dt = (points, style) => k.dotsSvg(points, style);
const poly = (points, closed = true) => k.pathOf(points.map(at), closed);
const byDepth = (points) => [...points].sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P));
const halo = (plan, z, h, blur = 0) => `<path class="iso-halo" d="${k.haloOf(plan, z, h, P)}"${blur ? ` style="filter:blur(${blur}px)"` : ""}/>`;

// ---------- base ----------
function base() {
  const out = [halo(PLATE, -PLATE_H - FOOT_H, PLATE_H)];
  for (const [x, y] of byDepth(k.corners(PLATE, 22))) {
    out.push(S(k.cylinder(x, y, 7, -PLATE_H - FOOT_H, 1.6, P, 28), { tone: "lo" }));
    out.push(S(k.cylinder(x, y, 5.4, -PLATE_H - FOOT_H + 1.6, FOOT_H - 1.6, P, 28), { tone: "mid" }));
  }
  out.push(S(k.slabOf(PLATE, -PLATE_H, PLATE_H, P, 8, 1.6), { tone: "mid", inner: L(k.sideSeam(PLATE, -4, P, 8), { tone: "faint" }) }));
  out.push(L(k.planOutline(k.insetPlan(PLATE, 5), 0, P), { tone: "lo" }));
  const screws = k.corners(PLATE, 10);
  out.push(L(screws.map(([x, y]) => k.ring(x, y, 2.2, 0, P, 16)).join(""), { tone: "lo" }));
  out.push(Dt(screws.map(([x, y]) => at([x, y, 0])), { size: 0.5 }));
  return out.join("");
}

// ---------- a board on four standoffs with hex nuts ----------
function board(plan, extras) {
  const out = [halo(k.insetPlan(plan, 2), 0, 0.1, 3)];
  const posts = byDepth(k.corners(plan, 5));
  for (const [x, y] of posts) {
    out.push(S(k.cylinder(x, y, 3.4, 0, 1, P, 6), { tone: "lo" }));
    out.push(S(k.cylinder(x, y, 2.2, 1, BOARD_Z - 1, P, 18), { tone: "mid", crease: "none" }));
  }
  out.push(S(k.slabOf(plan, BOARD_Z, BOARD_T, P, 6, 0.5), { tone: "mid", inner: L(k.sideSeam(plan, BOARD_Z + 0.8, P, 6), { tone: "faint" }) }));
  out.push(L(k.planOutline(k.insetPlan(plan, 2.4), BOARD_TOP, P, 6), { tone: "faint" }));
  for (const [x, y] of posts) {
    out.push(L(k.ring(x, y, 3.6, BOARD_TOP, P, 20), { tone: "lo" }));
    out.push(S(k.cylinder(x, y, 2.6, BOARD_TOP, 1.4, P, 6), { tone: "mid" }));
    out.push(Dt([at([x, y, BOARD_TOP + 1.4])], { size: 0.45, tone: "lo" }));
  }
  out.push(extras);
  return out.join("");
}

function chip(plan, h, pins) {
  const out = [S(k.slabOf(plan, BOARD_TOP, h, P, 2, 0.4), { tone: "hi", crease: "lo" })];
  const top = BOARD_TOP + h;
  const dots = [];
  for (let i = 0; i < pins; i++) {
    const s = 2.4 + (i * (plan.w - 4.8)) / (pins - 1);
    dots.push(at([plan.x + s, plan.y + plan.d + 0.9, BOARD_TOP]), at([plan.x + plan.w + 0.9, plan.y + plan.d - s, BOARD_TOP]));
  }
  out.push(Dt(dots, { size: 0.35, tone: "lo" }));
  out.push(L(k.ring(plan.x + 3, plan.y + 3, 0.9, top, P, 12), { tone: "lo" }));
  return out.join("");
}

function smd(plan, h, tone = "mid") {
  return S(k.slabOf(plan, BOARD_TOP, h, P, 2), { tone, crease: "none" });
}

function fcExtras() {
  const out = [];
  out.push(chip({ x: -176, y: -38, w: 26, d: 26, r: 1 }, 2.2, 9));
  out.push(smd({ x: -144, y: -44, w: 9, d: 4.4, r: 1.8 }, 2.6)); // crystal
  out.push(Dt([at([-142, -41.8, BOARD_TOP + 2.6]), at([-137, -41.8, BOARD_TOP + 2.6])], { size: 0.35, tone: "lo" }));
  for (const [x, y] of [[-182, -6], [-176, -6], [-146, -24], [-146, -18]]) out.push(smd({ x, y, w: 3.2, d: 2, r: 0.4 }, 1.3, "lo"));
  // three-pin motor header: signal, 5 V, ground
  out.push(S(k.slabOf({ x: -134, y: TY - 10, w: 7, d: 21, r: 1 }, BOARD_TOP, 4.4, P, 2, 0.4), { tone: "mid" }));
  out.push(Dt([-5.5, 0.5, 6.5].map((y) => at([-130.5, TY + y, BOARD_TOP + 4.4])), { size: 0.55, tone: "hi" }));
  // label pads on the board edge
  out.push(L(k.planOutline({ x: -186, y: 2, w: 18, d: 6, r: 0.8 }, BOARD_TOP, P, 3), { tone: "lo" }));
  out.push(L(k.lineOnTop([-184, 5], [-173, 5], BOARD_TOP, P), { tone: "lo", free: true }));
  return out.join("");
}

function escExtras() {
  const out = [];
  for (const y of [-48, -38]) for (const x of [132, 142, 152]) {
    const plan = { x, y, w: 8, d: 7, r: 0.6 };
    out.push(S(k.slabOf(plan, BOARD_TOP, 1.8, P, 2, 0.3), { tone: "mid" }));
    out.push(S(k.slabOf({ x: x + 1, y: y - 1.2, w: 6, d: 1.2, r: 0.3 }, BOARD_TOP, 0.6, P, 2), { tone: "lo", crease: "none" }));
  }
  out.push(chip({ x: 136, y: -22, w: 14, d: 14, r: 0.8 }, 1.8, 5));
  for (const [x, y] of [[124, -12], [124, -7], [156, -18]]) out.push(smd({ x, y, w: 3.2, d: 2, r: 0.4 }, 1.3, "lo"));
  // the signal pad the wire lands on, and the three motor pads on the front edge
  out.push(S(k.slabOf({ x: 120, y: TY - 3, w: 6, d: 6, r: 2.8 }, BOARD_TOP, 0.4, P, 8), { tone: "hi", crease: "none" }));
  for (const x of [148, 158, 168]) out.push(S(k.slabOf({ x: x - 3, y: 1, w: 6, d: 5, r: 1 }, BOARD_TOP, 0.4, P, 3), { tone: "hi", crease: "none" }));
  // bulk capacitor lying at the back
  out.push(S(k.cylinder(168, -14, 4.2, BOARD_TOP, 8, P, 24), { tone: "mid", inner: L(k.sideArc(168, -14, 4.2, BOARD_TOP + 6.5, P, 20), { tone: "faint" }) }));
  out.push(L(k.ring(168, -14, 2.6, BOARD_TOP + 8, P, 16), { tone: "lo" }));
  return out.join("");
}

// ---------- gates: where the wire leaves each board ----------
function gate(plan, face) {
  const out = [];
  out.push(S(k.slabOf(plan, 0, 4, P, 3, 0.4), { tone: "lo" }));
  out.push(S(k.slabOf(k.insetPlan(plan, 1), 4, GATE_H - 4, P, 3, 0.6), { tone: "mid", inner: L(k.sideSeam(k.insetPlan(plan, 1), 15, P, 3), { tone: "faint" }) }));
  const top = GATE_H;
  out.push(Dt(k.corners(plan, 3.4).map(([x, y]) => at([x, y, top])), { size: 0.45 }));
  // the slot the pulses pass through, drawn on the face toward the wire (only the FC gate's faces the camera)
  if (face === WIRE_FROM) out.push(L(poly([[face, STUD_Y - 0.6, BED_H], [face, STUD_Y + STUD_D + 0.6, BED_H], [face, STUD_Y + STUD_D + 0.6, BED_H + STUD_H + 0.8], [face, STUD_Y - 0.6, BED_H + STUD_H + 0.8]]), { tone: "lo" }));
  return out.join("");
}

function fcGate() {
  const out = [gate(FCG, WIRE_FROM)];
  const [x, y, z] = LEVER;
  out.push(S(k.slabOf({ x: x - 4, y: y - 5, w: 8, d: 10, r: 1.2 }, GATE_H, 3, P, 2, 0.4), { tone: "mid" }));
  out.push(Dt([at([x - 2.4, y - 3.4, GATE_H + 3]), at([x + 2.4, y + 3.4, GATE_H + 3])], { size: 0.4, tone: "lo" }));
  return out.join("");
}

function escGate() {
  const out = [gate(ESG, WIRE_TO)];
  const [x, y] = TIMER;
  out.push(S(k.cylinder(x, y, 7.2, GATE_H, TIMER_TOP - GATE_H, P, 40, 0.4), { tone: "hi", crease: "lo" }));
  out.push(L(k.ring(x, y, 6.2, TIMER_TOP, P, 40), { tone: "lo" }));
  const t = k.radialTicks(x, y, 6, 30, 5, TIMER_TOP, [0.8, 1.6], P);
  out.push(L(t.minor, { tone: "lo" }), L(t.major, { tone: "mid" }));
  return out.join("");
}

// ---------- the ground return: the signal needs one, so it runs beside the wire ----------
function groundBar() {
  const y = FCG.y - 5;
  const out = [];
  const clips = [-60, -20, 20, 60];
  for (const x of clips) {
    out.push(S(k.slabOf({ x: x - 3, y: y - 2.5, w: 6, d: 7, r: 1 }, 0, 1.2, P, 2), { tone: "lo", crease: "none" }));
  }
  const post = (x) => [S(k.cylinder(x, y + 1, 4, 0, 1.2, P, 6), { tone: "lo" }), S(k.cylinder(x, y + 1, 2.8, 1.2, 4, P, 20), { tone: "mid" }), Dt([at([x, y + 1, 5.2])], { size: 0.5, tone: "hi" })].join("");
  out.push(post(-96));
  out.push(S(k.slabOf({ x: -93.2, y, w: 186.4, d: 2, r: 0.8 }, 1.2, 2, P, 2, 0.3), { tone: "mid" }));
  for (const x of clips) {
    out.push(S(k.slabOf({ x: x - 2, y: y - 0.6, w: 4, d: 3.2, r: 0.6 }, 1.2, 2.6, P, 2, 0.3), { tone: "mid" }));
    out.push(Dt([at([x, y + 1, 3.8])], { size: 0.4, tone: "lo" }));
  }
  out.push(post(96));
  return out.join("");
}

// ---------- the wire: a track the pulses ride in ----------
function trackBack() {
  const out = [halo(BED, 0, 0.1, 3)];
  out.push(S(k.slabOf(BED, 0, BED_H, P, 3, 0.4), { tone: "lo" }));
  out.push(S(k.slabOf({ x: BED.x, y: BED.y, w: BED.w, d: 3.2, r: 0.8 }, BED_H, LIP_H, P, 2, 0.3), { tone: "mid" }));
  out.push(L(k.lineOnTop([WIRE_FROM, TY], [WIRE_TO, TY], BED_H, P), { tone: "faint" }));
  return out.join("");
}

function trackFront() {
  const lip = { x: BED.x, y: BED.y + BED.d - 3.2, w: BED.w, d: 3.2, r: 0.8 };
  const out = [S(k.slabOf(lip, BED_H, LIP_H, P, 2, 0.3), { tone: "mid" })];
  const screws = [];
  for (let x = WIRE_FROM + 15; x < WIRE_TO; x += 30) screws.push(at([x, lip.y + 1.6, BED_H + LIP_H]));
  out.push(Dt(screws, { size: 0.4, tone: "lo" }));
  return out.join("");
}

function ruler() {
  const out = [S(k.slabOf(RULER, 0, 0.6, P, 3), { tone: "lo", crease: "none" })];
  const t = k.topTicks(WIRE_FROM, WIRE_TO, UNITS_PER_US, 5, RULER.y, 0.6, [2, 3.8], P);
  out.push(L(t.minor, { tone: "lo" }), L(t.major, { tone: "mid" }));
  return out.join("");
}

// ---------- two registers: the frame sent and the frame heard ----------
function register(plan, groups, part) {
  const out = [halo(plan, 0, 0.1, 2)];
  out.push(S(k.slabOf(plan, 0, ROW_H, P, 3, 0.4), { tone: "mid" }));
  out.push(Dt([at([plan.x + 2.4, plan.y + plan.d / 2, ROW_H]), at([plan.x + plan.w - 2.4, plan.y + plan.d / 2, ROW_H])], { size: 0.45 }));
  let i = 0;
  const lines = [];
  for (const g of groups.slice(0, -1)) {
    i += g;
    const x = plan.x + 4 + i * TAB_PITCH - 1;
    lines.push(k.lineOnTop([x, plan.y], [x, plan.y + plan.d], ROW_H, P));
  }
  out.push(L(lines.join(""), { tone: "lo" }));
  out.push(`<g data-part="${part}"></g>`);
  return out.join("");
}

// ---------- controls and the gauge on the FC side ----------
function knob() {
  const [x, y] = KNOB;
  const out = [halo({ x: x - 12, y: y - 12, w: 24, d: 24, r: 12 }, 0, 0.1, 2)];
  out.push(S(k.cylinder(x, y, 12, 0, 2.2, P, 48, 0.5), { tone: "mid" }));
  const t = k.radialTicks(x, y, 11.4, 20, 5, 2.2, [1, 2], P, -0.75 * Math.PI, 1.5 * Math.PI);
  out.push(L(t.minor, { tone: "lo" }), L(t.major, { tone: "mid" }));
  out.push(S(k.cylinder(x, y, 7, 2.2, 6, P, 36), { tone: "mid" }));
  out.push(L(k.knurl(x, y, 7, 2.6, 8.2, 40, P), { tone: "lo" }));
  out.push(S(k.cylinder(x, y, 5.6, 8.2, 1, P, 32), { tone: "mid" }));
  return out.join("");
}

const pointer = (cx, cy, angle, r0, r1, z) => k.lineOnTop([cx + Math.sin(angle) * r0, cy - Math.cos(angle) * r0], [cx + Math.sin(angle) * r1, cy - Math.cos(angle) * r1], z, P);

function gauge() {
  const [x, y] = GAUGE;
  const out = [halo({ x: x - 18, y: y - 18, w: 36, d: 36, r: 18 }, 0, 0.1, 2)];
  out.push(S(k.cylinder(x, y, 18.5, 0, 3, P, 64, 0.6), { tone: "lo" }));
  out.push(S(k.cylinder(x, y, GAUGE_R, 3, GAUGE_TOP - 3, P, 64, 0.8), { tone: "hi", crease: "lo" }));
  out.push(L(k.knurl(x, y, GAUGE_R, GAUGE_TOP - 3.2, GAUGE_TOP, 80, P, 0.3), { tone: "lo" }));
  out.push(L(k.sideArc(x, y, GAUGE_R, GAUGE_TOP - 3.2, P, 40), { tone: "faint" }));
  out.push(L(k.ring(x, y, GAUGE_R - 2, GAUGE_TOP, P, 64), { tone: "lo" }));
  const t = k.radialTicks(x, y, GAUGE_R - 2.8, 30, 5, GAUGE_TOP, [1.2, 2.6], P, -0.75 * Math.PI, 1.5 * Math.PI);
  out.push(L(t.minor, { tone: "lo" }), L(t.major, { tone: "mid" }));
  out.push(L(k.ring(x, y, 1.6, GAUGE_TOP, P, 16), { tone: "mid" }));
  out.push(k.faceTextSvg(k.topMatrix([x, y + 7], GAUGE_TOP, P, "x"), "krpm", { size: 2.4, tone: "lo", anchor: "middle" }));
  return out.join("");
}

// ---------- the motor on the ESC side ----------
function motorBase() {
  const out = [halo(MOTOR_MOUNT, 0, 0.1, 3)];
  out.push(S(k.slabOf(MOTOR_MOUNT, 0, 3, P, 4, 0.5), { tone: "mid" }));
  const screws = k.corners(MOTOR_MOUNT, 4.4);
  out.push(L(screws.map(([x, y]) => k.ring(x, y, 1.6, 3, P, 14)).join(""), { tone: "lo" }));
  out.push(Dt(screws.map(([x, y]) => at([x, y, 3])), { size: 0.45 }));
  return out.join("");
}

function motorBody() {
  const [x, y] = MOTOR;
  const out = [];
  out.push(S(k.cylinder(x, y, 11, 3, 4.5, P, 48), { tone: "lo" }));
  out.push(S(k.cylinder(x, y, 14, BELL_Z, BELL_H, P, 64, 0.8), { tone: "hi", crease: "lo", inner: L(k.sideArc(x, y, 14, BELL_Z + 3, P, 40), { tone: "faint" }) }));
  out.push(L(k.ring(x, y, 12.4, BELL_TOP, P, 56), { tone: "lo" }));
  out.push(`<path data-part="bell" class="iso-line" data-tone="mid" d=""/>`);
  out.push(S(k.cylinder(x, y, 3.4, BELL_TOP, 2, P, 24), { tone: "mid" }));
  out.push(S(k.cylinder(x, y, 1.6, BELL_TOP + 2, 5, P, 16), { tone: "mid", crease: "none" }));
  return out.join("");
}

function labelPlate() {
  const plan = { x: 86, y: 18, w: 54, d: 24, r: 1.5 };
  const out = [S(k.slabOf(plan, 0, 0.8, P, 4), { tone: "mid", crease: "none" })];
  out.push(L(k.planOutline(k.insetPlan(plan, 1.6), 0.8, P, 4), { tone: "faint" }));
  out.push(k.faceTextSvg(k.topMatrix([plan.x + 5, plan.y + 8], 0.8, P, "x"), "DSHOT600 · BIDIR", { size: 3, tone: "mid" }));
  for (const [len, yy] of [[34, 13], [26, 16.5]]) out.push(L(k.lineOnTop([plan.x + 5, plan.y + yy], [plan.x + 5 + len, plan.y + yy], 0.8, P), { tone: "lo", free: true }));
  out.push(Dt([at([plan.x + 3, plan.y + 3, 0.8]), at([plan.x + plan.w - 3, plan.y + plan.d - 3, 0.8])], { size: 0.45 }));
  return out.join("");
}

// ---------- wires ----------
const signalWire = k.wireSvg(at([-130.5, TY - 5.5, BOARD_TOP + 4.4]), at([FCG.x + 3, FCG.y + 4, GATE_H]), { via: [at([-118, TY - 9, GATE_H + 6])], tone: "mid" });
const escWire = k.wireSvg(at([ESG.x + ESG.w - 3, ESG.y + 4, GATE_H]), at([123, TY, BOARD_TOP + 0.4]), { via: [at([112, TY - 9, GATE_H + 4])], tone: "mid" });
const phaseWires = [148, 158, 168].map((x, i) => k.wireSvg(at([x, 3.5, BOARD_TOP + 0.4]), at([MOTOR[0] - 8 + i * 8, MOTOR_MOUNT.y + 2.4, 3]), { via: [at([x + 6 + i * 2, 12, BOARD_TOP - 2])], tone: "lo" })).join("");

// ---------- assemble, back to front ----------
const svg = k.figureSvg({
  width: WIDTH,
  height: HEIGHT,
  label:
    "A bench with a flight controller board on the left and an ESC board with a motor on the right, joined by one track that stands for the single signal wire. Lit studs in the track are the low pulses on the wire: the flight controller sends a 16-bit throttle frame to the right, lets go of the line, and about 30 microseconds later the ESC sends a 21-bit GCR reply to the left that carries the motor's electrical period. A dial on the flight controller side reads the decoded rpm.",
  body: [
    base(),
    board(FCB, fcExtras()),
    board(ESB, escExtras()),
    groundBar(),
    fcGate(),
    `<g data-part="lever"></g>`,
    signalWire,
    trackBack(),
    `<g data-part="studs"></g>`,
    trackFront(),
    escGate(),
    `<path data-part="timer" class="iso-line" data-tone="hi" data-free="start" d="" style="stroke-width:.9"/>`,
    escWire,
    motorBase(),
    phaseWires,
    motorBody(),
    ruler(),
    register(ROW_A, [11, 1, 4], "rowA"),
    register(ROW_B, [3, 9, 4], "rowB"),
    labelPlate(),
    knob(),
    `<path data-part="knob" class="iso-line" data-tone="hi" data-free="start" d="" style="stroke-width:1"/>`,
    gauge(),
    `<path data-part="needle" class="iso-line" data-tone="hi" data-free="start" d="" style="stroke-width:1.1"/>`,
  ].join(""),
});

// ---------- live code ----------
const live = `
${strip("dshot.mjs")}
const P = ${JSON.stringify(P)};
const W = ${JSON.stringify({ WIRE_FROM, WIRE_TO, STUD_Y, STUD_D, STUD_H, BED_H, UNITS_PER_US, BOARD_TOP })};
const LEVER = ${JSON.stringify(LEVER)}, LEVER_LEN = ${LEVER_LEN};
const TIMER = ${JSON.stringify(TIMER)}, TIMER_TOP = ${TIMER_TOP};
const KNOB = ${JSON.stringify(KNOB)}, GAUGE = ${JSON.stringify(GAUGE)}, GAUGE_R = ${GAUGE_R}, GAUGE_TOP = ${GAUGE_TOP};
const MOTOR = ${JSON.stringify(MOTOR)}, BELL_TOP = ${BELL_TOP};
const ROWS = ${JSON.stringify({ A: ROW_A, B: ROW_B, H: ROW_H, PITCH: TAB_PITCH })};
const pointer = ${pointer.toString().replace("k.lineOnTop", "lineOnTop")};

const stage = document.querySelector(".iso-stage");
const svg = stage.querySelector("svg");
const part = (name) => svg.querySelector('[data-part="' + name + '"]');
const studsEl = part("studs"), leverEl = part("lever"), timerEl = part("timer"), knobEl = part("knob"), needleEl = part("needle"), bellEl = part("bell");
const rowAEl = part("rowA"), rowBEl = part("rowB");
const readout = document.querySelector("[data-readout]");
const still = matchMedia("(prefers-reduced-motion: reduce)");
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const at = (p) => iso(p, P);

// One exchange, in µs of signal time.
const T1 = FRAME_BITS * BIT_US;                    // FC has sent its 16 bits
const TRAVEL = (W.WIRE_TO - W.WIRE_FROM) / W.UNITS_PER_US; // 30 µs to cross the track
const T2 = T1 + TRAVEL;                            // the frame's end reaches the ESC
const T3 = T2 + TURNAROUND_US;                     // the ESC starts its answer
const T4 = T3 + REPLY_BITS * REPLY_BIT_US + TRAVEL; // the answer's end reaches the FC
const T_END = T4 + 26;                             // a pause to read the result
const SPEED = 16;                                  // µs of signal time per second on screen
const THROTTLE_SPAN = 1.5 * Math.PI, THROTTLE_FROM = -0.75 * Math.PI;
const TOUR = [1046, 1700, 400, 2047, 700];

let t = 0, cycle = 0, throttle = TOUR[0], target = throttle, rpm = rpmFor(throttle), shown = 0, spin = 0;
let cmd = command(throttle), sent = [], reply = null, heard = [], decoded = null, lever = 1;
let touring = true, idleTimer = 0, frame = 0, last = 0, visible = false;

function startCycle() {
  t = 0;
  if (touring) target = TOUR[cycle % TOUR.length];
  throttle = Math.round(target);
  cmd = command(throttle, 0);
  const bits = bitsOf(cmd.packet, 16);
  sent = bits.map((b, i) => [i * BIT_US, i * BIT_US + (b ? DUTY_ONE : DUTY_ZERO) * BIT_US]);
  reply = null; heard = [];
  setRow(rowAEl, ROWS.A, bits);
  cycle++;
}

function startReply() {
  const tl = telemetry(period(rpm * POLE_PAIRS));
  const levels = replyLevels(tl.packet);
  heard = [];
  for (let j = 0; j < levels.length; j++) {
    if (levels[j]) continue;
    const from = j;
    while (j + 1 < levels.length && !levels[j + 1]) j++;
    heard.push([from * REPLY_BIT_US, (j + 1) * REPLY_BIT_US]);
  }
  reply = { tl, levels };
}

const tabCache = new WeakMap();
function setRow(el, plan, bits) {
  const key = bits.join("");
  if (tabCache.get(el) === key) return;
  tabCache.set(el, key);
  el.innerHTML = bits.map((b, i) => {
    const tab = { x: plan.x + 4 + i * ROWS.PITCH, y: plan.y + 2.5, w: 7, d: plan.d - 5, r: 0.8 };
    return solidSvg(slabOf(tab, ROWS.H, b ? 2.2 : 0.5, P, 2, b ? 0.3 : 0), { tone: b ? "hi" : "lo", crease: b ? "lo" : "none" });
  }).join("");
}

// A stud is a span of signal time on the wire, laid out on the track at UNITS_PER_US.
function studSvg(x0, x1) {
  const a = clamp(x0, W.WIRE_FROM, W.WIRE_TO), b = clamp(x1, W.WIRE_FROM, W.WIRE_TO);
  if (b - a < 0.25) return "";
  return solidSvg(slabOf({ x: a, y: W.STUD_Y, w: b - a, d: W.STUD_D, r: Math.min(0.8, (b - a) / 2) }, W.BED_H, W.STUD_H, P, 2, 0.3), { tone: "hi", lit: true });
}

function drawStuds() {
  const parts = [];
  for (const [e0, e1] of sent) {
    if (t < e0) continue;
    parts.push([W.WIRE_FROM + W.UNITS_PER_US * (t - Math.min(t, e1)), W.WIRE_FROM + W.UNITS_PER_US * (t - e0)]);
  }
  if (reply) for (const [e0, e1] of heard) {
    const te = t - T3;
    if (te < e0) continue;
    parts.push([W.WIRE_TO - W.UNITS_PER_US * (te - e0), W.WIRE_TO - W.UNITS_PER_US * (te - Math.min(te, e1))]);
  }
  parts.sort((p, q) => p[0] - q[0]);
  studsEl.innerHTML = parts.map(([a, b]) => studSvg(a, b)).join("");
}

function draw() {
  drawStuds();
  // FC pin mode: lever toward the wire = output, away = input
  const ang = (lever * 2 - 1) * 0.6;
  const [lx, ly, lz] = LEVER;
  const tip = [lx + Math.sin(ang) * LEVER_LEN, ly, lz + Math.cos(ang) * LEVER_LEN];
  const a = at([lx, ly, lz]), b = at(tip);
  leverEl.innerHTML = '<path class="iso-line" data-tone="hi" style="stroke-width:1.4" d="M' + a[0].toFixed(1) + " " + a[1].toFixed(1) + "L" + b[0].toFixed(1) + " " + b[1].toFixed(1) + '"/>' + dotsSvg([a], { size: 0.7, tone: "mid" }) + dotsSvg([b], { size: 1.3, tone: "hi" });
  const wait = clamp((t - T2) / TURNAROUND_US, 0, 1);
  timerEl.setAttribute("d", pointer(TIMER[0], TIMER[1], wait * 2 * Math.PI, 0, 5.4, TIMER_TOP + 0.1));
  knobEl.setAttribute("d", pointer(KNOB[0], KNOB[1], THROTTLE_FROM + THROTTLE_SPAN * clamp((target - 48) / 1999, 0, 1), 1.5, 5.2, 9.3));
  needleEl.setAttribute("d", pointer(GAUGE[0], GAUGE[1], THROTTLE_FROM + THROTTLE_SPAN * clamp(shown / 30000, 0, 1), -3, GAUGE_R - 4, GAUGE_TOP + 0.2));
  const marks = [];
  for (let i = 0; i < 6; i++) marks.push(pointer(MOTOR[0], MOTOR[1], spin + (i * Math.PI) / 3, 3, 12.4, BELL_TOP));
  bellEl.setAttribute("d", marks.join(""));
  readout.textContent = say();
}

const hex = (v, n) => "0x" + v.toString(16).toUpperCase().padStart(n, "0");
function say() {
  if (t < T1) return "FC → ESC · throttle " + cmd.throttle + " · CRC " + hex(cmd.crc, 1) + " inverted";
  if (t < T2) return "sent " + hex(cmd.packet, 4) + " · FC pin → input";
  if (t < T3) return "ESC waits 30 µs · " + (t - T2).toFixed(1) + " µs";
  if (t < T4) return "ESC → FC · 21 GCR bits · 750 kbit/s";
  return decoded.periodUs + " µs/turn → " + decoded.erpm.toLocaleString("en-US") + " eRPM → " + decoded.rpm.toLocaleString("en-US") + " rpm";
}

function advance(dt) {
  const before = t;
  t += dt * SPEED;
  if (before < T1 && t >= T1) lever = 0;
  if (before < T3 && t >= T3) startReply();
  if (before < T4 && t >= T4) {
    decoded = decode(reply.levels);
    setRow(rowBEl, ROWS.B, bitsOf(decoded.packet, 16));
  }
  if (t >= T_END) { lever = 1; startCycle(); }
}

function tick(now) {
  const dt = last ? Math.min((now - last) / 1000, 1 / 20) : 1 / 60;
  last = now;
  advance(dt);
  rpm += (rpmFor(target) - rpm) * (1 - Math.exp(-dt / 0.5));
  if (decoded) shown += (decoded.rpm - shown) * (1 - Math.exp(-dt / 0.25));
  spin += dt * (rpm / 30000) * 2 * Math.PI * 1.5;
  draw();
  frame = visible ? requestAnimationFrame(tick) : 0;
}
const run = () => { if (!frame && visible && !still.matches) { last = 0; frame = requestAnimationFrame(tick); } };
const steer = (next) => {
  touring = false;
  target = clamp(Math.round(next), 150, 2047);
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => { touring = true; }, 6000);
  stage.setAttribute("aria-valuenow", String(target));
  if (still.matches) stillFrame();
};
stage.addEventListener("pointermove", (event) => {
  const box = svg.getBoundingClientRect();
  steer(150 + clamp((event.clientX - box.left) / box.width, 0, 1) * (2047 - 150));
});
stage.addEventListener("keydown", (event) => {
  const step = { ArrowRight: 100, ArrowUp: 100, ArrowLeft: -100, ArrowDown: -100, PageUp: 400, PageDown: -400 }[event.key];
  if (event.key === "Home") steer(150);
  else if (event.key === "End") steer(2047);
  else if (step) steer(target + step);
  else return;
  event.preventDefault();
});

// Reduced motion: one still frame with the whole command on the wire and the last answer decoded.
function stillFrame() {
  touring = false;
  startCycle();
  rpm = rpmFor(throttle); shown = rpm;
  startReply();
  decoded = decode(reply.levels);
  setRow(rowBEl, ROWS.B, bitsOf(decoded.packet, 16));
  t = T1; lever = 1; reply = null;
  draw();
  readout.textContent = "throttle " + cmd.throttle + " → " + decoded.rpm.toLocaleString("en-US") + " rpm heard back";
}

new IntersectionObserver((entries) => { visible = entries[entries.length - 1].isIntersecting; if (visible) run(); }, { rootMargin: "120px 0px" }).observe(stage);
still.addEventListener?.("change", () => { if (still.matches) stillFrame(); else run(); });

// first exchange: pre-run so the reply register starts full
startCycle(); startReply(); decoded = decode(reply.levels); setRow(rowBEl, ROWS.B, bitsOf(decoded.packet, 16)); reply = null; shown = decoded.rpm;
if (still.matches) stillFrame(); else draw();
`;

const body = k.plateHtml({
  fig: "Fig 1",
  title: "Bidirectional DShot600",
  hint: "Hover to set throttle",
  readout: "FC → ESC · throttle 1046",
  keys: [
    { mark: "lit", label: "Studs: low pulses on the one signal wire (the line idles high)" },
    { mark: "raised", label: "Front register: the 16 bits sent (11 throttle | telemetry | CRC)" },
    { mark: "raised", label: "Back register: the 16 bits heard (3 shift | 9 mantissa | CRC)" },
    { mark: "edge", label: "Lever on the FC gate: pin output (toward the wire) or input" },
  ],
  caption:
    "The track is the single wire, laid out as time: 6 units are 1 µs and the ruler's major ticks are 5 µs. The flight controller sends 16 bits at 600 kbit/s (a 1 is a 1.25 µs pulse, a 0 a 0.625 µs pulse), with the CRC inverted to ask for an answer, then turns its pin into an input. About 30 µs after the frame ends, the ESC drives the same wire back: 21 bits at 750 kbit/s, a start bit then four GCR-coded nibbles where a 1 is an edge. They carry the time for one electrical turn as mantissa << shift. The flight controller decodes it, checks that the four nibbles XOR to 0xF, and divides 60,000,000 by the period to get eRPM, then by 7 pole pairs for rpm. Here signal time runs 62,500 times slower than real time (16 µs a second). The motor model is a no-load estimate: 0.8 × 2450 Kv × 15.2 V × throttle.",
  body: `<div class="iso-stage" tabindex="0" role="slider" aria-label="Throttle sent to the ESC: arrow keys change it" aria-valuemin="150" aria-valuemax="2047" aria-valuenow="1046">${svg}</div>`,
});

const name = theme === "light" ? "bidirectional-dshot-light.html" : "bidirectional-dshot.html";
writeFileSync(join(HERE, name), k.pageHtml({ title: "Bidirectional DShot", theme, body, script: strip("kit/iso-kit.mjs") + live, width: 720 }));
console.log("wrote", name);
