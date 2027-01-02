// Satuan: meter (estimasi dari foto). +z = fasad depan (jalan raya), +x = sisi gang, -z = sawah.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { buildCampus, blockers, LEVEL, ROOMS, STAIR, ALLEY, LOT, YARD, FLOOR_TITLE, RAMP, CAFE_STEP, SECRET, rails3, options, FOLDS, GAPURA_DOME, GESER_LAPAK } from './campus.js';
import { PLOT, inPlot } from './expansion.js';
import { BILIK_UMUM } from './toilet.js';
import { BALKON_AREA, LANTAI, balkonStep, diBalkon } from './balkon.js';
import { COURT_SEATS, SELASAR, UNI, UNI_LOTS, inUni } from './university.js';
import { MASJID, MASJID_ATAS, MASJID_LINES, masjidStep } from './masjid.js';
import { LOTS, inLot, yardFor } from './parking.js';
import { createDay } from './simulation.js';
import { ROMBONGAN, TOUR_UNI, sebut, susun } from './bus.js';
import { FASE, PRODI, buildings, programsAt } from './phases.js';
import { createSimPanel } from './simpanel.js';
import { WING4 } from './floor4.js';
import { azimuth, sunAt } from './compass.js';
import { createWalk } from './walk.js';
import { createAvatar, createOccluder } from './avatar.js';
import { createLife } from './life.js';
import { createFlight } from './flight.js';
import { HARI, SESI, createJadwal, createJadwalPanel, sesiDari } from './jadwal.js';
import { ALAT_FASE, SIMPAN_FASE, KAMERA_OLAHRAGA, createOlahraga, createOlahragaPanel, perlu, ubahBagian } from './olahraga.js';
import { createLayar, createLayarPanel } from './layar.js';
import { KAMERA, RUNDOWN, createPentas, createPentasPanel } from './pentas.js';

const HW = 11, HD = 9;               // setengah lebar & setengah kedalaman massa utama
const Y = { deck2: 4.3, deck3: 8.6, top: 12.9 };
/* Denah di file ini ditulis pada kisi awal 22 x 18 m, lalu diregangkan ke ukuran citra satelit (± 24 x 24 m):
   sumbu x dikali 12/11; sumbu z digeser 3 m ke depan/belakang, bagian tengahnya (|z| < 3) melar 2x.
   Elemen kecil (kolom, pagar, pohon) hanya dipindah, tidak ikut melar. Interior di campus.js memakai meter sebenarnya. */
const SX = 12 / 11;
let warpOn = true;
const wz = z => Math.abs(z) < 3 ? z * 2 : z + Math.sign(z) * 3;
const W = (x, z) => warpOn ? [x * SX, wz(z)] : [x, z];
const raw = fn => { const o = warpOn; warpOn = false; fn(); warpOn = o; };
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/* ---------- Tekstur prosedural ---------- */
function texture(size, meters, draw) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.setScalar(1 / meters);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
const speckle = (g, s, n, a) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${rnd() > .5 ? '255,250,235' : '20,20,15'},${rnd() * a})`; const r = 1 + rnd() * 5; g.fillRect(rnd() * s, rnd() * s, r, r); } };
const weathered = (base, dark) => (g, s) => {
  g.fillStyle = base; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 110; i++) {                       // noda air vertikal
    const x = rnd() * s, y = rnd() * s, h = 40 + rnd() * 240, w = 6 + rnd() * 44;
    for (const dy of [0, -s]) { const q = g.createLinearGradient(0, y + dy, 0, y + dy + h); q.addColorStop(0, `rgba(${dark},${.04 + rnd() * .16})`); q.addColorStop(1, `rgba(${dark},0)`); g.fillStyle = q; g.fillRect(x, y + dy, w, h); }
  }
  speckle(g, s, 3500, .1);
};
const batako = (g, s) => { // batako polos abu-abu, berlumut di beberapa tempat
  g.fillStyle = '#5f5c54'; g.fillRect(0, 0, s, s);
  const rows = 8, h = s / rows, w = s / 4;
  for (let j = 0; j < rows; j++) for (let i = -1; i < 4; i++) { const l = 44 + rnd() * 12; g.fillStyle = `hsl(${42 + rnd() * 14},${7 + rnd() * 5}%,${l}%)`; g.fillRect(i * w + (j % 2) * w / 2 + 2, j * h + 2, w - 4, h - 4); }
  speckle(g, s, 2500, .16);
};
const bricks = (g, s) => {
  g.fillStyle = '#8d8478'; g.fillRect(0, 0, s, s);
  const r = 16, h = s / r, w = s / 8;
  for (let j = 0; j < r; j++) for (let i = -1; i < 8; i++) { g.fillStyle = `hsl(${12 + rnd() * 8},${42 + rnd() * 14}%,${36 + rnd() * 12}%)`; g.fillRect(i * w + (j % 2) * w / 2 + 2, j * h + 2, w - 4, h - 4); }
};
const tiles = (g, s) => {
  g.fillStyle = '#5f3a33'; g.fillRect(0, 0, s, s);
  for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { g.fillStyle = `hsl(${8 + rnd() * 8},${26 + rnd() * 10}%,${27 + rnd() * 9}%)`; g.fillRect(i * s / 8, j * s / 8, s / 8 - 3, s / 8 - 6); }
};
const M = (o) => new THREE.MeshStandardMaterial({ roughness: .93, side: THREE.DoubleSide, ...o });
const mat = {
  concrete: M({ map: texture(512, 5, weathered('#94918a', '34,34,28')) }),
  ornament: M({ map: texture(512, 5, weathered('#a9a59b', '44,43,36')) }),
  inner: M({ map: texture(256, 5, weathered('#6c6962', '25,24,20')) }),
  cream: M({ map: texture(256, 6, (g, s) => { g.fillStyle = '#e2ddd0'; g.fillRect(0, 0, s, s); speckle(g, s, 500, .06); }) }),
  white: M({ color: '#f3f1ea', roughness: .6 }),
  shutter: M({ color: '#474e52', roughness: .5, metalness: .3 }),
  shutterLine: M({ color: '#33393c' }),
  brick: M({ map: texture(512, 1.9, bricks) }),
  batako: M({ map: texture(512, 1.6, batako) }), plaster: M({ map: texture(512, 4, weathered('#9a9285', '40,38,30')) }), pond: M({ color: '#2b322b', roughness: .35 }),
  roof: M({ map: texture(512, 2.4, tiles) }),
  wood: M({ color: '#6e4023', roughness: .6 }),
  glass: M({ color: '#1d2527', roughness: .25, metalness: .2 }),
  annex: M({ color: '#a3a5a4' }), red: M({ color: '#c9402f' }), blue: M({ color: '#3f79b5', roughness: .5 }),
  paving: M({ map: texture(512, 9, (g, s) => { g.fillStyle = '#cfc6b4'; g.fillRect(0, 0, s, s); speckle(g, s, 3500, .1); }) }),
  asphalt: M({ map: texture(512, 7, (g, s) => { g.fillStyle = '#75767a'; g.fillRect(0, 0, s, s); speckle(g, s, 4000, .14); }) }),
  soil: M({ map: texture(512, 12, (g, s) => { g.fillStyle = '#7f8a4c'; g.fillRect(0, 0, s, s); speckle(g, s, 5000, .14); }) }),
  paddy: M({ color: '#5f9030' }), leaf: M({ color: '#4d7a35', flatShading: true }), leaf2: M({ color: '#7f8a3b', flatShading: true }),
  bark: M({ color: '#5c4a39' }), house: M({ color: '#d9c9a8' }),
};

/* ---------- Pengumpul geometri: satu mesh per material per lapisan ---------- */
const scene = new THREE.Scene();
// c1..c5 = pelat di atas tiap lantai, dipisah supaya bisa dibuka saat melihat isi ruangan.
const LAYERS = ['site', 'f1', 'c1', 'f2', 'c2', 'f3', 'c3', 'f4', 'c4', 'f5', 'c5', 'roof'];
// Fase: '' = selalu tampil, 'n' = hanya "Sekarang", 'd' = hanya "Impian".
const PHASES = ['', 'n', 'd', 't', 'o', 'x', 'a', 's', 'b', 'e', 'r', 'p', '0', '1', '2', '3', '4', '5', '6', '7', 'k', 'q', 'l', 'm', 'u', 'v', 'w', 'y', 'U', 'V', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'W', 'X', 'Y', 'Z', 'c', 'f', 'i', 'g', 'h', 'j', 'z', ...FOLDS.slice(1).flatMap(f => [f.shut, f.open])]; // 'a' / 's' = Impian tahap akademi / STT, 'b' / 'e' / 'r' / 'z' = dome untuk olahraga / acara / robotika / pentas seni, 'p' = lahan sebelum diperluas, '0'-'7' = tahap perluasan parkir (lihat PHASE_ON), 'k' / 'q' = lantai 4 dibangun / belum, 'l' = lantai 5 dibangun, 'm' = lantai 4 jadi lantai teratas, 'u' / 'v' = teras lantai 4 / 5, 'w' / 'y' = sekat lab komputer tertutup / terbuka
// 'o' / 'x' = food court buka / tutup di Impian
const bins = Object.fromEntries(LAYERS.flatMap(l => PHASES.map(p => [l + p, new Map()])));
let layer = 'site', phase = '', sink = null;
/** Jalankan fn dan kembalikan geometrinya tanpa memasukkannya ke bangunan (untuk benda bergerak). */
const capture = fn => { const n = blockers[1].length; sink = []; raw(fn); const out = sink; sink = null; blockers[1].length = n; return out; };
const at = (l, p, fn) => { const o = [layer, phase], n = blockers[1].length, n2 = blockers[2].length; layer = l; phase = p; fn(); [layer, phase] = o; if (p === 'f' || p === 's') for (const b of blockers[2].slice(n2)) b.phase ??= p; if ('asberpz01234567kUVMNOPQTWXYZij'.includes(p) && p) { for (const b of blockers[1].slice(n)) b.phase ??= p; } };
function add(geo, m, matrix) {
  let g = geo.index ? geo.toNonIndexed() : geo.clone();
  if (matrix) g.applyMatrix4(matrix);
  if (!g.attributes.normal) g.computeVertexNormals();
  if (warpOn) { const q = g.attributes.position; for (let i = 0; i < q.count; i++) { const [x, z] = W(q.getX(i), q.getZ(i)); q.setX(i, x); q.setZ(i, z); } }
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {                    // UV proyeksi kotak dalam meter
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (ay > ax && ay > az) { uv[2 * i] = x; uv[2 * i + 1] = z; } else { uv[2 * i] = ax > az ? z : x; uv[2 * i + 1] = y; }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
  g.morphAttributes = {}; g.clearGroups();
  if (sink) return sink.push([g, m]);
  const b = bins[layer + phase]; if (!b.has(m)) b.set(m, []); b.get(m).push(g);
}
const T = (x, y, z, ry = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), ry), V3(sx, sy, sz));
/** Kotak dari batas min/maks. */
const box = (x0, x1, y0, y1, z0, z1, m) => add(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m, T((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2));
/** Balok di antara dua titik denah. */
function bar(a, b, y0, y1, w, m) {
  const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
  add(new THREE.BoxGeometry(L, y1 - y0, w), m, T((a[0] + b[0]) / 2, (y0 + y1) / 2, (a[1] + b[1]) / 2, -Math.atan2(dz, dx)));
}
const cyl = (x, y0, y1, z, r0, r1, m, n = 14) => { const [a, b] = W(x, z); raw(() => add(new THREE.CylinderGeometry(r1, r0, y1 - y0, n), m, T(a, (y0 + y1) / 2, b))); };

/* ---------- Garis denah parametrik ---------- */
// Satu sisi: undakan simetris lalu tonjolan elips. `off` menggeser seluruh garis ke luar,
// dengan jumlah titik tetap, jadi beberapa garis bisa disambung menjadi lis miring.
function side(L, v0, steps, bulge, off) {
  const o = [[-(L + off), v0 + off]], back = []; let v = v0;
  for (const [h, dv] of steps) {
    o.push([-(h + off), v + off], [-(h + off), v + dv + off]);
    back.unshift([h + off, v + dv + off], [h + off, v + off]); v += dv;
  }
  if (bulge) {
    const { a, b, c = 0 } = bulge, t0 = Math.asin(Math.max(-1, off / Math.max(.05, b + off))), N = 36;
    for (let i = 0; i <= N; i++) { const t = Math.PI - t0 - (Math.PI - 2 * t0) * i / N; o.push([c + (a + off) * Math.cos(t), v + Math.max(.05, b + off) * Math.sin(t)]); }
  }
  return o.concat(back);
}
const FRONT = [[7.9, .9], [5.3, .9]], BULGE = { a: 3.9, b: 2.5 };
function mainOutline(off) {
  const front = side(HW, HD, FRONT, BULGE, off);
  const lane = side(HD, HW, [[5.6, .5]], { a: 2.6, b: .9 }, off).map(([u, v]) => [v, -u]);
  const rear = side(HW, HD, [[8.6, .5]], { a: 3.7, b: 2, c: 1 }, off).map(([u, v]) => [-u, -v]);
  const left = side(HD, HW, [[5.6, .5]], null, off).map(([u, v]) => [-v, u]);
  return { front, all: [...front, ...lane, ...rear, ...left] };
}
// Sayap belakang dua lantai, sisi dalamnya melengkung cekung ke massa utama.
const wingCurve = (off) => Array.from({ length: 21 }, (_, i) => { const t = i / 20, q = 1 - t, X = -4.2 + off; return [q * q * X + 2 * q * t * X + t * t * (.8 + off), q * q * (-18 - off) + 2 * q * t * -11.8 + t * t * -8.6]; });
const wingOutline = (off) => [[-HW - off, -8.6], [-HW - off, -18 - off], ...wingCurve(off)];

// Lubang tangga dalam; di mode Sekarang tertutup massa bangunan, jadi tidak terlihat.
const WELL = [[STAIR.x0, STAIR.zB], [STAIR.x2, STAIR.zB], [STAIR.x2, STAIR.zA], [STAIR.x0, STAIR.zA]].map(([x, z]) => [x / SX, z / 2]);

/** Lempeng dengan tepi berprofil: profile = [[offset, y], ...] dari bawah ke atas. */
function loft(outline, profile, m, capM = m, hole = null) { // hole: lubang tembus, mis. untuk tangga
  const rings = profile.map(([o, y]) => outline(o).map(([x, z]) => [x, y, z]));
  const pos = [];
  for (let r = 0; r < rings.length - 1; r++) for (let i = 0, n = rings[r].length; i < n; i++) {
    const a = rings[r][i], b = rings[r][(i + 1) % n], c = rings[r + 1][(i + 1) % n], d = rings[r + 1][i];
    pos.push(...a, ...b, ...c, ...a, ...c, ...d);
  }
  const mk = (p, mm) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); add(g, mm); };
  if (hole) { const lo = profile[0][1], hi = profile.at(-1)[1]; hole.forEach(([x, z], i) => { const [u, w] = hole[(i + 1) % hole.length]; pos.push(x, lo, z, u, lo, w, u, hi, w, x, lo, z, u, hi, w, x, hi, z); }); }
  mk(pos, m);
  for (const [ring, top] of [[rings[0], false], [rings.at(-1), true]]) {
    const pts = ring.map(p => new THREE.Vector2(p[0], p[2])), cap = [];
    const all = hole ? [...ring, ...hole.map(([x, z]) => [x, ring[0][1], z])] : ring;
    for (const f of THREE.ShapeUtils.triangulateShape(pts, hole ? [hole.map(p => new THREE.Vector2(...p))] : [])) {
      const [a, b, c] = f.map(i => all[i]);
      const up = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) > 0;
      cap.push(...a, ...(up === top ? [...b, ...c] : [...c, ...b]));
    }
    mk(cap, capM);
  }
}

/* ---------- Ornamen ---------- */
const lathe = (pts, n) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n);
const balusterG = lathe([[.07, 0], [.07, .05], [.04, .09], [.095, .24], [.085, .34], [.04, .5], [.045, .56], [.07, .6], [.07, .64]], 8);
const finialG = lathe([[.13, 0], [.13, .04], [.06, .08], [.11, .17], [.09, .25], [.02, .34], [0, .36]], 8);
/** Pagar balustrade mengikuti titik 3D [x,y,z]. */
function balustrade(path, m = mat.ornament, { gap = .3, post = 2.4 } = {}) {
  path = path.map(([x, y, z]) => { const [a, b] = W(x, z); return [a, y, b]; });
  raw(() => {
  let sinceB = gap / 2, sinceP = post;
  const putPost = (x, y, z, r) => { add(new THREE.BoxGeometry(.24, .98, .24), m, T(x, y + .49, z, r)); add(finialG, m, T(x, y + .98, z)); };
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i], b = path[i + 1], L = Math.hypot(b[0] - a[0], b[2] - a[2]); if (L < .01) continue;
    const ang = -Math.atan2(b[2] - a[2], b[0] - a[0]), slope = Math.atan2(b[1] - a[1], L), full = Math.hypot(L, b[1] - a[1]);
    for (const [h, t, w] of [[.05, .1, .22], [.8, .13, .26]]) {
      const g = new THREE.BoxGeometry(full + .06, t, w); g.rotateZ(slope);
      add(g, m, T((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + h, (a[2] + b[2]) / 2, ang));
    }
    for (let d = 0; d < L; d += .02) {
      const k = d / L, x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k, z = a[2] + (b[2] - a[2]) * k;
      if (sinceP >= post) { putPost(x, y, z, ang); sinceP = 0; sinceB = 0; }
      else if (sinceB >= gap) { if (sinceP < post - .16) add(balusterG, m, T(x, y + .1, z)); sinceB = 0; }
      sinceP += .02; sinceB += .02;
    }
  }
  const e = path.at(-1); putPost(...e, 0);
  });
}
/** Kolom klasik: alas, badan mengecil, kepala bertingkat. */
function column(x, z, y0, y1, m = mat.ornament, r = .24) {
  [x, z] = W(x, z);
  raw(() => {
  blockers[y0 < 1 ? 1 : y0 < 5 ? 2 : y0 < 9 ? 3 : 4].push([x - r, x + r, z - r, z + r]);
  box(x - r * 1.5, x + r * 1.5, y0, y0 + .22, z - r * 1.5, z + r * 1.5, m);
  cyl(x, y0 + .22, y0 + .36, z, r * 1.4, r * 1.15, m);
  cyl(x, y0 + .36, y1 - .55, z, r, r * .84, m);
  cyl(x, y1 - .55, y1 - .45, z, r * 1.1, r * 1.1, m);
  cyl(x, y1 - .45, y1 - .2, z, r * .85, r * 1.5, m);
  box(x - r * 1.6, x + r * 1.6, y1 - .2, y1, z - r * 1.6, z + r * 1.6, m);
  });
}
/** Panel lengkung antara dua kolom; cusps > 0 menghasilkan tepi bergerigi seperti lantai atas. */
function arch(a, b, yTop, h, cusps = 0, m = mat.concrete, w = .24) {
  a = W(...a); b = W(...b);
  const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), s = new THREE.Shape(), e = .22;
  s.moveTo(0, 0); s.lineTo(e, 0);
  for (let i = 1; i < 60; i++) { const t = Math.PI * (1 - i / 60), k = cusps ? 1 - .11 * Math.abs(Math.sin(cusps * t)) : 1; s.lineTo(L / 2 + (L / 2 - e) * Math.cos(t) * k, (h - .3) * Math.sin(t) * k); }
  s.lineTo(L - e, 0); s.lineTo(L, 0); s.lineTo(L, h); s.lineTo(0, h);
  const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }); g.translate(0, 0, -w / 2);
  raw(() => add(g, m, T(a[0], yTop - h, a[1], -Math.atan2(dz, dx))));
}
function arcade(pts, y0, y1, h, cusps, m) {
  pts.forEach(p => column(p[0], p[1], y0, y1, m));
  for (let i = 0; i < pts.length - 1; i++) arch(pts[i], pts[i + 1], y1, h, cusps);
}
function windowFront(x, y, z, w, h, frame = mat.ornament) {
  box(x - w / 2 - .1, x + w / 2 + .1, y - .1, y + h + .1, z, z + .08, frame);
  box(x - w / 2, x + w / 2, y, y + h, z + .04, z + .1, mat.glass);
  box(x - .03, x + .03, y, y + h, z + .08, z + .13, frame); box(x - w / 2, x + w / 2, y + h * .65, y + h * .65 + .06, z + .08, z + .13, frame);
}

/* ---------- Lantai 1 ---------- */
layer = 'f1';
phase = 'n';
box(-10.7, 10.7, 0, 3.55, -5, 8.4, mat.inner);
box(-10.8, 10.8, 0, 3.55, 8.4, 8.6, mat.cream);
for (const [a, b] of [[-10.3, -6.9], [-6.5, -3.1], [3.1, 6.5], [6.9, 10.3]]) {
  box(a, b, 0, 2.75, 8.55, 8.68, mat.shutter);
  for (let i = 1; i < 8; i++) { const x = a + (b - a) * i / 8; box(x - .025, x + .025, .05, 2.7, 8.66, 8.72, mat.shutterLine); }
  for (const y of [.9, 1.8]) box(a, b, y, y + .04, 8.66, 8.72, mat.shutterLine);
  box(a, b, 2.95, 3.2, 8.58, 8.64, mat.inner);
}
// Serambi putih
box(-2.7, 2.7, 0, 3.5, 8.6, 10.2, mat.cream);
box(-2.1, 2.1, .45, 2.75, 10.2, 10.26, mat.wood);
for (const x of [-1.55, 1.55]) box(x - .42, x + .42, 1.1, 2.5, 10.25, 10.3, mat.glass);
box(-.62, .62, .45, 2.6, 10.25, 10.31, mat.inner);
for (const s of [-1, 1]) box(s * .92 - .28, s * .92 + .28, .5, 2.6, 10.25, 10.33, mat.wood);
phase = '';
box(-3.2, 3.2, 0, .45, 10.2, 13, mat.white);
for (let i = 0; i < 3; i++) box(-1.7, 1.7, 0, .36 - i * .12, 13, 13.35 + i * .35, mat.cream);
for (const x of [-2.75, -1.85, 1.85, 2.75]) column(x, 12.6, .45, 2.95, mat.white, .2);
at('c1', '', () => add(new THREE.CylinderGeometry(3.95, 3, .72, 48), mat.white, T(0, 3.29, 10.85, 0, 1, 1, .74)));
for (const s of [-1, 1]) balustrade([[s * 2.7, .45, 12.95], [s * 1.75, .45, 12.95]], mat.white, { gap: .24, post: .9 });
for (const [x, h] of [[-3.7, 1.9], [-3.95, 1.3], [3.7, 1.9], [3.95, 1.3]]) { phase = x > 0 ? 'n' : ''; box(x - .3, x + .3, 0, .4, 12.7, 13.3, mat.white); for (let i = 0; i < 4; i++) cyl(x + (rnd() - .5) * .35, .4, h * (.6 + rnd() * .4), 13 + (rnd() - .5) * .35, .1, .07, mat.leaf, 6); }
phase = ''; // pot kanan hanya di mode Sekarang; di Impian tempatnya jadi jalan masuk kafe outdoor
// Selasar belakang & sisi
const rearX = [10.7, 7.2, 3.7, .6];
arcade(rearX.map(x => [x, -8.7]), 0, 3.55, 1.9, 0, mat.concrete);
box(10.45, 10.75, 0, 3.55, -8.7, 8.4, mat.concrete);
for (const z of [-7, -4.2]) { box(10.7, 10.82, 0, 2.5, z - .75, z + .75, mat.shutter); box(10.7, 10.86, 2.5, 2.65, z - .9, z + .9, mat.ornament); }
at('f1', 'n', () => { box(10.74, 10.8, .3, 1.45, -1.6, 8.4, mat.cream); box(10.74, 10.8, 1.45, 2.6, -1.6, 8.4, mat.red); }); // cat putih-merah di sisi gang (Street View)
raw(() => { for (const z of [3.9, -1.8]) { box(11.72, 11.82, 2.62, 3.4, z - .42, z + .42, mat.ornament); box(11.74, 11.84, 2.7, 3.32, z - .34, z + .34, mat.glass); box(11.74, 11.86, 2.7, 3.32, z - .015, z + .015, mat.ornament); } }); // dua jendela kecil tinggi
box(-10.75, -10.45, 0, 3.55, -9, 8.4, mat.concrete);
for (const z of [-7, -3.6, 3.6, 7]) box(-10.86, -10.7, 0, 3.5, z - .2, z + .2, mat.ornament);
column(-10.7, 9.2, 0, 3.55, mat.cream);
// Sayap, lantai 1
at('f1', 'n', () => box(-11, -7.6, 0, 3.55, -17.9, -8.6, mat.inner));
box(-11.05, -4.3, 0, 3.55, -18.05, -17.75, mat.concrete);
for (let i = 0; i < 6; i++) { const x = -10.85 + i * 1.28; box(x - .16, x + .16, 0, 3.5, -18.2, -18, mat.ornament); }
box(-11.2, -4.2, 0, .45, -18.25, -17.8, mat.ornament);
for (const z of [-17.6, -14.5, -11.4]) box(-11.2, -11, 0, 3.5, z - .16, z + .16, mat.ornament);
const wingPts = [0, 6, 11, 15.5, 20].map(i => { const c = wingCurve(-.15); const k = Math.floor(i), f = i - k; const a = c[k], b = c[Math.min(20, k + 1)]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; });
arcade(wingPts, 0, 3.55, 1.8, 0, mat.concrete);
// Pelat balkon lantai 2 ikut lapisan lantai 1
layer = 'c1';
loft(o => mainOutline(o).all, [[-.5, 3.5], [-.05, 3.6], [.55, 4.08], [.55, 4.18], [.7, 4.2], [.7, 4.3]], mat.concrete, mat.inner, WELL);
loft(wingOutline, [[0, 3.48], [.1, 3.56], [.4, 3.95], [.4, 4.08], [.55, 4.12], [.55, 4.27]], mat.concrete, mat.inner);

layer = 'f1';
/* ---------- Tangga lengkung kiri depan ---------- */
let flight; const landing = {}; // jalur tangga & bordes atas, dipakai mode jalan dan mahasiswa
{
  const crv = new THREE.CubicBezierCurve3(V3(-9.53, 0, 18.3), V3(-11.73, 0, 15.5), V3(-13.38, 0, 12.2), V3(-9.81, 0, 9.6));
  const N = 25, L = [], R = [];
  const half = t => 1.15 + .6 * Math.max(0, 1 - t / .3) ** 2;                                  // anak tangga bawah melebar
  const soffit = t => t < .3 ? 0 : Math.min(4.3 * t - .4, 3.8 * Math.sin(Math.PI / 2 * (t - .3) / .7)); // sisi bawah melengkung tanpa tiang (sesuai foto)
  const at = (t, o, y) => { const p = crv.getPointAt(t), d = crv.getTangentAt(t); return [p.x - d.z * o, y, p.z + d.x * o]; };
  for (let i = 0; i < N; i++) {
    const t0 = i / N, t1 = (i + 1) / N, y = (i + 1) * Y.deck2 / N, l0 = Math.max(0, soffit(t0)), l1 = Math.max(0, soffit(t1)), w0 = half(t0), w1 = half(t1);
    const a = at(t0, -w0, l0), b = at(t1, -w1, l1), c = at(t1, w1, l1), d = at(t0, w0, l0), p = [];
    const quad = (q) => p.push(...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3]);
    const u = (v, h) => [v[0], h, v[2]];
    quad([u(a, y), u(b, y), u(c, y), u(d, y)]); quad([a, d, c, b]);
    [[a, b], [b, c], [c, d], [d, a]].forEach(([m, n]) => quad([m, n, u(n, y), u(m, y)]));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); add(g, mat.concrete);
  }
  for (let i = 0; i <= N; i++) { const y = Math.min(Y.deck2, i * Y.deck2 / N + .08); const w = half(i / N) - .1; L.push(at(i / N, -w, y)); R.push(at(i / N, w, y)); }
  balustrade(L); balustrade(R);
  for (const s of [-1, 1]) { // tiang bulat berkepala bola di kaki tangga
    const p = at(0, s * 1.75, 0); cyl(p[0], 0, .5, p[2], .3, .26, mat.white, 16); cyl(p[0], .5, 1.35, p[2], .17, .16, mat.ornament, 14); cyl(p[0], 1.35, 1.45, p[2], .24, .24, mat.ornament, 14);
    const q = W(p[0], p[2]); raw(() => add(new THREE.SphereGeometry(.17, 14, 10), mat.ornament, T(q[0], 1.6, q[1])));
  }
  for (let t = 0; t < 1; t += .02) if (soffit(t) < 1.95) for (let o = -half(t); o <= half(t); o += .3) { const p = at(t, o, 0), [x, z] = W(p[0], p[2]); blockers[1].push(Object.assign([x - .12, x + .12, z - .12, z + .12], { tangga: true })); } // bagian tangga yang terlalu rendah untuk dilewati
 // Bordes: menutup celah antara ujung tangga yang miring dan tepi balkon
  const flat2 = p => [p[0], p[2]], e0 = flat2(at(1, -1.15, 0)), e1 = flat2(at(1, 1.15, 0)), k0 = [-8.3, 9.2], k1 = [-8.3, 10.1], r1 = flat2(at(1, 1.05, 0));
  layer = 'c1'; const slab = new THREE.ExtrudeGeometry(new THREE.Shape([e0, e1, k1, k0, [-8.3, 8.8]].map(([x, z]) => new THREE.Vector2(x, -z))), { depth: .3, bevelEnabled: false }); slab.rotateX(-Math.PI / 2); add(slab, mat.concrete, T(0, Y.deck2 - .296, 0));
  layer = 'f2'; balustrade([[r1[0], Y.deck2, r1[1]], [k1[0], Y.deck2, k1[1]]]); layer = 'f1';
  landing.poly = [e0, e1, k1, k0, [-8.3, 8.7], [-10.6, 8.7]].map(p => W(...p)); landing.rails = [[r1, k1], [k0, k1]].map(l => l.map(p => W(...p)));
  flight = createFlight(Array.from({ length: 81 }, (_, i) => { const u = i / 80, p = at(u, 0, 0), [x, z] = W(p[0], p[2]); return { x, z, u, w: half(u) }; }), N, Y.deck2);
  phase = 'n'; raw(() => box(-14.4, -12, 0, 1.25, 12.05, 12.2, mat.cream)); // tembok rendah yang sekarang menutup kolong
  phase = '';
}

/* ---------- Lantai atas ---------- */
const frontCols = [[-10.7, 8.8], [10.7, 8.8], [-3, 12.2], [-2.1, 12.7], [2.1, 12.7], [3, 12.2]];
function upperFloor(y0, y1, rail, cusps) {
  const own = phase; phase = 'n';
  if (!own) { box(-9, 9, y0, y1, -5.2, 6.4, mat.inner);
  for (const x of [-7.2, -4.6, 4.6, 7.2]) windowFront(x, y0 + .9, 6.4, 1.3, 1.5);
  box(-1.1, 1.1, y0, y0 + 2.5, 6.4, 6.5, mat.ornament); box(-.9, .9, y0, y0 + 2.35, 6.45, 6.55, mat.glass);
  for (const x of [5.8, 1.6]) { box(x - .9, x + .9, y0, y0 + 2.3, -5.3, -5.2, mat.glass); } }
  phase = own;
  frontCols.forEach(c => column(c[0], c[1], y0, y1));
  const zs = [8.8, 4.1, 1.175, -1.175, -4.1, -8.7];
  arcade(zs.slice(1).map(z => [10.7, z]), y0, y1, 1.25, cusps); arch([10.7, 8.8], [10.7, 4.1], y1, 1.25, cusps);
  arcade(zs.slice(1).map(z => [-10.7, z]), y0, y1, 1.25, cusps); arch([-10.7, 8.8], [-10.7, 4.1], y1, 1.25, cusps);
  balustrade(rail);
  for (const x of [-9.3, -6.6, -4.5, 4.5, 6.6, 9.3]) box(x - .13, x + .13, y1 - .22, y1 + .02, 6.4, Math.abs(x) > 7.9 ? 9 : Math.abs(x) > 5.3 ? 9.9 : 10.7, mat.concrete);
  for (const x of [-2.1, 0, 2.1]) box(x - .13, x + .13, y1 - .22, y1 + .02, 6.4, 12.9, mat.concrete);
}
const withY = (pts, y) => pts.map(([x, z]) => [x, y, z]);
layer = 'f2';
upperFloor(Y.deck2, 7.6, withY([...mainOutline(.4).front.slice(1), [HW + .4, HD + .4]], Y.deck2), 0);
arcade([10.7, 7.2, 3.7, .6].map(x => [x, -8.7]), Y.deck2, 7.6, 1.5, 0);
box(10.55, 10.75, Y.deck2, 7, -8.5, -4.6, mat.brick);
balustrade(withY([[HW + .3, HD + .4], [HW + .3, -8.9]], Y.deck2), mat.ornament, { post: 3.1 });
at('f2', 'n', () => balustrade(withY([[HW + .3, -9.1], [.9, -9.1]], Y.deck2), mat.ornament, { post: 3.45 }));
at('f2', 'd', () => { for (const [a, b] of [[HW + .3, 10.36], [9.07, .9]]) balustrade(withY([[a, -9.1], [b, -9.1]], Y.deck2), mat.white, { post: 3.45 }); }); // celah untuk jembatan tangga putar
balustrade(withY([[-HW - .3, 9.2], [-HW - .3, -8.6]], Y.deck2), mat.ornament, { post: 3.1 });
phase = 'n';
cyl(9.9, 4.3, 5.7, -9.5, .55, .55, mat.blue, 20); cyl(9.9, 5.7, 5.85, -9.5, .5, .2, mat.blue, 20); // toren air lama; di mode Impian pindah ke atap
cyl(8.6, 4.3, 5.2, -9.5, .36, .36, mat.blue, 16); cyl(8.6, 5.2, 5.32, -9.5, .33, .14, mat.blue, 16); // toren kecil di sebelahnya
phase = '';
// Sayap, lantai 2
at('f2', 'n', () => {
  box(-11, -7.6, Y.deck2, 7.6, -17.8, -8.6, mat.inner);
  for (const [a, b] of [[-17, -15.6], [-14.6, -11.6], [-10.6, -9.4]]) { // kusen kayu menghadap halaman, sesuai foto
    box(-7.6, -7.56, 5.2, 6.9, a, b, mat.glass);
    const n = Math.round((b - a) / .7);
    for (let i = 0; i <= n; i++) { const z = a + (b - a) * i / n; box(-7.6, -7.48, 5.15, 6.95, z - .035, z + .035, mat.ornament); }
    for (const y of [5.15, 6.45, 6.88]) box(-7.6, -7.48, y, y + .07, a, b, mat.ornament);
  }
});
wingPts.forEach(([x, z]) => column(x, z, Y.deck2, 7.6)); // sesuai foto: pilar sayap lantai 2 langsung ke balok, tanpa lengkungan
balustrade(withY(wingCurve(.2).slice(1, 19), Y.deck2), mat.ornament, { post: 2.2 });
box(-11, -4.4, Y.deck2, 7.6, -17.95, -17.75, mat.concrete);
for (const [a, b] of [[-10.5, -8.3], [-7.3, -5]]) { box(a, b, 5.35, 7.05, -18.03, -17.9, mat.brick); box(a - .1, b + .1, 5.15, 5.35, -18.2, -17.9, mat.ornament); }
for (const x of [-10.8, -7.8, -4.6]) box(x - .25, x + .25, Y.deck2, 7.6, -18.15, -17.85, mat.ornament);
box(-11.02, -10.9, Y.deck2, 7.6, -17.8, -8.6, mat.concrete);
box(-11.1, -10.95, 5.35, 7.05, -16.9, -14.6, mat.brick);
layer = 'c2';
loft(o => mainOutline(o).all, [[0, 7.5], [.35, 7.56], [.4, 7.72], [1.2, 8.24], [1.2, 8.36], [1.42, 8.4], [1.42, 8.6]], mat.concrete, mat.inner, WELL);
loft(wingOutline, [[0, 7.46], [.25, 7.52], [.35, 7.75], [1.05, 8.4], [1.05, 8.55], [1.25, 8.6], [1.25, 8.82]], mat.concrete);

layer = 'f3';
upperFloor(Y.deck3, 11.8, withY([...mainOutline(1.1).front, [HW + 1.1, HD + 1.1]], Y.deck3), 7);
arcade([10.7, 7.2, 3.7, .6, -3.2, -7, -10.7].map(x => [x, -8.7]), Y.deck3, 11.8, 1.35, 7); // empat pilar kanan tepat di atas pilar lantai 2; sisanya di atas pelat sayap
// Pelat di atas lantai 3: tertutup, atau berlubang tangga bila lantai 4 dibangun
const EAVE = [[0, 11.7], [.35, 11.76], [.42, 11.95], [1.3, 12.5], [1.3, 12.64], [1.55, 12.68], [1.55, 12.9]], RISE = 4.3;
at('c3', 'q', () => loft(o => mainOutline(o).all, EAVE, mat.concrete, mat.inner)); at('c3', 'k', () => loft(o => mainOutline(o).all, EAVE, mat.concrete, mat.inner, WELL));
const RAIL4 = [[9.07, -10.1], [-5.6, -10.1]], RAIL4L = [[-10.95, -10.1], [-12.1, -10.1], [-12.1, 10.1]], RAIL4R = [[12.1, 10.1], [12.1, -10.1], [10.36, -10.1]]; // celah di antaranya untuk jembatan tangga putar
for (const [l, p, up] of [['f4', 'k', 0], ['f5', 'l', RISE]]) at(l, p, () => {
  const y = Y.top + up;
  upperFloor(y, 16.1 + up, withY([...mainOutline(1.1).front, [HW + 1.1, HD + 1.1]], y), 7);
  arcade([10.7, 7.2, 3.7, .6, -3.2, -7, -10.7].map(x => [x, -8.7]), y, 16.1 + up, 1.35, 7);
  for (const r of [RAIL4, RAIL4L, RAIL4R]) balustrade(withY(r, y), mat.ornament, { post: 3.1 });
});
for (const [l, p, n, well] of [['c4', 'm', 1], ['c4', 'l', 1, WELL], ['c5', 'l', 2]]) at(l, p, () => loft(o => mainOutline(o).all, EAVE.map(([o, y]) => [o, y + n * RISE]), mat.concrete, mat.inner, well));

/* ---------- Atap ---------- */
layer = 'roof';
function hip(x0, x1, z0, z1, y, h, inset) {              // bubungan sejajar sumbu z
  const cx = (x0 + x1) / 2, a = V3(cx, y + h, z0 + inset), b = V3(cx, y + h, z1 - inset);
  const p = [V3(x0, y, z0), V3(x1, y, z0), V3(x1, y, z1), V3(x0, y, z1)];
  const tri = [p[0], a, p[1], p[1], a, b, p[1], b, p[2], p[2], b, p[3], p[3], b, a, p[3], a, p[0]];
  const g = new THREE.BufferGeometry().setFromPoints(tri); g.computeVertexNormals(); add(g, mat.roof);
  const ridge = (s, e) => { const d = e.clone().sub(s), q = new THREE.CylinderGeometry(.13, .13, d.length(), 8); add(q, mat.roof, new THREE.Matrix4().compose(s.clone().add(e).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize()), V3(1, 1, 1))); };
  ridge(a, b); ridge(p[0], a); ridge(p[1], a); ridge(p[2], b); ridge(p[3], b);
}
box(-7.4, 7.4, 12.9, 13.25, -6.9, 7.1, mat.concrete);
hip(-7.9, 7.9, -7.4, 7.6, 13.2, 3.3, 6);
box(-3, 3, 12.9, 13.25, 7, 10.3, mat.concrete);
hip(-3.5, 3.5, 0, 10.8, 13.22, 2.5, 3);
hip(-3.2, 2.6, -9.6, 0, 13.22, 2.2, 2.6); // sopi-sopi belakang, terlihat di citra satelit
// Kisi balok beton di tepi atap (terlihat di citra satelit)
for (let x = -11; x <= 11.01; x += 2.2) { const f = Math.abs(x) > 7.9 ? 10.2 : Math.abs(x) > 5.3 ? 11 : 11.9; box(x - .1, x + .1, 12.9, 13.12, Math.abs(x) < 7.5 ? 7 : -10.2, f, mat.ornament); if (Math.abs(x) < 7.5) box(x - .1, x + .1, 12.9, 13.12, -10.4, -6.8, mat.ornament); }
raw(() => { for (let z = -12.6; z <= 12.7; z += 2.52) for (const s of [-1, 1]) box(Math.min(s * 8, s * 13.3), Math.max(s * 8, s * 13.3), 12.9, 13.1, z - .1, z + .1, mat.ornament); });

/* ---------- Tapak & lingkungan ---------- */
layer = 'site';
const flat = (x0, x1, z0, z1, y, m) => box(x0, x1, y - .3, y, z0, z1, m);
flat(-90, 90, -90, 90, -.12, mat.soil);
flat(-16.7, 11, -8, 25, 0, mat.paving);
flat(-90, 90, 25, 33, -.03, mat.asphalt);
raw(() => { flat(12.35, 15.45, -11.9, 28, -.02, mat.asphalt); flat(12, 12.35, -11.9, 28, -.01, mat.concrete); }); // gang menempel ke dinding gedung, hanya ada bibir saluran
const flatPoly = (pts, y, m) => raw(() => { const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)))); g.rotateX(-Math.PI / 2); g.translate(0, y, 0); add(g, m); });
// Gang samping membelok mengikuti tepi sawah (diukur dari citra satelit)
const alleyOut = ALLEY.map(([x, z], i) => { const a = ALLEY[Math.max(0, i - 1)], q = ALLEY[Math.min(ALLEY.length - 1, i + 1)], l = Math.hypot(q[0] - a[0], q[1] - a[1]); return i ? [x - (q[1] - a[1]) / l * 3.4, z + (q[0] - a[0]) / l * 3.4] : [15.45, z]; });
flatPoly([...ALLEY, ...alleyOut.reverse()], -.01, mat.asphalt);
flat(-11, 11.2, -18, -8, -.02, mat.soil);
const PADDY = [[-26, -22.4], [14.8, -22.4], ...ALLEY.slice(2, 8), [8, -61], [-26, -61]];
flatPoly(PADDY, -.06, mat.paddy);
raw(() => flat(-60, -18.5, -61, 27.5, -.07, mat.paddy)); // sawah tetangga di sisi kiri
for (const z of [-32, -45]) { at('site', 'p', () => box(-24, -1, -.1, .16, z - .3, z + .3, mat.soil)); at('site', 'n', () => box(-1, 16.5, -.1, .16, z - .3, z + .3, mat.soil)); }
raw(() => { for (const z of [-18, 4]) for (const [p, a, b] of [['V', -60, -45], ['7', -45, -31], ['6', -31, -18.5]]) at('site', p, () => box(a, b, -.1, .14, z - .3, z + .3, mat.soil)); at('site', 'V', () => box(-60, PLOT.x, -.1, .14, -40.3, -39.7, mat.soil)); at('site', 'p', () => box(PLOT.x, -18.5, -.1, .14, -40.3, -39.7, mat.soil)); });
// Bangunan samping abu-abu (dibongkar di mode Impian)
phase = 'n';
box(6.7, 10.9, 0, 3.1, 10.8, 20, mat.annex); box(6.6, 11, 3.1, 3.2, 10.7, 20.1, mat.red); box(6.7, 10.9, 3.2, 3.24, 10.8, 20, mat.annex);
box(6.6, 6.72, .1, 2.5, 11.6, 14.6, mat.shutter); for (let i = 0; i < 9; i++) box(6.54, 6.62, .1, 2.5, 11.7 + i * .35, 11.76 + i * .35, mat.shutterLine);
phase = '';
// Pagar belakang sesuai foto (dibuka di mode Impian): batako dan tiang beton di sisi sawah, tembok plesteran di sisi gang
phase = 'n';
for (let x = 12.8; x > -4; x -= 2.1) {
  box(x - .13, x + .13, 0, 2.05 + rnd() * .2, -18.76, -18.49, mat.ornament);
  if (x - 2.1 > -5) for (let i = 0; i < 4; i++) { const a = x - 1.97 + i * .46; box(a, a + .46, 0, 1.4 + Math.floor(rnd() * 3) * .2, -18.7, -18.55, mat.batako); } // tepi atas rompal per baris batako
}
raw(() => { // tembok sisi gang: miring dari sudut gedung mengikuti tepi gang
  const A = [11.95, -11.9], B = [13.96, -21.6], n = 20, dx = (B[0] - A[0]) / n, dz = (B[1] - A[1]) / n, L = Math.hypot(dx, dz), ry = -Math.atan2(dz, dx);
  for (let i = 0; i < n; i++) { const h = 1.75 + Math.sin(i * .8) * .12 + rnd() * .1, x = A[0] + dx * (i + .5), z = A[1] + dz * (i + .5); add(new THREE.BoxGeometry(L + .02, h, .17), mat.plaster, T(x, h / 2, z, ry)); add(new THREE.BoxGeometry(L + .02, .35, .29), mat.plaster, T(x, .175, z, ry)); }
  box(B[0] - .2, B[0] + .2, 0, 2.3, B[1] - .18, B[1] + .18, mat.ornament);
});
// Balustrade halaman mengelilingi area cekung; ukuran dan posisinya perkiraan dari satu foto
const pondEdge = [[10.2, -16.8], [10.2, -11.4], [6.2, -11.4], ...Array.from({ length: 13 }, (_, i) => { const t = Math.PI * (i + 1) / 14; return [6.2 - Math.sin(t) * 4, -14.1 + Math.cos(t) * 2.7]; }), [6.2, -16.8], [10.2, -16.8]];
flatPoly(pondEdge.map(p => W(...p)), .03, mat.pond);
for (let i = 0; i < pondEdge.length - 1; i++) { const [a, b] = [W(...pondEdge[i]), W(...pondEdge[i + 1])], L = Math.hypot(b[0] - a[0], b[1] - a[1]); raw(() => add(new THREE.BoxGeometry(L + .1, .3, .3), mat.concrete, T((a[0] + b[0]) / 2, .15, (a[1] + b[1]) / 2, -Math.atan2(b[1] - a[1], b[0] - a[0])))); }
balustrade(withY(pondEdge, .28), mat.ornament, { post: 2.2 });
phase = '';
// Rumah tetangga
for (const [x, z, w, d, h] of [[20.9, -14, 9, 8, 3.2], [20.6, -2, 10, 9, 3.4], [20.1, 11, 9, 10, 3.3], [30, -29, 9, 9, 3.1], [30, -42, 10, 9, 3.3]]) { box(x - w / 2, x + w / 2, 0, h, z - d / 2, z + d / 2, mat.house); hip(x - w / 2 - .7, x + w / 2 + .7, z - d / 2 - .7, z + d / 2 + .7, h, 2, w / 2.2); }
// Pohon
function tree(x, z, h, r, m) { [x, z] = W(x, z); if (phase !== 'n') blockers[1].push(Object.assign([x - .2, x + .2, z - .2, z + .2], phase && phase !== 'd' && { phase })); raw(() => { cyl(x, 0, h, z, .24, .14, mat.bark, 8); for (let i = 0; i < 9; i++) { const g = new THREE.IcosahedronGeometry(r * (.45 + rnd() * .35), 1), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const f = 1 + .13 * Math.sin(p.getX(k) * 9 + p.getY(k) * 7 + p.getZ(k) * 11); p.setXYZ(k, p.getX(k) * f, p.getY(k) * f * .8, p.getZ(k) * f); } g.computeVertexNormals(); add(g, m, T(x + (rnd() - .5) * r * 1.5, h + (rnd() - .2) * r, z + (rnd() - .5) * r * 1.5)); } }); }
[[23.5, -21.5, 3, 2.2, 'leaf2'], [-17, -13, 3.2, 2.6], [-20, -20, 4, 3], [-25, -6, 3.5, 2.6], [-27, -30, 4, 3.4], [-30, -46, 4, 3.6], [-34, 21, 3, 2.2], [30, -40, 4, 3.5], [-12, -62, 4, 3.4], [2, -64, 4.4, 3.8], [32, 20, 4, 3]].forEach(([x, z, h, r, m], i) => { phase = i === 1 ? 'n' : inUni(...W(x, z)) ? 'V' : inPlot(...W(x, z)) || i === 9 ? 'p' : ['', '6', '7'][inLot(...W(x, z))]; tree(x, z, h, r, mat[m || 'leaf']); }); // satu pohon di sisi kiri jadi jalur mobil di mode Impian
phase = '';
// Tiang & kabel listrik
const poles = [[18.7, -20.5], [14.65, 1], [14.65, 23.8]];
poles.forEach(([x, z]) => { cyl(x, 0, 8.6, z, .13, .1, mat.bark, 8); box(x - .8, x + .8, 8.1, 8.2, z - .05, z + .05, mat.bark); });
const wires = [];
for (const o of [-.7, 0, .7]) for (const [a, b] of [[[24, -75], poles[0]], [poles[0], poles[1]], [poles[1], poles[2]]]) for (let i = 0; i < 14; i++) for (const k of [i / 14, (i + 1) / 14]) { const p = W(a[0], a[1]), q = W(b[0], b[1]); wires.push(V3(p[0] + (q[0] - p[0]) * k + o, 8.25 - 2.2 * k * (1 - k), p[1] + (q[1] - p[1]) * k)); }
scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(wires), new THREE.LineBasicMaterial({ color: '#1f2326' })));
// Umbul-umbul
const flagM = ['#d92c25', '#f4f2ea', '#2c9a45', '#f08a24', '#2747b8'].map(color => M({ color }));
phase = 'n';
[[13.2, -23], [9.6, -21], [5.2, -21.5], [-.4, -22.5]].forEach(([x, z], n) => {
  cyl(x, 0, 5, z, .04, .03, mat.ornament, 6);
  for (let i = 0; i < 7; i++) { const y = 4.8 - i * .5, g = new THREE.BufferGeometry().setFromPoints([V3(0, 0, 0), V3(0, -.5, 0), V3(.62, -.42 - .05 * Math.sin(i), .12 * Math.sin(i + n))]); g.computeVertexNormals(); add(g, flagM[(i + n) % 5], T(x, y, z)); }
});
phase = '';
// Rumput (instanced)
const grass = [];
function blades(p, n, place, color, h) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.05, 0, 0, .05, 0, 0, .06, 1, .16, 0, 0, -.05, 0, 0, .05, -.14, .9, 0], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Array(6).fill([0, 1, 0]).flat(), 3));
  const im = new THREE.InstancedMesh(g, M({ color: '#fff' }), n), c = new THREE.Color();
  for (let i = 0; i < n; i++) { const [x, z] = W(...place()), s = h * (.65 + rnd() * .6); im.setMatrixAt(i, T(x, -.08, z, rnd() * 6.3, 1.5, s, 1.5 * s)); im.setColorAt(i, c.set(color).offsetHSL((rnd() - .5) * .05, 0, (rnd() - .5) * .12)); }
  im.receiveShadow = true; im.frustumCulled = false; scene.add(im); grass.push([p, im]);
}
blades('n', 2600, () => rnd() < .75 ? [-4 + rnd() * 17, -18.9 - rnd() * 1.7] : [-3 + rnd() * 15.4, -18.4 + rnd() * .9], '#5c8a34', .55); // semak liar di kaki pagar
const inPoly = (pts, x, z) => { let h = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [a, p] = pts[i], [q, r] = pts[j]; if ((p > z) !== (r > z) && x < (q - a) * (z - p) / (r - p) + a) h = !h; } return h; };
{ // padi: yang tumbuh di tanah kampus hanya tampil di mode Sekarang
  const keep = [], own = [];
  while (keep.length + own.length < 26000) { const r = rnd(), x = -26 + rnd() * 46, z = -22.5 - r * Math.sqrt(r) * 38; if (inPoly(PADDY, x, z)) (inPoly(LOT, x, z) ? own : keep).push([x, z]); }
  for (let i = 0; i < 15000; i++) { const r = rnd(); keep.push([-18.8 - r * r * 30, -60 + rnd() * 87]); }
  const gone = keep.filter(q => inPlot(...q)), lots = [1, 2].map(n => keep.filter(q => inLot(...q) === n)), stay = keep.filter(q => !inPlot(...q) && !inLot(...q) && !inUni(...q)), left = keep.filter(q => inUni(...q) && !inPlot(...q) && !inLot(...q));
  raw(() => { blades('', stay.length, () => stay.pop(), '#79b535', .55); blades('V', left.length, () => left.pop(), '#79b535', .55); blades('p', gone.length, () => gone.pop(), '#79b535', .55); lots.forEach((q, i) => blades('67'[i], q.length, () => q.pop(), '#79b535', .55)); blades('n', own.length, () => own.pop(), '#79b535', .55); });
}
blades('n', 2600, () => { const a = rnd() * 6.3, r = Math.sqrt(rnd()); return [-3 + Math.cos(a) * r * 4.4, 23 + Math.sin(a) * r * 1.3]; }, '#93ad50', 1.15);
blades('n', 1500, () => [-4 + rnd() * 16.5, -19.4 + rnd() * .7], '#6d8f3a', .6);

/* ---------- Versi Impian ---------- */
const campus = buildCampus({ at, raw, box, cyl, add, T, M, mat, texture, speckle, rnd, tree, blades, bar, flatPoly, capture, loft, wingOutline, balustrade, column, arch, flight });
campus.lights.forEach(l => scene.add(l));
const fresh = (base) => M({ map: texture(256, 5, (g, s) => { g.fillStyle = base; g.fillRect(0, 0, s, s); speckle(g, s, 350, .05); }), roughness: .85 });
const ivory = fresh('#ece5d6'), trim = fresh('#ebe6da'), green = M({ color: '#24584a', roughness: .55 });
const DREAM = new Map([
  [mat.concrete, ivory], [mat.ornament, trim], [mat.inner, trim], [mat.cream, trim], [mat.brick, ivory], [mat.annex, ivory],
  [mat.red, green], [mat.shutter, green], [mat.shutterLine, M({ color: '#1b463a' })],
  [mat.roof, M({ map: texture(512, 2.4, (g, s) => { g.fillStyle = '#7d3d28'; g.fillRect(0, 0, s, s); for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { g.fillStyle = `hsl(${13 + rnd() * 6},${48 + rnd() * 8}%,${40 + rnd() * 7}%)`; g.fillRect(i * s / 8, j * s / 8, s / 8 - 3, s / 8 - 6); } }) })],
]);

/* ---------- Rakit ---------- */
const groups = {}, swaps = [];
for (const key in bins) {
  const g = groups[key] = new THREE.Group(); scene.add(g);
  for (const [m, list] of bins[key]) {
    const mesh = new THREE.Mesh(mergeGeometries(list), m); mesh.castShadow = !m.transparent; mesh.receiveShadow = true; g.add(mesh); list.length = 0;
    // atap rumah tetangga (lapisan site) tidak ikut diperbarui
    if (DREAM.has(m) && !/[dt]$/.test(key) && !(key === 'site' && m === mat.roof)) swaps.push([mesh, m, DREAM.get(m)]);
  }
}

for (const [key, mesh] of campus.signs) groups[key].add(mesh);

// Pintu rahasia kafe: rak didorong masuk ke dapur, lalu bergeser ke samping
const secret = new THREE.Group(); groups.f1d.add(secret); secret.userData.open = 0;
{ const by = new Map(); for (const [g, m] of campus.secret) (by.get(m) ?? by.set(m, []).get(m)).push(g); for (const [m, list] of by) { const o = new THREE.Mesh(mergeGeometries(list), m); o.castShadow = o.receiveShadow = true; secret.add(o); } }
function moveSecret(dt) {
  const near = walk.active ? walk.floor === 1 && Math.hypot(walk.pos.x - geser(walk.pos.x) - SECRET.wall, walk.pos.z - (SECRET.z0 + SECRET.z1) / 2) < 2 : state.dream && state.floor === 1, // denah lantai 1: selalu terbuka supaya jalannya terlihat
     o = secret.userData.open, t = Math.max(0, Math.min(1, o + (near ? dt : -dt) / .9));
  if (t === o) return;
  const ease = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
  secret.userData.open = t; secret.position.set(ease(t / .55) * .52, 0, ease((t - .5) / .5) * 1.1); secretTwin?.position.copy(secret.position); dirty = Math.max(dirty, 1);
}

/* ---------- Gedung kembar: memakai geometri gedung utama yang sama, hanya digeser ---------- */
/** Salinan geometri yang hanya berisi segitiga yang lolos uji; ok menerima letak (x, y, z) tiap sudutnya. */
function saring(g, ok) {
  const p = g.attributes.position, keep = []; for (let i = 0; i < p.count; i += 3) if ([i, i + 1, i + 2].every(k => ok(p.getX(k), p.getY(k), p.getZ(k)))) keep.push(i, i + 1, i + 2);
  const out = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv']) { const a = g.attributes[k]; out.setAttribute(k, new THREE.Float32BufferAttribute(keep.flatMap(i => Array.from({ length: a.itemSize }, (_, j) => a.array[i * a.itemSize + j])), a.itemSize)); }
  return out;
}
/** Gudang parkiran di belakang sayap bukan bagian gedung. */
const trim2 = g => { g.computeBoundingBox(); return g.index || g.boundingBox.min.z > -22 ? g : saring(g, (x, y, z) => z > -22.5); };
/** Bagian halaman depan yang ikut disalin: kafe outdoor, ramp kursi roda beserta bordesnya, lalu taman depan dengan pos satpam. */
const diHalaman = (x, z) => (z > 11.45 && ((x > 3.38 && x < 12 && z < 17.36) || (x > -9.7 && x < -2.9 && z < (x > -3.6 ? 15.4 : x > -4.75 ? 14.6 : 13.7)))) || (x > -4.46 && x < 8.3 && z > 21.5 && z < 27.4);
/** Food court di plaza belakang, termasuk undakan dari selasar; pagar tanaman belakangnya tidak ikut karena di Gedung 2 tersambung ke perluasan. */
const diPlaza = (x, z) => x > -4.46 && x < 12.95 && z > -22.2 && z < -11.8;
const twin = new THREE.Group(), twins = {}; twin.position.x = UNI.dx; scene.add(twin);
{ const dreamOf = new Map(swaps.map(([mesh, , dream]) => [mesh, dream]));
  for (const key in groups) {
    if (key.startsWith('site') || (!LAYERS.includes(key) && /[nsberzoxaURSTcf]$/.test(key))) continue; // tanpa tapak, dome, dan food court
    const g = twins[key] = new THREE.Group(); twin.add(g);
    for (const o of groups[key].children) { const q = o.clone(); if (o.isMesh) q.geometry = trim2(o.geometry); if (dreamOf.has(o)) q.material = dreamOf.get(o); g.add(q); }
  }
  for (const key of ['sited', 'siteo', 'sitex', 'c1o', 'siteg', 'siteh', 'sitej']) { const g = twins[key] = new THREE.Group(); twin.add(g); for (const o of groups[key].children) if (o.isMesh) { // 'o' / 'x' = gerobak buka / tutup
    if (o.position.lengthSq()) { const { x, z } = o.position; if (diHalaman(x, z) || diPlaza(x, z)) g.add(o.clone()); continue; } // papan nama
    const q = saring(o.geometry, (x, y, z) => diPlaza(x, z) || (diHalaman(x, z) && !(o.material === mat.leaf && z < 17.4 && y > 1.2))); if (q.attributes.position.count) { const m = new THREE.Mesh(q, o.material); m.castShadow = o.castShadow; m.receiveShadow = true; g.add(m); }
  } }
  // Dinding dan perabot lantai 1 Gedung 2: penghalang Gedung 1 yang digeser; dan = fase aslinya, yang juga harus aktif
  for (const b of blockers[1].filter(b => !b.tangga && !'UTQYZ'.includes(b.phase || '-') && b[0] > -12.3 && b[1] < 12.4 && b[2] > -21.3 && b[3] < 17.4 && !(diPlaza(b[0], b[2]) && diPlaza(b[1], b[3])) && !(b[0] > 3.38 && b[2] > 11.45))) blockers[1].push(Object.assign([b[0] + UNI.dx, b[1] + UNI.dx, b[2], b[3]], { phase: 'U', dan: b.phase, optional: b.optional }));
  for (const b of blockers[1].filter(b => !'UQ'.includes(b.phase || '-') && (b.tangga || (b[0] > 3.38 && b[1] < 12 && b[2] > 11.45 && b[3] < 17.4) || (b[0] > -4.46 && b[1] < 8.3 && b[2] > 21.5 && b[3] < 27.4) || (diPlaza(b[0], b[2]) && diPlaza(b[1], b[3]))))) { const dx = UNI.dx + (b.phase === 'j' ? GESER_LAPAK : 0); blockers[1].push(Object.assign([b[0] + dx, b[1] + dx, b[2], b[3]], { phase: 'U' })); }; }
const secretTwin = twins.f1d?.children[groups.f1d.children.indexOf(secret)]; // pintu rahasia dapur di Gedung 2, bergerak bersama yang asli
function showTwin() { twin.visible = phaseOn('U'); for (const key in twins) { const { visible, position } = groups[key]; twins[key].visible = visible; twins[key].position.set(position.x, position.y, 0); } }
let lapak = 0;
/** Geser dua gerobak beserta orang dan penghalangnya, sehingga gapura belakang food court lurus ke jalan kaki dome. */
function geserLapak() {
  const x = phaseOn('s') ? GESER_LAPAK : 0, d = x - lapak; if (!d) return; lapak = x;
  for (const k of ['siteg', 'siteh', 'sitej', 'c1g']) groups[k].position.x = x;
  for (const b of blockers[1]) if (b.phase === 'j') { b[0] += d; b[1] += d; }
  life.setLapak(d, x ? GAPURA_DOME : 5.6);
}

/* ---------- Kamera, cahaya, kontrol ---------- */
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
scene.fog = new THREE.Fog('#c4dbea', 70, 190);
const hemi = new THREE.HemisphereLight('#d3e6f7', '#8a8166', 1.5), sun = new THREE.DirectionalLight('#fff', 3);
sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -.0004; sun.shadow.normalBias = .04;
Object.assign(sun.shadow.camera, { left: -46, right: 46, top: 46, bottom: -46, near: 1, far: 160 });
sun.target.position.set(0, 0, -14); scene.add(hemi, sun, sun.target);
const skyU = { hi: { value: new THREE.Color('#4f93d2') }, lo: { value: new THREE.Color('#d3e5f0') } };
scene.add(new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: skyU, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;uniform vec3 hi,lo;void main(){gl_FragColor=vec4(mix(lo,hi,smoothstep(0.,.6,normalize(p).y)),1.);\n#include <colorspace_fragment>\n}' })));
const camera = new THREE.PerspectiveCamera(48, 1, .3, 600);
const controls = new OrbitControls(camera, canvas);
Object.assign(controls, { enableDamping: true, minDistance: 6, maxDistance: 85, maxPolarAngle: 1.555, autoRotateSpeed: .8 });
controls.listenToKeyEvents(canvas);

const $ = id => document.getElementById(id), still = matchMedia('(prefers-reduced-motion:reduce)');
const VIEWS = {
  depan: ['Depan', [-1.5, 2.6, 43], [0, 6.9, 6]],
  sawah: ['Sisi sawah', [21, 11, -66], [2, 3.5, -16]],
  tangga: ['Tangga', [-30, 8, 37], [-3.5, 6.2, 5]],
  parkir: ['Parkir', [-16, 25, -62], [6, 0, -30]],
  dome: ['Dome', [-58, 34, 14], [-21, 0, -37]],
  kembar: ['Gedung 2', [-96, 20, 62], [-58, 5, 0]],
  masjid: ['Masjid', [-46, 20, 32], [-31, 6, -6]],
  atas: ['Atas', [15, 62, 35], [0, 2, 0]],
};
const cutaway = n => { const y = LEVEL[n].y; return [[4, y + 31, 21], [0, y, -2.5]]; };
const ALL = 9, FLOORS = [['Lantai 1', 1], ['Lantai 2', 2], ['Lantai 3', 3], ['Lantai 4', 4], ['Lantai 5', 5], ['Atap', ALL]]; // ALL = seluruh bangunan beserta atap
const state = { aktif: 9, open: true, view: 'tangga', floor: ALL, hour: 15, spin: false, dream: false, life: !still.matches };
let fly = null, dirty = 3;
const fit = () => Math.max(1, 1.15 / camera.aspect); // layar sempit: kamera mundur
/** Jumlah lantai tambahan yang sedang tampil. */
const added = () => state.dream ? options.up : 0;
function goto(k, instant) {
  const [, p, t] = VIEWS[k], tall = (k === 'depan' || k === 'tangga') && added(); // gedung lebih tinggi: mundur sedikit dan menengadah
  state.view = k; if (tall) flyTo(p.map((v, i) => t[i] + (v - t[i]) * (1 + .15 * tall) + (i === 1 ? 1.2 * tall : 0)), [t[0], t[1] + 1.8 * tall, t[2]], instant); else flyTo(p, t, instant);
}
function flyTo(p, t, instant, mundur = Math.min(fit(), 2)) {
  const to = V3(...t), pos = V3(...p).sub(to).multiplyScalar(mundur).add(to); pos.y = Math.max(pos.y, 1.6);
  if (instant || still.matches) { camera.position.copy(pos); controls.target.copy(to); fly = null; } else fly = { t: 0, p0: camera.position.clone(), t0: controls.target.clone(), p1: pos, t1: to };
  ui();
}
let sunSpot = [0, 0];
const setSunSpot = () => { sun.position.x = sunSpot[0] + sun.target.position.x; sun.position.z = sunSpot[1]; sun.target.updateMatrixWorld(); };
function setSun(h) {
  state.hour = h; const s = sunAt(h), e = Math.max(0, s.y); // posisi matahari sebenarnya untuk tanggal hari ini
  sunSpot = [s.x * 75, s.z * 75 - 14];
  const day = Math.max(0, e), night = THREE.MathUtils.smoothstep(h, 17.2, 19), warm = Math.pow(1 - day, 1.6), mix = THREE.MathUtils.lerp;
  sun.position.y = mix(10 + day * 58, 45, night); setSunSpot(); // setelah magrib cahaya ini berperan sebagai bulan
  sun.color.set('#fff6e6').lerp(new THREE.Color('#ff9c50'), warm).lerp(new THREE.Color('#8fa9dc'), night);
  sun.intensity = mix(1.6 + day * 1.8, .45, night); hemi.intensity = mix(1.2 + day * 1.1, .4, night);
  skyU.hi.value.set('#4f93d2').lerp(new THREE.Color('#5b78ab'), warm).lerp(new THREE.Color('#0a1226'), night);
  skyU.lo.value.set('#d3e5f0').lerp(new THREE.Color('#f5cfa6'), warm).lerp(new THREE.Color('#25324f'), night); scene.fog.color.copy(skyU.lo.value);
  document.body.classList.toggle('night', night > .5); state.night = night; setLights(); const open = h >= 8 && h < 21; if (open !== state.open) { state.open = open; refresh(); }
  if (sim.on) simulate(); $('hr').textContent = `${String(Math.floor(h)).padStart(2, '0')}.${String(h % 1 * 60).padStart(2, '0')}`; $('sun').value = h; dirty = 2;
}
function setLights() {
  campus.lamp.emissiveIntensity = .5 + state.night * 1.6; const dx = walk.active ? geser(walk.pos.x) : 0; // lampu ruangan ikut ke gedung tempat pemain berjalan, supaya jumlahnya tidak bertambah
  const high = (walk.active ? walk.floor : state.floor) === 5; // lampu lantai 4 dipakai bergantian dengan lantai 5 supaya jumlah lampu tidak bertambah
  for (const l of campus.lights) { const f = l.userData.floor; if (!l.userData.dome) l.position.x = (l.userData.x ??= l.position.x) + dx; if (f === 4) l.position.y = high ? 19.7 : 15.4; if (l.userData.dome) { if (phaseOn('z')) continue; l.position.set(...l.userData.home); l.color.set('#fff1d8'); l.intensity = phaseOn('s') ? 12 + state.night * 90 : 0; continue; } if (l.userData.court) { l.intensity = state.dream && state.open ? state.night * 16 : 0; continue; } l.intensity = !state.dream || f > shownFloors() || f > state.aktif || f === 4 && !phaseOn('k') ? 0 : f ? 6 + state.night * 34 : state.night * 40; }
}
/** Apakah lapisan fase ini tampil sekarang? Daftar fase ada di PHASES. */
const DOME_USE = { b: 'Olahraga', e: 'Acara', z: 'Pentas seni', r: 'Robotika' }; // isi dome, berganti lewat satu tombol
const olahragaOn = () => state.dream && options.stt && options.dome === 'b';
const PHASE_ON = {
  0: () => state.dream && !options.park, 1: () => state.dream && options.park > 0, 2: () => state.dream && options.park > 1, 3: () => state.dream && options.park === 1,
  4: () => state.dream && options.stt !== options.park > 0, 5: () => state.dream && options.stt !== options.park > 1, // pagar antara lahan parkir dan lahan dome: berdiri bila hanya salah satunya yang dibeli
  6: () => !PHASE_ON[1](), 7: () => !PHASE_ON[2](), // sawah tetangga yang belum dibeli
  k: () => added() > 0, q: () => !PHASE_ON.k(), l: () => added() > 1, m: () => added() === 1, u: () => PHASE_ON.k() && options.teras, v: () => PHASE_ON.l() && options.teras,
  ...Object.fromEntries(FOLDS.flatMap(({ id, floor, shut, open }) => { const built = () => state.dream && floor <= 3 + added(); return [[shut, () => built() && !options.folds[id]], [open, () => built() && !!options.folds[id]]]; })),
  U: () => state.dream && options.uni, V: () => !PHASE_ON.U(), M: () => PHASE_ON[1]() && !options.uni && !options.masjid, N: () => PHASE_ON[2]() && !options.uni && !options.masjid, // bentengnya digantikan pilar berkerawang di bawah masjid
  O: () => PHASE_ON.s() && !options.uni, P: () => PHASE_ON.U() && !options.shut, Q: () => PHASE_ON.U() && !!options.shut,
  T: () => PHASE_ON[2]() && options.masjid, W: () => PHASE_ON[1]() && !options.masjid, X: () => PHASE_ON[2]() && !options.masjid, // masjid di atas parkiran
  z: () => PHASE_ON.s() && options.dome === 'z',
  g: () => PHASE_ON.o(), h: () => PHASE_ON.x(), j: () => PHASE_ON.d(), // dua gerobak yang bergeser saat ada lahan dome
  i: () => PHASE_ON[1]() && !options.uni, // penyeberangan lama ke Parkir 1, digantikan selasar saat ada lahan universitas
  c: () => PHASE_ON.T() && !options.masjid2, f: () => PHASE_ON.T() && options.masjid2, // masjid satu / dua lantai
  Y: () => PHASE_ON.T() && !options.uni, Z: () => PHASE_ON.T() && options.uni, // sisi kiri bawah masjid: tertutup kerawang / terbuka ke jalan Gedung 2
  R: () => PHASE_ON.U() && state.open, S: () => PHASE_ON.U() && !state.open, // food court Gedung 2 buka / tutup
  n: () => !state.dream, d: () => state.dream, t: () => state.dream && options.teras, o: () => state.dream && state.open, x: () => state.dream && !state.open,
  s: () => state.dream && options.stt, a: () => state.dream && !options.stt, p: () => !(state.dream && options.stt), b: () => olahragaOn(), ...Object.fromEntries(ALAT_FASE.map(f => [f, () => olahragaOn() && perlu(f, options.sport)])), // perlengkapan olahraga yang terpasang, per sisi dome
  ...Object.fromEntries(SIMPAN_FASE.map(f => [f, () => phaseOn('s') && !(olahragaOn() && perlu(f.slice(7), options.sport))])), // yang sedang tersimpan di gudang
  e: () => PHASE_ON.s() && options.dome === 'e', r: () => PHASE_ON.s() && options.dome === 'r',
};
const phaseOn = p => !p || PHASE_ON[p]();
const shownFloors = () => walk.active ? ALL : state.floor;
/** Tampil/sembunyi lapisan sesuai mode, lantai, dan mode jalan. */
function refresh() {
  if (!options.stt || options.park < 2) options.uni = false; // lahan universitas menyambung ke parkir tahap 2 dan lahan dome
  if (options.park < 2 || !options.stt) options.masjid = false; /* tiangnya berdiri di kedua tahap parkir, tangga belakangnya dari lahan dome */ if (!options.masjid) options.masjid2 = false;
  const up = added(); if (state.floor < ALL && state.floor > 3 + up) state.floor = ALL;
  if (options.bus.length && !susun(options.bus, options.uni)) { options.bus = []; life.setTour([]); } // rombongan yang muat di jalan Gedung 2 belum tentu muat di jalur samping
  life.setUni(options.uni); life.khusus.group.visible = phaseOn('U');
  const n = shownFloors(), open = state.dream && n < ALL; // di Impian, plafon lantai teratas dibuka
  const show = { site: true, roof: n === ALL };
  for (const i of [1, 2, 3, 4, 5]) { show['f' + i] = i <= n; show['c' + i] = i < n || (i === n && !open); }
  for (const l of LAYERS) for (const p of PHASES) groups[l + p].visible = show[l] && phaseOn(p);
  for (const p of PHASES) groups['roof' + p].position.y = up * RISE; // atap dan tandon ikut naik
  geserLapak(); showTwin();
  for (const [p, im] of grass) im.visible = phaseOn(p);
  for (const [mesh, now, dream] of swaps) mesh.material = state.dream ? dream : now;
  const uni = phaseOn('U'), wide = uni ? 104 : phaseOn('s') || phaseOn('1') ? 72 : 46, cam = sun.shadow.camera; // lahan STT lebih luas, jangkauan bayangan ikut melebar
  if (cam.right !== wide) { Object.assign(cam, { left: -wide, right: wide, top: wide, bottom: -wide, far: wide + 114 }); cam.updateProjectionMatrix(); }
  sun.target.position.x = uni ? -38 : 0; controls.maxDistance = uni ? 150 : 85; scene.fog.near = uni ? 120 : 70; scene.fog.far = uni ? 300 : 190; setSunSpot();
  setLights(); dirty = 2; panel(); simulate(); syncPentas(); syncOlahraga(); ui();
}
function setFloor(n) { state.floor = n; refresh(); }
/** Ganti Sekarang/Impian dengan transisi memudar singkat. */
function setDream(on, then) {
  const go = () => { state.dream = on; if (!on) state.room = null; refresh(); then?.(); };
  if (state.dream === on) return then?.();
  if (still.matches) return go();
  $('fade').classList.add('on'); setTimeout(() => { go(); requestAnimationFrame(() => $('fade').classList.remove('on')); }, 260);
}
const openFloor = n => setDream(true, () => { state.room = null; state.view = ''; setFloor(n); flyTo(...cutaway(n)); });

/* ---------- Panel informasi ---------- */
const inside = () => state.dream && state.floor < ALL && !walk.active;
function panel() {
  $('panel').hidden = !inside(); if (!inside()) return;
  const list = ROOMS.filter(r => r.floor === state.floor && phaseOn(r.phase)).sort((a, b) => (b.phase > '0') - (a.phase > '0')), cur = list.find(r => r.id === state.room);
  $('ptitle').textContent = (cur ? cur.name : FLOOR_TITLE[state.floor]) + (state.floor > state.aktif ? ' (belum dipakai di fase ini)' : '');
  $('pdesc').textContent = cur ? `${cur.desc} Luas ± ${Math.round(cur.luas ?? (cur.rect[1] - cur.rect[0]) * (cur.rect[3] - cur.rect[2]))} m².` : 'Klik ruangan di gambar atau pilih di sini.';
  $('rooms').replaceChildren(...list.map(r => { const b = document.createElement('button'); b.textContent = r.name; b.setAttribute('aria-pressed', r === cur); b.onclick = () => { state.room = r.id; panel(); }; return b; }));
  const folds = FOLDS.filter(f => f.floor === state.floor && (!cur || f.rooms.includes(cur.id))), nameOf = id => ROOMS.find(r => r.id === id).name;
  $('sekat').replaceChildren(...folds.map(f => { const b = document.createElement('button'); b.textContent = `${options.folds[f.id] ? 'Tutup' : 'Buka'} sekat ${nameOf(f.rooms[0])} dan ${nameOf(f.rooms[1]).split(' ').at(-1)}`; b.onclick = () => { options.folds[f.id] = !options.folds[f.id]; if (f.id !== 'lab') life.seal(f.floor, f.side < 0 ? 'a' : 'b', options.folds[f.id]); refresh(); }; return b; }));
  $('enter').textContent = cur?.twin ? 'Jalan ke Gedung 2' : cur ? 'Masuk ke ruang ini' : 'Jalan di lantai ini'; $('enter').onclick = () => startWalk(cur ?? null, state.floor);
}

/* ---------- Mode jalan ---------- */
const plan = pts => pts.map(p => W(...p));
const wingFloor = plan(wingOutline(-.1));
const indoor = (x, z) => (Math.abs(x) < 11.7 && z > -11.9 && z < 11.6) || (Math.abs(x) < 2.95 && z > 0 && z < 13.2) || (Math.abs(x) < 3.5 && z > 0 && z < 16) || inPoly(wingFloor, x, z);
const wingRim = plan(wingCurve(1.25)), wingEdge = z => (wingRim.find(p => p[1] >= z) ?? [2])[0]; // tepi lengkung lantai sayap pada z
const yards = new Map();
/** Daerah lantai dasar yang bisa dijalani untuk tahap yang sedang dipilih. */
const yardNow = () => { const k = `${options.park}${options.stt}${options.uni}`; if (!yards.has(k)) { const y = yardFor(YARD, options.park, options.stt, PLOT.back, options.uni ? UNI.x : null); yards.set(k, { rects: [], polys: [y], lines: y.map((p, i) => [p, y[(i + 1) % y.length]]) }); } return yards.get(k); };
const ROOF = { rects: [[9.9, 11.25, -14.4, -12.9], [9.3, 12.7, -13.1, -8.9]], polys: [] };
const FLOOR4 = { rects: [[9.9, 11.25, -14.4, -12.6], [WING4.x0, WING4.x1, WING4.z0, -11.9]], polys: [plan(mainOutline(.7).all)], lines: [RAIL4, RAIL4L, RAIL4R].flatMap(r => { const p = plan(r); return p.slice(1).map((q, i) => [p[i], q]); }) };
const FLOOR2 = { rects: [[9.9, 11.25, -14.4, -11.9]], polys: [plan(mainOutline(0).all), plan(wingOutline(-.2)), landing.poly], lines: landing.rails }, FLOOR2M = { ...FLOOR2, polys: [...FLOOR2.polys, MASJID.area], lines: [...landing.rails, ...MASJID_LINES.satu] }, FLOOR2N = { ...FLOOR2M, lines: [...landing.rails, ...MASJID_LINES.dua] };
const FLOOR3 = { rects: [[9.9, 11.25, -14.4, -12.6]], polys: [plan(mainOutline(.7).all), plan(wingOutline(.6))], lines: rails3(wingOutline).flatMap(r => { const p = plan(r); return p.slice(1).map((q, i) => [p[i], q]); }) }, FLOOR3M = { ...FLOOR3, polys: [...FLOOR3.polys, MASJID_ATAS.poly], lines: [...FLOOR3.lines, ...MASJID_ATAS.lines] };
const berbalkon = new Map(), denganBalkon = a => { if (!phaseOn('s')) return a; if (!berbalkon.has(a)) berbalkon.set(a, { ...a, rects: [...a.rects, ...BALKON_AREA] }); return berbalkon.get(a); };
/** Posisi di tangga masjid atau tangga balkon dome bagi orang yang sedang di lantai f. */
const diTangga = (x, z, f) => (phaseOn('s') ? balkonStep(x, z, f) : null) ?? (phaseOn('T') ? masjidStep(x, z, f, phaseOn('f')) : null);
const clearance = createOccluder(() => [...Object.values(groups).filter(g => g.visible && g.children.length).map(g => [g, 0]), ...(twin.visible ? Object.values(twins).filter(g => g.visible && g.children.length).map(g => [g, twin.position.x]) : [])]);
/** Jarak geser Gedung 2 untuk titik x di sekitarnya; 0 di tempat lain atau bila universitas belum dibangun. */
function geser(x) { return x < UNI.dx + 13.8 && phaseOn('U') ? UNI.dx : 0; }
/** Bagian denah Gedung 1 yang berlaku di Gedung 2: seluruh lantai atas, dan di lantai 1 hanya di dalam gedung. */
const diKembar = (f, x, z) => geser(x) !== 0 && (f > 1 || indoor(x - UNI.dx, z));
/** Nama tempat untuk mode jalan. */
function namaZona(r, f, stairs, x, z) {
  if (stairs === 'luar') return 'Tangga luar ke ruang kelas';
  if (stairs) return stairs === 'putar' ? 'Tangga putar' : 'Tangga';
  if (f === 4 + added()) return 'Atap: area tandon air';
  if (r?.id === 'kafe' && x > 7.9) return 'Belakang bar: dekati rak gelas di sebelah mesin kopi untuk masuk dapur';
  if (diTangga(x, z, f)?.lo === f) return diBalkon(x, z) ? 'Tangga balkon dome' : 'Tangga masjid'; if (r && 'Tcf'.includes(r.phase || '-')) return r.name; if (f === 2 && x < -18 && !r) return 'Serambi masjid';
  if (r?.floor === 2 && r.phase === 's') return r.name; if (r) return `Lantai ${f}: ${r.name}`;
  if (options.teras && f > 1 && Math.abs(x) < 6.4 && z > 12) return `Lantai ${f}: Teras ${f % 2 ? 'kafe' : 'belajar'}`;
  if (f > 1 || indoor(x, z)) return `Lantai ${f}: ${Math.abs(x) < 3.4 && z > -9.6 && z < 9.4 ? 'Koridor' : f > 1 ? 'Balkon' : z > 11 ? 'Teras' : 'Selasar'}`;
  if (options.uni && inUni(x, z)) return z < -33 ? 'Parkir belakang' : x > -45 ? (z < SELASAR.z1 ? 'Selasar tengah' : 'Parkir depan') : x > -51 ? 'Jalan Gedung 2' : z < -21.5 ? 'Taman tengah' : 'Halaman Gedung 2';
  if (inLot(x, z)) return `Parkir tahap ${inLot(x, z)}`;
  if (options.stt && z < -27.8 && x < 1.4) return 'Halaman dome';
  return z > 11.5 ? 'Taman depan' : z < -53.3 ? 'Taman belakang' : z < -45.6 ? 'Parkir motor' : z < -27.8 ? 'Parkir mobil' : x < -12 || z < -22.2 ? 'Jalur samping' : 'Plaza belakang';
}
const walk = createWalk({
  avatar: createAvatar(scene), clearance, onView: third => { $('pov').textContent = `Ganti ke orang ${third ? 'pertama' : 'ketiga'}`; },
  phaseOn, steps: diTangga,
  camera, canvas, stick: $('stick'), flight,
  geser, areas: (f, kembar) => f === 1 ? yardNow() : f === 2 ? kembar ? FLOOR2 : denganBalkon(phaseOn('f') ? FLOOR2N : phaseOn('T') ? FLOOR2M : FLOOR2) : f === 3 ? !kembar && phaseOn('f') ? FLOOR3M : FLOOR3 : f < 6 && phaseOn(f === 4 ? 'k' : 'l') ? FLOOR4 : ROOF, // masjid hanya menyambung ke Gedung 1
  roomAt: (f, x, z) => { const k = diKembar(f, x, z); return ROOMS.find(q => q.floor === f && phaseOn(q.phase) && !(k && 'UTcf'.includes(q.phase || '-')) && inRect(q.rect, k ? x - UNI.dx : x, z)); },
  rise: (f, x, z) => {
    const naik = f < 3 ? diTangga(x, z, f) : null; if (naik?.lo === f) return f === 1 ? -.45 + naik.s * (naik.tinggi ?? LEVEL[2].y) : naik.s * (LEVEL[3].y - LEVEL[2].y); if (f === 2 && diBalkon(x, z)) return LANTAI - LEVEL[2].y; x -= geser(x);
    if (f === 3) return x > -18 && z < -11.6 && x < wingEdge(z) ? .24 : 0;
    if (f !== 1 || indoor(x, z)) return 0;
    if (x > CAFE_STEP.x0 && x < CAFE_STEP.x1 && z > CAFE_STEP.z0 && z < CAFE_STEP.z2) return -.45 * Math.max(0, (z - CAFE_STEP.z1) / (CAFE_STEP.z2 - CAFE_STEP.z1)); // bordes & tangga kafe
    if (x >= RAMP.x0 && x < -2.9 && z > RAMP.z0 - .1 && z < (x < RAMP.edge ? RAMP.front : 13.2)) return 0; // bordes ramp depan
    if (x < RAMP.x0 && x > RAMP.x1 && z > RAMP.z0 && z < RAMP.z1) return -.45 * (x - RAMP.x0) / (RAMP.x1 - RAMP.x0);
    if (Math.abs(x) < 1.9 && z >= 16 && z < 17.05) return -.45 * (z - 16) / 1.05; // tangga teras
    return -.45;                                                                  // halaman
  },
  zoneName: (r, f, stairs, x, z) => (stairs ? geser(x) : diKembar(f, x, z)) ? `Gedung 2, ${namaZona(r, f, stairs, x - UNI.dx, z).replace(/^[LT]/, s => s.toLowerCase())}` : namaZona(r, f, stairs, x, z),
  onZone: name => { $('where').textContent = name; setLights(); ui(); },
  onExit: () => { controls.enabled = true; document.body.classList.remove('walking'); state.view = ''; if (state.floor < ALL) flyTo(...cutaway(state.floor), true); else goto('depan', true); refresh(); },
});
/** Zona simulasi untuk orang di titik tertentu: id ruang kelas/lab, atau kelompok fasilitas. */
function zoneOf({ x, y, z, gate }) {
  if (gate && !'dkluvUTcf'.includes(gate) && !FOLDS.some(f => f.shut === gate || f.open === gate)) return null; // penghuni dome dan petugas parkir punya jadwal sendiri
  const f = y < 4 ? 1 : y < 8.5 ? 2 : y < 12.8 ? 3 : y < 17.1 ? 4 : 5, id = ROOMS.find(r => r.floor === f && !(r.phase >= '0' && r.phase <= '9') && inRect(r.rect, x, z))?.id;
  if (!id) return f > 1 ? 'teras' : null;
  if (/^(kafe|court|food|outdoor)/.test(id)) return 'makan'; if (/^(pustaka|koleksi|fokus)/.test(id)) return 'pustaka'; if (/^dosen/.test(id)) return 'dosen'; if (/^masjid/.test(id)) return 'musala';
  return /^(kelas|lab)-|^(studio|organisasi|administrasi|lobi|aula|musala)$/.test(id) ? id : 'lain';
}
const inRect = ([a, b, c, d], x, z) => x > a && x < b && z > c && z < d;
const life = createLife({ zoneOf, scene, make: campus.make, seats: campus.seats, crowd: campus.crowd, slots: campus.freeSlots, ground: walk.ground, flight });
const twinPeople = life.twin(UNI.dx); scene.add(twinPeople);
life.root.visible = state.life;
function startWalk(room, floor = 1) {
  setDream(true, () => {
    fly = null; state.spin = false; controls.enabled = false;
    if (room) walk.enter(room.floor, room.spawn, room.look); else if (floor === 1 || floor === ALL) walk.enter(1, [0, 14.8], [0, 0]); else walk.enter(floor, [0, -4.3], [0, 6]);
    document.body.classList.add('walking'); refresh();
  });
}

/* ---------- Pentas seni di dome ---------- */
for (const l of campus.lights) if (l.userData.dome) l.userData.home = l.position.toArray();
const pentas = createPentas({ scene, lights: campus.lights.filter(l => l.userData.dome) });
let jamTadi = null; // pukul sebelum pentas dibuka, dikembalikan setelah ditutup
/** Kamera di dalam dome tidak ikut mundur di layar sempit supaya tidak menembus dinding. */
function kameraPentas(k) { const [, p, t] = KAMERA[k], n = k === 'atas' ? 1 : ALL; state.room = null; if (state.floor !== n) setFloor(n); state.view = ''; flyTo(p, t, false, k === 'atas' ? undefined : 1); }
const pentasPanel = createPentasPanel($('pentas'), {
  onAcara: i => { pentas.lompat(i); jamPentas(); }, onKamera: kameraPentas,
  onMain: () => { if (pentas.t >= pentas.total) pentas.lompat(0); pentas.main = !pentas.main; jamPentas(); },
  onJalan: () => startWalk(pentas.dekat ? ROOMS.find(r => r.id === 'belakang-panggung') : { floor: 1, spawn: [-7, -37], look: [-22, -56] }), // dari belakang panggung bila kameranya sedang di sana
});
function jamPentas() { const h = Math.floor(pentas.jam * 4 + .01) / 4; if (h !== state.hour) setSun(h); pentasPanel.show(pentas); }
/** Mulai atau hentikan pertunjukan saat isi dome berganti. */
function syncPentas() {
  const on = phaseOn('z'); if (on === pentas.root.visible) return; pentas.root.visible = on;
  if (on) { jamTadi = state.hour; pentas.lompat(0); pentas.main = !still.matches; jamPentas(); } else { pentas.main = false; if (jamTadi !== null) setSun(jamTadi); jamTadi = null; }
}
function runPentas(dt) { if (!pentas.root.visible) return; pentas.lihat(camera.position); if (!pentas.main) return; pentas.update(dt); jamPentas(); }

/* ---------- Simulasi olahraga di dome ---------- */
const olahraga = createOlahraga({ scene, blockers }), laga = { panel: false };
/** Kamera di dalam dome tidak mundur di layar sempit, sama seperti pentas. */
function kameraOlahraga(k) { const [, p, t] = KAMERA_OLAHRAGA[k], n = k === 'atas' ? 1 : ALL; state.room = null; if (state.floor !== n) setFloor(n); state.view = ''; flyTo(p, t, false, k === 'atas' ? undefined : 1); }
const olahragaPanel = createOlahragaPanel($('olahraga'), {
  onPilih: (bagian, k) => { options.sport = ubahBagian(options.sport, bagian, k); olahraga.main = true; refresh(); }, onKamera: kameraOlahraga, onTutup: () => bukaOlahraga(false),
  onMain: () => { olahraga.main = !olahraga.main; olahragaPanel.show(olahraga); }, onJalan: () => startWalk({ floor: 1, spawn: [-6.2, -35.6], look: [-16, -50] }),
});
function syncOlahraga() { olahraga.root.visible = olahragaOn() && state.life; olahraga.cat.visible = olahraga.gudang.visible = phaseOn('s'); for (const f in olahraga.simpan) olahraga.simpan[f].visible = phaseOn(`simpan-${f}`); olahraga.cat.position.y = phaseOn('r') ? -.004 : 0; /* di bawah papan arena robot */ if (olahraga.sport.join() !== options.sport.join()) olahraga.pilih(options.sport); olahraga.isiGudang(olahragaOn()); if (!olahragaOn()) laga.panel = false; olahragaPanel.show(olahraga); }
/** Buka panel olahraga dan masuk ke dome. */
function bukaOlahraga(on) {
  laga.panel = on; aturLayar.panel = false; if (!on) { ui(); if (state.view === '' && !walk.active) { if (state.floor !== ALL) setFloor(ALL); goto('dome'); } return; }
  if (sim.on) setSim(false); if (!state.life) state.life = life.root.visible = true; refresh(); kameraOlahraga('tribun');
}
function runOlahraga(dt) { if (!olahraga.root.visible) return; olahraga.update(dt); if (laga.panel) olahragaPanel.show(olahraga); }

/* ---------- Layar tetap di dinding belakang dome ---------- */
const layar = createLayar(scene), aturLayar = { isi: 'otomatis', ukuran: 'delapan', teks: 'Selamat datang di dome kampus', panel: false };
const layarPanel = createLayarPanel($('layar'), {
  onUbah: o => { Object.assign(aturLayar, o); layarPanel.show(aturLayar); runLayar(); }, onTutup: () => bukaLayar(false),
  onLihat: () => { state.room = null; if (options.dome === 'z') return kameraPentas('belakang'); if (state.floor !== ALL) setFloor(ALL); state.view = ''; flyTo([-22.2, 4.4, -48], [-22.2, 3.3, -66], false, 1); },
});
function bukaLayar(on) { aturLayar.panel = on; if (on && sim.on) setSim(false); layarPanel.show(aturLayar); ui(); }
/** Isi layar sekarang; 'otomatis' mengikuti acara yang sedang berlangsung di dome. */
function isiLayar() {
  const { isi, teks } = aturLayar, skor = options.dome === 'b' ? olahraga.skor() : [], hal = Math.ceil(skor.length / 8), ke = hal > 1 ? Math.floor(performance.now() / 6000) % hal : 0; // lebih dari 8 pertandingan: bergantian tiap 6 detik
  if (isi === 'teks') return { label: 'Pengumuman', judul: teks.trim() || ' ' };
  if (isi === 'jadwal' || (isi === 'otomatis' && ikut.panel)) return layarJadwal();
  if (isi === 'skor' || options.dome === 'b') return skor.length ? { label: hal > 1 ? `Skor pertandingan (${ke + 1} dari ${hal})` : 'Skor pertandingan', skor: skor.slice(ke * 8, ke * 8 + 8) } : isi !== 'skor' && options.sport.some(k => k === 'catur') ? { label: 'Catur', judul: 'Turnamen catur', sub: 'Harap tenang' } : isi === 'skor' ? { label: 'Skor pertandingan', judul: 'Tidak ada pertandingan' } : layarJadwal();
  if (options.dome === 'z') { const i = pentas.acara, n = RUNDOWN[i + 1]; return { label: 'Pentas seni: info penampil', judul: RUNDOWN[i].nama, sub: n ? `Berikutnya: ${n.nama}` : 'Terima kasih' }; } // di belakang panggung, dibaca penampil yang bersiap
  return options.dome === 'r' ? { label: 'Robotika', judul: 'Uji robot dan drone', sub: 'Tetap di luar jaring' } : { label: 'Acara kampus', judul: 'Selamat datang', sub: 'Acara segera dimulai' };
}
function runLayar() { if (!(layar.root.visible = phaseOn('s'))) return; layar.show({ ukuran: aturLayar.ukuran, jam: $('hr').textContent, ...isiLayar() }); }

/* ---------- Jadwal dome ---------- */
const jadwal = createJadwal(), ikut = { panel: false, hari: (new Date().getDay() + 6) % 7, main: false, kunci: '', tadi: null }; // ikut = dome di model mengikuti jadwal selama panelnya terbuka
const jadwalPanel = createJadwalPanel($('jadwal'), jadwal, {
  onWaktu: (hari, jam) => { ikut.hari = hari; ikut.main = false; setSun(jam); runJadwal(0); }, onKamera: kameraOlahraga, onTutup: () => bukaJadwal(false),
  onPutar: () => { ikut.main = !ikut.main; if (ikut.main && (state.hour >= 20 || state.hour < 7)) setSun(7); ikut.lama = 0; runJadwal(0); }, onJalan: () => startWalk({ floor: 1, spawn: [-6.2, -35.6], look: [-16, -50] }),
});
/** Buka jadwal dan ikuti isinya; saat ditutup, isi dome dan jam kembali seperti sebelumnya. */
function bukaJadwal(on) {
  if (on === ikut.panel) return; ikut.panel = on; ikut.main = false; ikut.kunci = '';
  if (on) { if (sim.on) setSim(false); laga.panel = aturLayar.panel = false; if (!state.life) state.life = life.root.visible = true; ikut.tadi = { dome: options.dome, sport: options.sport, hour: state.hour }; if (options.dome === 'z') { options.dome = 'b'; refresh(); ikut.tadi.hour = state.hour; } olahraga.main = true; runJadwal(0); ui(); return kameraOlahraga('atas'); }
  const { dome, sport, hour } = ikut.tadi; Object.assign(options, { dome, sport }); olahraga.batasi(null); if (!sim.on) setSun(hour); refresh(); if (phaseOn('s') && !phaseOn('z') && state.view === '' && !walk.active) { if (state.floor !== ALL) setFloor(ALL); goto('dome'); }
}
function runJadwal(dt) {
  if (!ikut.panel) return; if (!phaseOn('s') || sim.on) return bukaJadwal(false);
  if (ikut.main && (ikut.lama += dt) > 2.5) { ikut.lama = 0; if (state.hour >= 20) ikut.main = false; else setSun(Math.floor(state.hour) + 1); } // satu jam tiap 2,5 detik
  const jam = Math.floor(state.hour), kunci = [ikut.hari, jam, jadwal.versi].join();
  if (kunci !== ikut.kunci) { ikut.kunci = kunci; const k = jadwal.saat(ikut.hari, jam), dome = k.acara ? 'e' : 'b', sport = k.sport ?? options.sport; olahraga.batasi(Object.fromEntries(k.daftar.map(d => [d.jenis, d.pakai]))); if (dome !== options.dome || sport.join() !== options.sport.join()) { Object.assign(options, { dome, sport }); refresh(); } }
  jadwalPanel.show({ hari: ikut.hari, jam, main: ikut.main });
}
function layarJadwal() {
  const jam = Math.floor(state.hour), k = jadwal.saat(ikut.hari, jam), hari = HARI[ikut.hari];
  if (!k.buka) return { label: 'Jadwal dome', judul: 'Dome tutup', sub: 'Buka 07.00 sampai 21.00' }; if (k.acara) { const [, a, b] = SESI[sesiDari(jam)]; return { label: `${hari}: acara`, judul: k.acara, sub: `Pukul ${a}.00 sampai ${b}.00` }; }
  return { label: `${hari}: tempat kosong`, jadwal: k.daftar.map(d => [d.jenis[0].toUpperCase() + d.jenis.slice(1), d.ukm ? 'UKM' : d.kosong ? `${d.kosong} kosong` : 'Penuh']) };
}

/* ---------- Simulasi keramaian ---------- */
const sim = { on: false, fase: 0, tahun: 1, prodi: 2, play: false, clock: 0, day: null, now: null, key: '' };
const simPanel = createSimPanel($('sim'), {
  onFase: n => setPhase(n, 1), onTour: setTour, onGates: setGates,
  onStep: d => { if (sim.fase) return setPhase(sim.fase, sim.tahun + d); sim.prodi = Math.max(1, Math.min(6, sim.prodi + d)); simulate(); }, onHour: t => { sim.play = false; setSun(t); }, onClose: () => setSim(false),
  onPlay: () => { sim.play = !sim.play; if (sim.play) { sim.clock = state.hour >= 21 ? 7 : state.hour; setSun(sim.clock); } simulate(); },
});
const sameAs = a => a.park === options.park && a.up === options.up && a.stt === options.stt && !!a.uni === options.uni;
/** Terapkan satu fase: gedung, parkir, prodi, dan lantai yang dipakai pada tahun ke-n fase itu. */
function setPhase(n, tahun, move = true) {
  const ganti = n !== sim.fase, lama = sim.tahun; sim.fase = n; if (ganti) options.masjid = n > 4; /* setelah itu bebas dinyalakan atau dimatikan */ sim.tahun = Math.max(1, Math.min(FASE[n - 1].tahun, tahun)); const { park, up, stt, uni = false, masjid2 = false } = FASE[n - 1].atur(sim.tahun); if (ganti || lama !== sim.tahun) options.masjid2 = masjid2;
  Object.assign(options, { park, up, stt, uni }); state.aktif = FASE[n - 1].atur(sim.tahun).lantai; dropRoom(); life.setStage(park); refresh();
  if (ganti && move && !walk.active) { state.room = null; if (state.floor !== ALL) setFloor(ALL); n > 4 ? goto('kembar') : goto(n > 3 ? 'atas' : 'depan'); }
}
/** Hitung ulang bila fase, tahap, teras, atau jumlah prodi berubah, lalu tampilkan jam sekarang. */
function simulate() {
  if (!sim.on || !state.dream) return;
  if (sim.fase && !sameAs(FASE[sim.fase - 1].atur(sim.tahun))) sim.fase = 0; // tahap diubah sendiri lewat tombol atas
  state.aktif = sim.fase ? FASE[sim.fase - 1].atur(sim.tahun).lantai : 9;
  const key = [sim.fase, sim.tahun, sim.prodi, options.park, options.up, options.stt, options.uni, options.masjid, options.masjid2, options.teras, JSON.stringify(options.folds)].join();
  if (key !== sim.key) {
    sim.key = key; const cap = sim.seats = life.seating(phaseOn, options.teras, state.aktif), ids = ROOMS.filter(r => r.floor > 1 && r.floor <= state.aktif && phaseOn(r.phase)).map(r => r.id);
    const gedung = options.uni ? 2 : 1, both = l => gedung > 1 ? l.flatMap(i => [i, `${i}-2`]) : l; // Gedung 2 punya ruang yang sama, kafe, dan food court; COURT_SEATS sudah terhitung di cap.makan
    const jemaah = !options.masjid ? 0 : options.masjid2 ? MASJID.kapasitas2 : MASJID.kapasitas; // masjidnya satu, musalanya ada di tiap gedung
    sim.programs = sim.fase ? programsAt(sim.fase, sim.tahun) : PRODI.slice(0, sim.prodi).map(p => ({ ...p, angkatan: p.tahun }));
    sim.day = createDay({ programs: sim.programs, env: { classes: both(ids.filter(i => i.startsWith('kelas-'))), labs: both(ids.filter(i => i.startsWith('lab-'))), up: added(), gedung, masjid: options.masjid, toilet: (options.masjid ? MASJID.toilet : 0) + (options.uni ? BILIK_UMUM : 0), cap: { makan: cap.makan * gedung - (gedung - 1) * COURT_SEATS, pustaka: cap.pustaka * gedung, teras: options.teras ? (cap.teras ?? 0) * gedung : 0, musala: (cap.musala - jemaah) * gedung + jemaah, dosen: cap.dosen * gedung }, motor: LOTS[options.park].motor + (gedung - 1) * UNI_LOTS.motor - (options.masjid ? MASJID.motor : 0), mobil: LOTS[options.park].mobil + (gedung - 1) * UNI_LOTS.mobil - (options.masjid ? MASJID.mobil : 0) } });
  }
  sim.now = sim.day.at(state.hour); simPanel.show(sim.day, state.hour, sim.play, { fase: sim.fase, tahun: sim.tahun, info: FASE[sim.fase - 1], gedung: sim.fase ? buildings(sim.fase, sim.tahun) : [], programs: sim.programs, tour: options.bus, shut: options.shut, uni: options.uni });
}
function setSim(on) { sim.on = on; sim.play = false; sim.key = ''; if (on && !state.life) { state.life = life.root.visible = true; } state.aktif = 9; if (on) setSun(12); if (on && !sim.fase && sameAs(FASE[0].atur(1))) setPhase(1, 1, false); document.body.classList.toggle('simulating', on); refresh(); }
const fill = zone => sim.seats[zone] === 0 ? 0 : (sim.now.isi[zone] ?? sim.now.isi.lain) * (zone.startsWith('kelas-') ? Math.min(1, 25 / sim.seats[zone]) : 1); // sekat terbuka: satu rombel tidak memenuhi kelas besar

function ui() {
  document.querySelectorAll('#views button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === state.view));
  document.querySelectorAll('#floors button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.k === (walk.active ? walk.floor : state.floor)));
  document.querySelectorAll('#mode button[data-k]').forEach(b => b.setAttribute('aria-pressed', (b.dataset.k === 'd') === state.dream));
  $('spin').setAttribute('aria-pressed', state.spin); $('life').setAttribute('aria-pressed', state.life); $('teras').setAttribute('aria-pressed', options.teras); $('teras').hidden = $('stt').hidden = !state.dream; $('stt').setAttribute('aria-pressed', options.stt); $('uni').hidden = !state.dream; $('uni').setAttribute('aria-pressed', options.uni); document.querySelector('#views [data-k=kembar]').hidden = !phaseOn('U'); document.querySelector('#views [data-k=masjid]').hidden = !phaseOn('T'); $('masjid').hidden = !state.dream; $('masjid').setAttribute('aria-pressed', options.masjid); $('masjid2').hidden = !phaseOn('T'); $('masjid2').setAttribute('aria-pressed', options.masjid2); $('simulasi').hidden = !state.dream; $('simulasi').setAttribute('aria-pressed', sim.on); $('sim').hidden = !sim.on || !state.dream || walk.active; $('olga').hidden = !olahragaOn(); $('olga').setAttribute('aria-pressed', laga.panel); $('olga').textContent = 'Main olahraga'; $('aturlayar').hidden = !phaseOn('s'); if (!phaseOn('s')) aturLayar.panel = false; $('aturlayar').setAttribute('aria-pressed', aturLayar.panel); $('layar').hidden = !aturLayar.panel || sim.on || walk.active; $('jadwaldome').hidden = !phaseOn('s'); $('jadwaldome').setAttribute('aria-pressed', ikut.panel); $('jadwal').hidden = !ikut.panel || aturLayar.panel || !phaseOn('s') || sim.on || walk.active; $('olahraga').hidden = ikut.panel || aturLayar.panel || !laga.panel || !olahragaOn() || sim.on || walk.active; $('pentas').hidden = aturLayar.panel || !phaseOn('z') || sim.on || walk.active; $('buskampus').hidden = !phaseOn('U'); $('buskampus').setAttribute('aria-pressed', life.kampus.jalan); $('bus').hidden = !state.dream; $('bus').setAttribute('aria-pressed', !!options.bus.length); $('gates').hidden = !state.dream; $('gates').setAttribute('aria-pressed', !!options.shut); $('gates').textContent = options.shut ? 'Buka gerbang' : 'Tutup gerbang'; $('bus').textContent = options.bus.length ? sebut(options.bus) : 'Tour'; $('park').hidden = $('up').hidden = $('up5').hidden = !state.dream; $('up').setAttribute('aria-pressed', options.up > 0); $('up5').setAttribute('aria-pressed', options.up > 1); for (const n of [4, 5]) document.querySelector(`#floors [data-k="${n}"]`).hidden = n > 3 + added(); $('park').setAttribute('aria-pressed', options.park > 0); $('park').innerHTML = options.park ? `Parkir <span>tahap </span>${options.park}` : '<span>Perluasan </span>Parkir'; $('isi').hidden = !phaseOn('s'); $('isi').innerHTML = `<span>Dome: </span>${DOME_USE[options.dome]}`; document.querySelector('#views [data-k=dome]').hidden = !phaseOn('s'); controls.autoRotate = state.spin;
}
const btn = (box, k, label, fn) => { const b = document.createElement('button'); b.textContent = label; b.dataset.k = k; b.onclick = fn; $(box).append(b); };
for (const k in VIEWS) btn('views', k, VIEWS[k][0], () => goto(k));
for (const [l, n] of FLOORS) btn('floors', n, l, () => {
  state.room = null; setFloor(n); if (state.dream && n < ALL) { state.view = ''; flyTo(...cutaway(n)); }
});
btn('mode', 'n', 'Sekarang', () => setDream(false)); btn('mode', 'd', 'Impian', () => state.floor < ALL ? openFloor(state.floor) : setDream(true));
$('life').onclick = () => { state.life = !state.life; if (!state.life) { life.khusus.shutNow(); life.kampus.simpan(); } life.root.visible = state.life; syncOlahraga(); ui(); };
$('teras').onclick = () => { options.teras = !options.teras; refresh(); };
/** Ruang yang sedang dibuka bisa hilang saat tahap diganti. */
const dropRoom = () => { if (!phaseOn(ROOMS.find(r => r.id === state.room)?.phase)) state.room = null; };
$('park').onclick = () => {
  options.park = (options.park + 1) % 3; dropRoom(); life.setStage(options.park); refresh();
  if (options.park && state.floor === ALL) { state.view = ''; flyTo([-54, 40, 34], [-22, 0, -8]); }
};
/** Buka atau tutup semua gerbang dan pintu pejalan kaki; saat tutup tidak ada yang keluar masuk. */
function setGates(open) {
  options.shut = !open; options.bus = []; if (!state.life) state.life = life.root.visible = true; dropRoom(); life.setShut(!open); refresh();
  if (!walk.active) { state.room = null; if (state.floor !== ALL) setFloor(ALL); state.view = ''; flyTo([-4, 19, 58], [-3, 0, 22]); ui(); }
}
$('gates').onclick = () => setGates(!!options.shut);
/** Hari tour: list = kunci TOUR tiap kendaraan yang datang; kosong = hari biasa. Rombongan yang tidak muat diabaikan. */
function setTour(list) {
  const ada = list.length > 0, plan = ada && susun(list, options.uni); if (ada && !plan) return;
  if (ada && options.shut) setGates(true); options.bus = list; if (ada && !state.life) state.life = life.root.visible = true; dropRoom(); life.setTour(list); refresh();
  if (ada && !walk.active) { state.room = null; if (state.floor !== ALL) setFloor(ALL); state.view = ''; const g = options.uni ? TOUR_UNI : 0; list.length > 1 ? flyTo([-62 + g, 46, 72], [-22 + g, 0, 14]) : flyTo([-36 + g, 17, 50], [-10 + g, 0, 23]); ui(); }
}
$('bus').onclick = () => { const k = [[], ...Object.values(ROMBONGAN)]; setTour(k[(k.findIndex(l => l.join() === options.bus.join()) + 1) % k.length]); };
/** Dua bus milik universitas datang dari jalan raya lalu parkir di tempat simpannya. Ditekan lagi selagi jalan: langsung parkir. */
let ikutBus = 0; // 1 = menonton di gerbang, pindah ke parkir belakang saat busnya sampai sana
$('buskampus').onclick = () => {
  if (life.kampus.jalan) { life.kampus.simpan(); ikutBus = 0; dirty = 2; return ui(); }
  if (options.shut) setGates(true); if (!state.life) state.life = life.root.visible = true; life.kampus.datang(); refresh(); ikutBus = 0;
  if (!walk.active) { state.room = null; if (state.floor !== ALL) setFloor(ALL); state.view = ''; flyTo([-84, 30, 72], [-56, 0, 18]); ikutBus = 1; } ui();
};
let jalanTadi = false;
function tontonBus() {
  if (jalanTadi !== life.kampus.jalan) { jalanTadi = life.kampus.jalan; ui(); } const [b] = life.kampus.bus;
  if (ikutBus && !walk.active && b.state === 'back' && b.z < 4) { ikutBus = 0; state.view = ''; flyTo([-28, 30, -24], [-52, 0, -52]); }
}
/** Lantai 5 berdiri di atas lantai 4: menyalakannya ikut membangun lantai 4, melepas lantai 4 ikut melepas lantai 5. */
const setUp = n => { options.up = n; dropRoom(); refresh(); if (state.view) goto(state.view); };
$('up').onclick = () => setUp(options.up ? 0 : 1); $('up5').onclick = () => setUp(options.up > 1 ? 1 : 2);
$('stt').onclick = () => {
  options.stt = !options.stt; dropRoom(); refresh();
  if (options.stt && state.floor === ALL) goto('dome'); else if (!options.stt && state.view === 'dome') goto('atas');
};
/** Universitas menyambung ke semua perluasan sebelumnya, jadi menyalakannya ikut membangun semuanya. */
$('uni').onclick = () => {
  const on = !options.uni; Object.assign(options, on ? { uni: true, stt: true, park: 2, up: 2 } : { uni: false }); dropRoom(); life.setStage(options.park); refresh();
  if (on && state.floor === ALL) goto('kembar'); else if (!on && state.view === 'kembar') goto('atas');
};
/** Masjid berdiri di atas kedua tahap parkir, jadi menyalakannya ikut membuka parkir tahap 2. */
$('masjid').onclick = () => {
  options.masjid = !options.masjid; if (options.masjid) { options.stt = true; if (options.park < 2) { options.park = 2; life.setStage(2); } } dropRoom(); refresh();
  if (options.masjid && state.floor === ALL) goto('masjid'); else if (!options.masjid && state.view === 'masjid') goto('atas');
};
/** Tahap 2: lantai atas masjid. */
$('masjid2').onclick = () => { options.masjid2 = !options.masjid2; dropRoom(); refresh(); if (state.floor === ALL && !walk.active) goto('masjid'); };
$('simulasi').onclick = () => setSim(!sim.on);
$('aturlayar').onclick = () => bukaLayar(!aturLayar.panel);
$('olga').onclick = () => { const buka = !laga.panel; bukaJadwal(false); bukaOlahraga(buka); };
$('jadwaldome').onclick = () => bukaJadwal(!ikut.panel);
$('isi').onclick = () => { bukaJadwal(false); const k = Object.keys(DOME_USE); const tadi = options.dome; options.dome = k[(k.indexOf(tadi) + 1) % k.length]; if (options.dome === 'z' && sim.on) setSim(false); refresh(); if (walk.active) return; if (options.dome === 'z') kameraPentas('penonton'); else if (tadi === 'z' && state.floor === ALL) goto('dome'); };
$('walk').onclick = () => inside() && state.floor > 1 ? startWalk(null, state.floor) : startWalk(state.view === 'masjid' && phaseOn('T') ? { floor: 1, spawn: [-43.4, 4], look: [-43.4, 0] } : state.view === 'dome' && phaseOn('s') ? { floor: 1, spawn: [-6.2, -28.9], look: [-6.2, -40] } : state.view === 'parkir' ? { floor: 1, spawn: [10.6, -28.6], look: [10.6, -45] } : { floor: 1, spawn: [0, 25.6], look: [0, 0] }); $('exit').onclick = () => walk.exit(); $('pov').onclick = () => { walk.setThird(!walk.third); canvas.focus({ preventScroll: true }); }; $('close').onclick = () => { state.room = null; setFloor(ALL); goto('depan'); };
// Klik (bukan seret) pada bangunan membuka isi lantai tersebut
const ray = new THREE.Raycaster(), hitBox = new THREE.Box3(), hitAt = V3(0, 0, 0); let press = null;
canvas.addEventListener('pointerdown', e => { press = e.isPrimary ? [e.clientX, e.clientY] : null; });
canvas.addEventListener('pointerup', e => {
  if (!press || walk.active || Math.hypot(e.clientX - press[0], e.clientY - press[1]) > 6) return;
  ray.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), camera);
  if ((phaseOn('z') || laga.panel || aturLayar.panel || ikut.panel) && state.floor === ALL && inRect([-43.2, -1.2, -66.4, -34], camera.position.x, camera.position.z)) return; // sedang menonton di dalam dome
  if (inside()) { // klik di dalam denah memilih ruangan
    const p = ray.ray.intersectPlane(new THREE.Plane(V3(0, 1, 0), -LEVEL[state.floor].y - .7), hitAt);
    const r = p && ROOMS.find(q => q.floor === state.floor && phaseOn(q.phase) && p.x > q.rect[0] && p.x < q.rect[1] && p.z > q.rect[2] && p.z < q.rect[3]);
    if (r) { state.room = r.id; panel(); }
    return;
  }
  if (phaseOn('T')) { hitBox.min.set(-44, 4.3, -27); hitBox.max.set(-19, phaseOn('f') ? 16 : 12, 7); const m = ray.ray.intersectBox(hitBox, V3(0, 0, 0)); hitBox.min.set(-13, 0, -21); hitBox.max.set(13, 20, 15.5); const g = ray.ray.intersectBox(hitBox, V3(0, 0, 0)), o = ray.ray.origin; if (m && (!g || m.distanceTo(o) < g.distanceTo(o))) { state.view = ''; state.room = 'masjid'; setFloor(2); flyTo([-33, 36, 15], [-32, 4, -10]); return; } }
  hitBox.min.set(-13, 0, -21); hitBox.max.set(13, state.floor < ALL ? state.floor * RISE : 16.5 + added() * RISE, 15.5);
  if (!ray.ray.intersectBox(hitBox, hitAt) && phaseOn('U')) { hitBox.min.x += UNI.dx; hitBox.max.x += UNI.dx; if (!ray.ray.intersectBox(hitBox, hitAt)) return; }
  if (ray.ray.intersectBox(hitBox, hitAt)) openFloor(hitAt.y < Y.deck2 ? 1 : hitAt.y < Y.deck3 ? 2 : Math.min(3 + added(), 3 + Math.max(0, Math.floor((hitAt.y - Y.top) / RISE) + 1)));
});
$('sun').oninput = e => setSun(+e.target.value);
$('spin').onclick = () => { state.spin = !state.spin; ui(); };
controls.addEventListener('start', () => { ikutBus = 0; fly = null; state.view = ''; ui(); });

// Tinggi bar bawah berubah saat tombolnya turun baris; panel ruangan menyesuaikan supaya tombolnya tidak tertutup
new ResizeObserver(() => document.body.style.setProperty('--ui', `${$('ui').offsetHeight}px`)).observe($('ui'));
// Batas bawah baris tombol atas, supaya panel di layar kecil selalu mulai di bawahnya
new ResizeObserver(() => document.documentElement.style.setProperty('--bar', `${$('mode').getBoundingClientRect().bottom}px`)).observe($('mode'));
/** Kompas: jarum menunjuk utara mengikuti arah kamera. */
const needle = $('jarum'), aim = V3(0, 0, 0); let turned = null;
function turnNeedle() { camera.getWorldDirection(aim); const a = Math.round(-azimuth(aim.x, aim.z)); if (a !== turned) { turned = a; needle.setAttribute('transform', `rotate(${a})`); $('utara').setAttribute('transform', `rotate(${-a})`); } // hurufnya tetap tegak
 }
// Alamat hanya ada di komputer pemilik (lokasi.local.json, tidak ikut ke repo); tanpa berkas itu tautannya tidak muncul
fetch('./lokasi.local.json').then(r => r.ok ? r.json() : null).then(q => { if (!q) return; const a = $('lokasi'); a.href = `https://www.google.com/maps?q=${q.lat},${q.lng}`; a.title = q.alamat; a.hidden = false; }).catch(() => {});
function resize() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(w, h, false); camera.aspect = w / h; camera.setViewOffset(w, h, 0, Math.min(50, h * .05), w, h); camera.updateProjectionMatrix(); }
addEventListener('resize', () => { resize(); if (state.view && !walk.active) goto(state.view, true); });
const clock = new THREE.Clock();
function frame() {
  const dt = Math.min(clock.getDelta(), .05);
  if (fly) { fly.t = Math.min(1, fly.t + dt / 1.4); const k = fly.t * fly.t * (3 - 2 * fly.t);
    // interpolasi melingkar supaya kamera tidak menembus bangunan
    const a = new THREE.Spherical().setFromVector3(fly.p0.clone().sub(fly.t0)), b = new THREE.Spherical().setFromVector3(fly.p1.clone().sub(fly.t1));
    let d = b.theta - a.theta; d = ((d + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
    controls.target.lerpVectors(fly.t0, fly.t1, k);
    camera.position.setFromSphericalCoords(a.radius + (b.radius - a.radius) * k, a.phi + (b.phi - a.phi) * k, a.theta + d * k).add(controls.target);
    if (fly.t === 1) fly = null; }
  if (sim.play && state.dream) { sim.clock += dt * .5; if (sim.clock >= 21) { sim.play = false; setSun(21); } else if (sim.clock - state.hour >= .25) setSun(Math.floor(sim.clock * 4) / 4); }
  if (walk.active) walk.update(dt); else { controls.update(); camera.position.y = Math.max(camera.position.y, .8); }
 
  if (state.life) life.update(dt, { dream: state.dream, on: p => phaseOn(p) && (p !== 'k' || shownFloors() > 3) && (p !== 'l' || shownFloors() > 4), teras: options.teras, floors: Math.min(5, shownFloors(), state.aktif), night: state.night, open: state.open, fill: sim.on && sim.now ? fill : null, player: walk.active && walk.floor === 1 && !walk.onFlight ? walk.pos : null });
  runPentas(dt); runJadwal(dt); runOlahraga(dt); runLayar(); tontonBus(); twinPeople.visible = phaseOn('U') && state.life; moveSecret(dt); turnNeedle();
  if (dirty) { renderer.shadowMap.needsUpdate = true; dirty--; }
  renderer.render(scene, camera);
}
function start(d) {
  resize(); Object.assign(state, d?.s); goto(state.view || 'tangga', true);
  if (d?.cam) { camera.position.fromArray(d.cam); controls.target.fromArray(d.tgt); }
  setSun(state.hour); setFloor(state.floor); $('msg').remove(); renderer.setAnimationLoop(frame);
}
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ s: state, cam: camera.position.toArray(), tgt: controls.target.toArray() }));
hot?.ready ? hot.ready(start) : start(hot?.data);
