// Aktivitas kampus: lalu lintas, kendaraan keluar-masuk parkiran, dan mahasiswa.
// Benda bergerak memakai bayangan bulat sederhana; peta bayangan utama tetap statis supaya ringan.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { blockers } from './campus.js';
import { BUS_KAMPUS, BAY_BUS, GATES, GATE_Z, MAKS, ROMBONGAN, TOUR, TOUR_UNI, susun, tourParts, tourPath } from './bus.js';
import { track, flightPath } from './expansion.js';
import { GATE, MOVING } from './parking.js';
import { JALAN_KAKI, PORTAL, UNI, UNI_BAYS } from './university.js';

let seed = 20261;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const pick = a => a[Math.floor(rnd() * a.length)];

/* ---------- Jalur pejalan kaki: titik [x, z] dan sambungannya ---------- */
const GROUND = {
  pts: {
    rL: [-60, 28.66], g0: [0, 28.66], rR: [60, 28.66], g1: [0, 25.5], gs: [0, 23.4], s1: [-4, 23.4], s2: [-8.8, 23.4], foot: [-9.93, 21.85], gm: [0, 22.95], g2: [0, 21.4], z: [0, 17.4], t: [0, 14.8], d: [0, 12.4], q2: [0, 8.95], q1: [0, 8.3], sv2: [-1.2, 8.95], sv1: [-1.2, 8.3], l1: [0, 7], c1: [0, 1], c2: [0, -5], ar: [0, -10.6],
    lib: [-4.7, 7], caf: [4.4, 7], lq: [-4.7, 4.6], lr: [-3.3, 2.5], lay: [-3.3, 1], fz: [-3.3, -1.75], fa: [-3.4, -4.2], fb: [-2.5, -6.6], fo: [-7, -1.72], aul: [2.4, 1], a1: [3.4, 22.95], a2: [7.2, 23.2], a3: [7, 26.1],
    gR: [2.4, -10.7], p0: [2.4, -13.6], pA: [5.6, -13.6], pB: [5.6, -16.6], pE: [5.6, -19.12], fA: [3.4, -19.12], fB: [1.7, -19.12], fF: [-.7, -19.12], fI: [-3.3, -19.12], fC: [7.3, -19.12], fD: [9.3, -19.12], fE: [11.2, -19.12],
    pW: [5.6, -20.5], pX: [5.6, -22.1], pD: [5.6, -28.1], pY: [8.2, -28.3], k0: [8.5, -29.6], k1: [8.65, -37], k2: [8.6, -40], gL: [-5, -10.6], w1: [-6, -13.2], w2: [-6.2, -14.5], mus: [-8, -14.5],
  },
  chains: ['rL g0 rR', 'gs s1 s2 foot', 'g0 g1 gs gm g2 z t d q2 q1 l1 c1 c2 ar', 'l1 lib lq lr lay fz fa fb', 'fz fo', 'l1 caf', 'q1 sv1', 'q2 sv2', 'c1 aul', 'gm a1 a2 a3', 'ar gR p0 pA pB pE pW pX pD pY k0 k1 k2', 'pE fA fB fF fI', 'pE fC fD fE', 'ar gL w1 w2 mus'],
  rest: ['sv1', 'sv2', 'a1', 'a2', 'a3', 'fA', 'fB', 'fF', 'fI', 'fC', 'fD', 'fE', 'lib', 'caf', 'lay', 'fo', 'aul', 'mus', 'k2', 'rL', 'rR', 'gL'],
};
const UPPER = {
  pts: { f: [0, 10.9], fl: [-5.5, 10.8], fr: [5.5, 10.8], c0: [0, 6.2], c1: [0, 1], c2: [0, -2.4], c3: [0, -8.2], r: [0, -10.7], rl: [-5, -10.7], rr: [6, -10.7], a: [-2.4, 6.2], b: [2.4, 6.2], c: [-2.4, .15], k1: [0, .15], k2: [0, -1.35], d: [2.4, .15], e: [-2.4, -1.35], g: [-2.4, -8.2], h: [2.4, -8.2] },
  chains: ['f c0 c1 k1 k2 c2 c3 r', 'fl f fr', 'rl r rr', 'a c0 b', 'c k1 d', 'e k2', 'g c3 h'],
  rest: ['fl', 'fr', 'rl', 'rr', 'a', 'b', 'c', 'd', 'e', 'g', 'h'],
};
// Lantai 2 tersambung ke halaman lewat tangga luar: foot <-> top
const SECOND = { pts: { ...UPPER.pts, bl: [-10.8, 10.3], bk: [-10.8, -10.6], rl: [-5, -11.25], br: [10.8, 10.3], bq: [10.8, -10.6], top: [-10.4, 12.4], t1: [-9.6, 10.95] }, chains: [...UPPER.chains, 't1 bl bk rl', 'fr br bq rr', 'top t1 fl'], rest: UPPER.rest, portal: 'top' };
const FOURTH = { pts: { ...UPPER.pts }, chains: UPPER.chains.filter(c => c !== 'e k2'), rest: UPPER.rest.filter(k => k !== 'e') }; // lab terpadu: pintunya hanya di depan dan belakang
GROUND.portal = 'foot';
export const GRAPHS = { 1: GROUND, 2: SECOND, 3: UPPER, 4: FOURTH, 5: FOURTH };
for (const g of [GROUND, UPPER, SECOND, FOURTH, JALAN_KAKI]) {
  g.links = Object.fromEntries(Object.keys(g.pts).map(k => [k, []]));
  for (const c of g.chains) c.split(' ').forEach((k, i, a) => { if (i) { g.links[k].push(a[i - 1]); g.links[a[i - 1]].push(k); } });
  for (const k of Object.keys(g.pts)) if (!g.links[k].length) { delete g.pts[k]; delete g.links[k]; } // titik tanpa sambungan tidak boleh jadi tempat muncul orang
}
function route(g, from, to) {
  const prev = { [from]: null }, q = [from], cut = g === GROUND && g.shut; // pintu pejalan kaki tertutup: g0 dan g1 terputus
  while (q.length && !(to in prev)) { const k = q.shift(); for (const n of g.links[k]) if (!(n in prev) && !(cut && (k === 'g0' ? n === 'g1' : k === 'g1' && n === 'g0'))) { prev[n] = k; q.push(n); } }
  if (!(to in prev)) return []; // tidak tersambung: jangan berputar tanpa henti
  const out = []; for (let k = to; k !== from; k = prev[k]) out.unshift(k); return out;
}

/* ---------- Jalur kendaraan (lajur kiri, seperti di Indonesia) ---------- */
const SIDE = [[-16.65, 3], [-16.6, -4], [-16.6, -18], [-15.4, -24], [-10.6, -26.3], [-9, -26.35], [-4.5, -26.35], [0, -26.2], [7, -26.4], [10.8, -29.6]];
/** Dari jalan raya sampai jalur samping: lewat gerbang kiri (sehari-hari), atau gerbang tengah dan kolong tangga (acara, saat jalur kiri dipakai bus ketiga). */
const LEFT = [[-95, 30.2], [-40, 30.2], [-22, 30.2], [-17.9, 29.75], [-15.3, 27.4], [-14.95, 24.6], [-15.5, 21.6], [-15.62, 18.5], [-15.8, 14.5], [-16.1, 10.8], [-16.6, 7.8]];
const MIDDLE = [[-95, 30.2], [-40, 30.2], [-14, 30.2], [-8.6, 29.4], [-6.6, 26.6], [-6.4, 23.5], [-6.7, 19.6], [-9.3, 15.5], [-12.5, 13.6], [-14.8, 11.4], [-15.9, 9.4], [-16.45, 7.2]];
const ROAD_OUT = [[11.4, -29.8], [10.6, -25], [5, -23.7], [-3, -23.52], [-9, -23.5], [-12.7, -22.4], [-14, -17], [-14, -4], [-14.1, 3], [-14, 6], [-13.97, 9.4], [-13.6, 11.75], [-12.05, 13.95], [-10.2, 15.85], [-8.2, 17.35], [-5.8, 18.75], [-2, 19.3], [5.5, 19.4], [8.9, 20.9], [9.75, 23.6], [10.2, 26.6], [12.4, 29.6], [17, 30.2], [50, 30.2], [95, 30.2]];
/** Ada bus di jalur samping: semua kendaraan lewat di sisi gedung. */
const aside = pts => pts.map(([x, z]) => x < -15 && z < -22.5 ? [-12.9, z] : x < -13.3 && z < 5.5 && z > -22.5 ? [z > .5 && x > -16 ? x : z > 2 ? -14.4 : -13.75, z] : [x, z]);
const curve = pts => { const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'); c.arcLengthDivisions = pts.length * 40; c.len = c.getLength(); return c; };

export function createLife({ scene, make, seats, crowd = [], slots, ground, flight, zoneOf = () => null }) {
  const root = new THREE.Group(), campusRoot = new THREE.Group(); root.add(campusRoot); scene.add(root);

  /* ---------- Orang (instanced) ---------- */
  const PEJALAN = 16, WALK = { 1: 30, 2: 9, 3: 8, 4: 7, 5: 7 }, picked = seats.map(s => s[6] || rnd() < .5), sitting = seats.filter((_, i) => picked[i]), spare = seats.filter((_, i) => !picked[i]); // spare: kursi yang biasanya kosong, hanya terisi saat simulasi
  const total = WALK[1] + WALK[2] + WALK[3] + WALK[4] + WALK[5] + seats.length + crowd.length + PEJALAN, hidden = new THREE.Matrix4().makeScale(0, 0, 0);
  const geo = {
    torso: new THREE.CylinderGeometry(.175, .15, .56, 10).scale(1.12, 1, .68).translate(0, 1.1, 0), head: new THREE.SphereGeometry(.112, 12, 10).translate(0, 1.54, 0),
    hair: new THREE.SphereGeometry(.128, 12, 8, 0, Math.PI * 2, 0, 1.75).rotateX(-.42).translate(0, 1.555, -.012), drape: new THREE.CylinderGeometry(.11, .215, .34, 10).scale(1, 1, .8).translate(0, 1.32, 0),
    bag: new THREE.BoxGeometry(.27, .38, .13).translate(0, 1.13, -.18), leg: new THREE.BoxGeometry(.13, .84, .15).translate(0, -.42, 0), arm: new THREE.BoxGeometry(.075, .56, .085).translate(0, -.26, 0),
  };
  const inst = (g, n, m = {}) => { const o = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: .85, ...m }), n); o.frustumCulled = false; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); campusRoot.add(o); return o; };
  const P = { torso: inst(geo.torso, total), head: inst(geo.head, total), hair: inst(geo.hair, total), drape: inst(geo.drape, total), bag: inst(geo.bag, total), legL: inst(geo.leg, total), legR: inst(geo.leg, total), armL: inst(geo.arm, total), armR: inst(geo.arm, total) };
  const blobGeo = new THREE.CircleGeometry(1, 16).rotateX(-Math.PI / 2), blobMat = new THREE.MeshBasicMaterial({ color: '#101418', transparent: true, opacity: .26, depthWrite: false });
  const blobs = new THREE.InstancedMesh(blobGeo, blobMat, total); blobs.frustumCulled = false; campusRoot.add(blobs);

  const SHIRT = ['#d9534a', '#2f6f9f', '#f0c04a', '#f4f2ec', '#4c8f6a', '#7a5a9a', '#e08a4a', '#38424c', '#a8c6d8'], PANTS = ['#2b3442', '#3b3b3f', '#5a4a3c', '#20262d', '#6d7480'], SKIN = ['#c68e63', '#b57c52', '#d6a57c', '#a56d45'], VEIL = ['#e9dcc6', '#2f3f58', '#b56a78', '#5f7f6a', '#1f2226', '#c9b2d6'];
  const vehicles = [], people = [], col = new THREE.Color();
  function person(i) {
    const veil = rnd() < .38, shirt = pick(SHIRT), pants = pick(PANTS), skin = pick(SKIN), top = veil ? pick(VEIL) : pick(['#15120f', '#241a13', '#2e2119']);
    for (const [k, v] of Object.entries({ torso: shirt, head: skin, hair: top, drape: top, bag: pick(['#24303c', '#8a3b32', '#3d5a45', '#55504a']), legL: pants, legR: pants, armL: shirt, armR: shirt })) P[k].setColorAt(i, col.set(v));
    return { i, veil, bag: rnd() < .6, size: .93 + rnd() * .13, phase: rnd() * 6.28 };
  }
  const base = new THREE.Matrix4(), part = new THREE.Matrix4(), rot = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), vs = new THREE.Vector3(), vp = new THREE.Vector3();
  function hide(p) { for (const k in P) P[k].setMatrixAt(p.i, hidden); blobs.setMatrixAt(p.i, hidden); }
  function pose(p, x, y, z, yaw, swing, sit) {
    base.compose(vp.set(x, y - (sit ? .36 : 0), z), q.setFromAxisAngle(up, yaw), vs.setScalar(p.size));
    for (const k of ['torso', 'head', 'hair']) P[k].setMatrixAt(p.i, base);
    P.drape.setMatrixAt(p.i, p.veil ? base : hidden); P.bag.setMatrixAt(p.i, p.bag && !sit ? base : hidden);
    const limb = (m, lx, ly, a, len = 1) => { part.makeTranslation(lx, ly, 0).multiply(rot.makeRotationX(a)); if (len !== 1) part.scale(vs.set(1, len, 1)); m.setMatrixAt(p.i, part.premultiply(base)); };
    limb(P.legL, .085, .86, sit ? -1.5 : swing, sit ? .55 : 1); limb(P.legR, -.085, .86, sit ? -1.5 : -swing, sit ? .55 : 1);
    limb(P.armL, .225, 1.35, sit ? -.95 : -swing * .8); limb(P.armR, -.225, 1.35, sit ? -.95 + swing : swing * .8);
    blobs.setMatrixAt(p.i, sit ? hidden : part.makeScale(.27, 1, .27).setPosition(x, y + .045, z));
  }
  const spots = new Map();
  const spawn = f => { for (let n = 0; n < WALK[f]; n++) {
    const g = GRAPHS[f], p = person(people.length), at = pick(Object.keys(g.pts).filter(k => k !== 'rL' && k !== 'rR' && k !== 'pW')), [x, z] = g.pts[at];
    people.push(Object.assign(p, { f, g, at, x, z, y: 0, yaw: rnd() * 6, path: [], wait: rnd() * 3, speed: 1.05 + rnd() * .45, side: .14 + rnd() * .16, step: 0 }, f > 3 && { gate: f > 4 ? 'l' : 'k' }));
  } };
  [1, 2, 3].forEach(spawn);
  for (const [f, x, z, dir, y, optional, , stand, lapak] of sitting) people.push(Object.assign(person(people.length), stand && { bag: false }, { stand, lapak, f, x, z, optional, court: y < .1 && z < -13.4 && z > -22.5, sit: true, y, yaw: [Math.PI / 2, -Math.PI / 2, 0, Math.PI][dir] ?? dir }));

  { // penghuni dome: acak sendiri, supaya simulasi kampus tidak ikut berubah
    const keep = seed; seed = 4711;
    for (const q of crowd) if (!/^[UTcf]$/.test(q.phase)) { const p = Object.assign(person(people.length), { bag: false, f: 1, sit: true }, q, { gate: q.phase }); if (q.play) { p.veil = false; for (const k of ['torso', 'armL', 'armR']) P[k].setColorAt(p.i, col.set(q.play.team ? '#d3202a' : '#f4f2ec')); } else p.idle = true; p.phase = rnd() * 6.28; people.push(p); }
    spawn(4); spawn(5); seed = keep;
  }
  { // kursi cadangan untuk simulasi, dengan acak sendiri
    const keep = seed; seed = 9173;
    for (const [f, x, z, dir, y, optional, , , lapak] of spare) people.push(Object.assign(person(people.length), { extra: true, lapak, f, x, z, optional, court: y < .1 && z < -13.4 && z > -22.5, sit: true, y, yaw: [Math.PI / 2, -Math.PI / 2, 0, Math.PI][dir] ?? dir }));
    const lanjut = seed; seed = 6151; // food court Gedung 2 dan masjid
    for (const q of crowd) if (/^[UTcf]$/.test(q.phase)) people.push(Object.assign(person(people.length), { bag: false, f: 1, sit: true, court: q.phase === 'U' }, q, { gate: q.phase, idle: true, phase: rnd() * 6.28 }));
    for (const p of people) if (p.wanita !== undefined) { p.veil = p.wanita; col.set(pick(p.veil ? VEIL : ['#15120f', '#241a13', '#2e2119'])); P.hair.setColorAt(p.i, col); P.drape.setColorAt(p.i, col); } // saf wanita di belakang sekat
    for (let n = 0; n < PEJALAN; n++) { // orang yang berjalan di selasar antara kedua gedung
      const at = pick(Object.keys(JALAN_KAKI.pts)), [x, z] = JALAN_KAKI.pts[at]; people.push(Object.assign(person(people.length), { f: 1, g: JALAN_KAKI, gate: 'U', at, x, z, y: 0, yaw: rnd() * 6, path: [], wait: rnd() * 3, speed: 1.05 + rnd() * .45, side: .14 + rnd() * .16, step: 0 }));
    }
    seed = lanjut;
    // Tiap orang masuk satu zona dan mendapat urutan acak di zonanya: simulasi menampilkan sebagian sesuai keterisian
    const zones = new Map(); for (const p of people) { p.zone = !p.sit ? 'jalan' : p.play ? null : zoneOf(p); if (p.zone) (zones.get(p.zone) ?? zones.set(p.zone, []).get(p.zone)).push(p); }
    for (const list of zones.values()) { const seatsOnly = list.filter(p => !p.stand || p.zone === 'musala').map(p => [rnd(), p]).sort((a, b) => a[0] - b[0]); seatsOnly.forEach(([, p], i) => { p.order = i; }); }
    seed = keep;
  }
  /** Jumlah tempat di satu zona untuk tahap yang sedang tampil. */
  const seatsIn = (zone, on, teras, top) => people.filter(p => p.zone === zone && p.f <= top && p.order !== undefined && on(p.gate) && (teras || !p.optional));
  const ball = new THREE.Mesh(new THREE.SphereGeometry(.12, 16, 12), new THREE.MeshStandardMaterial({ color: '#d9692b', roughness: .8 })); campusRoot.add(ball);
  /** Pemain basket berlari menyusuri lintasan halus; bola didribel bergantian. */
  function playBall(p, t) {
    const { a, b, u, v, p: o } = p.play, f = q => [p.x + a * Math.sin(u * q + o), p.z + b * Math.sin(v * q + o * 1.7)], [x, z] = f(t), [m, n] = f(t + .05), run = Math.hypot(m - x, n - z) / .05, yaw = Math.atan2(m - x, n - z);
    pose(p, x, p.y, z, yaw, Math.sin(t * 7 + o) * Math.min(.7, run * .25), false);
    if (players.indexOf(p) === Math.floor(t / 5) % players.length) ball.position.set(x + Math.sin(yaw) * .45 + Math.cos(yaw) * .2, p.y + .12 + Math.abs(Math.sin(t * 5.5)) * .75, z + Math.cos(yaw) * .45 - Math.sin(yaw) * .2);
  }
  const players = people.filter(p => p.play);

  // Drone dan robot pengikut garis di dome mode robotika
  const machines = [0, 1, 2, 3].map(i => { const g = build(i < 2 ? make.drone() : make.rover()); if (i < 2) g.scale.setScalar(1.5); else g.scale.setScalar(1.6); campusRoot.add(g); return g; });
  function runMachines(t) {
    machines.forEach((g, i) => {
      const f = i < 2 ? q => flightPath(i, q) : q => { const [x, z] = track((q * .035 + i * .5) % 1); return [x, .075, z]; };
      const [x, y, z] = f(t), [m, , n] = f(t + .05); g.position.set(x, y, z); g.rotation.y = Math.atan2(m - x, n - z);
    });
  }

  /** Titik di balik pintu yang sedang dikunci (kelas gabungan): tidak dituju, dan yang sudah di sana kembali ke koridor. */
  const sealed = new Set();
  function seal(f, k, on) {
    if (!on) return sealed.delete(f + k); sealed.add(f + k);
    for (const p of people) if (!p.sit && p.f === f && (p.at === k || p.path?.includes(k))) { const at = p.g.chains.find(c => c.split(' ').includes(k)).split(' ').find(q => !p.g.rest.includes(q)); p.at = at; [p.x, p.z] = p.g.pts[at]; p.path = []; p.wait = .5; if (spots.get(p.spot) === p) spots.delete(p.spot); }
  }
  let courtOpen = true; // food court tutup: tidak ada yang duduk atau menuju ke sana
  /** Apakah langkah berikutnya memotong jalur kendaraan yang sedang mendekat? Yang sudah di jalur terus berjalan (kendaraan yang mengalah). */
  function crossing(x, z, ux, uz) {
    if (moving() && Math.abs(x - bus.x) < 14 && Math.abs(z - bus.z) < 14 && !swept(x, z, .4) && swept(x + ux * .7, z + uz * .7, .5)) return true;
    for (const v of vehicles) {
      if (!v.on || v.v < .15 || v.kind === 'bus') continue;
      const m = v.back ? -1 : 1, hx = v.hx * m, hz = v.hz * m, edge = v.wide + .5, side = (a, b) => Math.abs((a - v.x) * hz - (b - v.z) * hx), ahead = (x - v.x) * hx + (z - v.z) * hz;
      if (ahead > -v.long - .6 && ahead < v.long + 1 + v.v * 2 && side(x, z) >= edge && side(x + ux * .7, z + uz * .7) < edge) return true;
      if (v.leg !== undefined && Math.abs(x - v.x) < 14 && Math.abs(z - v.z) < 14 && (v.state === 'in' || v.state === 'out')) { // kendaraan yang sedang menikung: periksa lintasannya, bukan arah hidungnya
        const { c } = v.trips[v.state][v.leg]; for (let d = 0; d < v.long + 1 + v.v * 2; d += .8) { const q = c.getPointAt(Math.min(1, (v.s + d) / c.len)); if (Math.hypot(x - q.x, z - q.z) >= edge && Math.hypot(x + ux * .7 - q.x, z + uz * .7 - q.z) < edge) return true; }
      }
    }
    return false;
  }
  /** Apakah langkah berikutnya menembus badan kendaraan, baik yang berhenti maupun yang mulai jalan lagi? Lewat di depan moncongnya tetap boleh: kendaraannya yang menunggu. */
  const tertahan = (x, z, ux, uz) => vehicles.some(v => {
    if (!v.on || (v.state !== 'in' && v.state !== 'out')) return false;
    const kena = (a, b) => { const dx = a - v.x, dz = b - v.z, maju = (dx * v.hx + dz * v.hz) * (v.back ? -1 : 1); return maju > -v.long - .45 && maju < v.long * .8 && Math.abs(dx * v.hz - dz * v.hx) < v.wide + .45; };
    return !kena(x, z) && kena(x + ux * .35, z + uz * .35);
  });
  /** Mahasiswa memilih naik/turun, sambil menjaga lantai 2 tidak kosong atau penuh sesak. */
  function takeStairs(p) {
    if (!p.g.portal || p.at === p.g.portal || rnd() > .3) return false;
    const n = people.filter(o => !o.sit && (o.stair ? o.stair.dir > 0 : (o.path.length > 0 && o.goal === o.g.portal) ? o.f === 1 : o.f === 2)).length; // termasuk yang sedang menuju tangga
    return p.f === 1 ? n < 11 : n > 6;
  }
  function climb(p, dt) {
    const s = p.stair, v = p.speed * .55 * dt; s.d += v * s.dir; s.o += (s.dir * -.45 - s.o) * Math.min(1, dt * 1.5); // tetap di kiri menurut arah jalannya
    const q = flight.point(s.d, s.o), want = Math.atan2(q.ux * s.dir, q.uz * s.dir), y = flight.height(s.d);
    p.x = q.x; p.z = q.z; p.step += v; p.y += (y - p.y) * Math.min(1, dt * 9); p.yaw += Math.atan2(Math.sin(want - p.yaw), Math.cos(want - p.yaw)) * Math.min(1, dt * 6);
    pose(p, p.x, p.y, p.z, p.yaw, Math.sin(p.step * 6.5 + p.phase) * .5, false);
    if (s.dir > 0 ? s.d > flight.len + .2 : s.d < -.6) { p.f = s.dir > 0 ? 2 : 1; p.g = GRAPHS[p.f]; p.at = p.g.portal; p.stair = null; p.path = []; }
  }
  function stepPerson(p, dt, t) {
    if (p.play) return playBall(p, t);
    if (p.idle) { if (!p.posed) { pose(p, p.x, p.y, p.z, p.yaw + Math.sin(p.phase) * .07, Math.sin(p.phase) * .08, !p.stand); p.posed = true; } return; } // penonton diam: cukup dihitung sekali
    if (p.sit) return pose(p, p.x, p.y, p.z, p.yaw + Math.sin(t * .4 + p.phase) * .07, Math.sin(t * 1.3 + p.phase) * .08, !p.stand);
    if (p.stair) return climb(p, dt);
    let moving = false;
    if (p.wait > 0) { p.wait -= dt; if (p.wait <= 0 && spots.get(p.spot) === p) spots.delete(p.spot); }
    else {
      if (!p.path.length) { // tujuan baru; titik istirahat dipakai satu orang
        const to = takeStairs(p) ? p.g.portal : pick(p.g.rest.filter(k => k !== p.at && !sealed.has(p.f + k) && (courtOpen || !/^f[A-I]$/.test(k)) && !spots.has(p.f + k) && !people.some(o => o !== p && o.f === p.f && o.goal === k && o.path?.length))) ?? p.at; if (to === p.at || spots.has(p.f + to)) { p.wait = .4; } else { p.path = route(p.g, p.at, to); p.goal = to; if (!p.path.length) p.wait = .5; }
      }
      if (p.path.length) {
        const [ax, az] = p.g.pts[p.at], [bx, bz] = p.g.pts[p.path[0]], L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L;
        const tx = bx + uz * p.side, tz = bz - ux * p.side, dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz), s = p.speed * dt; // sedikit ke kiri, supaya berpapasan
        p.tahan = p.f === 1 && tertahan(p.x, p.z, dx / d, dz / d) ? (p.tahan ?? 0) + dt : 0; p.tunggu = p.tahan > 0 && p.tahan < 8; // kendaraan cukup menghindari tempat berdirinya; batas 8 detik supaya tidak saling menunggu
        if (p.tunggu || (p.f === 1 && crossing(p.x, p.z, dx / d, dz / d))) { /* tunggu kendaraan lewat */ }
        else if (d < Math.max(.12, s)) {
          p.at = p.path.shift();
          if (!p.path.length && p.goal === p.g.portal) p.stair = { d: flight.project(p.x, p.z).d, o: flight.project(p.x, p.z).o, dir: p.f === 1 ? 1 : -1 };
          else if (!p.path.length) { if (spots.has(p.f + p.goal)) p.wait = .3; else { p.spot = p.f + p.goal; spots.set(p.spot, p); p.wait = 3 + rnd() * 9; } }
        } else { p.x += dx / d * s; p.z += dz / d * s; p.step += s; moving = true; const want = Math.atan2(dx, dz); p.yaw += Math.atan2(Math.sin(want - p.yaw), Math.cos(want - p.yaw)) * Math.min(1, dt * 8); }
      }
    }
    const y = ground(p.f, p.x, p.z); p.y += (y - p.y) * Math.min(1, p.y ? dt * 10 : 1);
    pose(p, p.x, p.y, p.z, p.yaw, moving ? Math.sin(p.step * 4.6 + p.phase) * .55 : Math.sin(t * .8 + p.phase) * .04, false);
  }

  /* ---------- Kendaraan ---------- */
  function build(parts) {
    const g = new THREE.Group(), by = new Map(); for (const [geom, m] of parts) (by.get(m) ?? by.set(m, []).get(m)).push(geom);
    for (const [m, list] of by) g.add(new THREE.Mesh(mergeGeometries(list), m)); return g;
  }
  const riderParts = [[new THREE.CylinderGeometry(.17, .15, .55, 9).rotateZ(-.18).translate(-.28, 1.1, 0), 0], [new THREE.SphereGeometry(.15, 12, 10).translate(-.2, 1.52, 0), 1], ...[-1, 1].flatMap(s => [[new THREE.BoxGeometry(.5, .13, .13).rotateZ(-.12).translate(-.1, .78, s * .15), 2], [new THREE.BoxGeometry(.12, .45, .12).translate(.12, .52, s * .16), 2], [new THREE.BoxGeometry(.52, .08, .08).rotateZ(-.45).translate(.05, 1.17, s * .22), 0]])];
  function vehicle(kind, parent) {
    const g = kind === 'bus' ? new THREE.Group() : build(make[kind](vehicles.length)), long = kind === 'bus' ? 1 : kind === 'car' ? 2.2 : .95, v = { id: vehicles.length, kind, g, long, wide: kind === 'bus' ? 1 : kind === 'car' ? .92 : .35, v: 0, x: 0, z: 200, hx: 1, hz: 0, on: false };
    if (kind === 'motor') { const ms = [pick(SHIRT), pick(['#f2f2f0', '#b3261e', '#22262a', '#2d4f73']), pick(PANTS)].map(color => new THREE.MeshStandardMaterial({ color, roughness: .7 })); v.rider = build(riderParts.map(([a, m]) => [a.clone(), ms[m]])); g.add(v.rider); }
    const b = new THREE.Mesh(blobGeo, blobMat); b.scale.set(long * 1.12, 1, v.wide * 1.35); b.position.y = .062; g.add(b);
    g.visible = false; parent.add(g); vehicles.push(v); return v;
  }
  // Lalu lintas jalan raya: tampil di kedua mode
  const through = Array.from({ length: 9 }, (_, i) => Object.assign(vehicle(i % 2 ? 'motor' : 'car', root), { lane: i % 3 === 0 ? 1 : -1, on: true, cruise: 6.5 + rnd() * 2.5 }));
  through.forEach((v, i) => { v.x = -90 + i * 20 + rnd() * 6; });
  // Kendaraan kampus: masing-masing punya petak kosong sendiri
  const fleet = [];
  /** Lintasan masuk dan keluar beserta jarak ke palang. */
  function trips(road, inn, back, out, tail) {
    const t = { in: [{ c: curve([...road, ...inn]) }], out: [{ c: curve(back), reverse: true }, { c: curve([...out, ...tail]) }] };
    for (const st of ['in', 'out']) { const e = t[st].at(-1); for (let s = 0; s < e.c.len; s += .1) { const p = e.c.getPointAt(s / e.c.len); if (st === 'in' ? p.x < -14 && p.z <= GATE.in.z && p.z > 8 : p.x > -8.2 && p.x < 0 && p.z > 14) { e.gate = s; break; } } }
    return t;
  }
  function resident(kind, inn, back, out, parkedFirst) {
    const v = Object.assign(vehicle(kind, campusRoot), { sets: [LEFT, LEFT, MIDDLE].map((road, i) => { const f = i ? aside : q => q; return trips(f([...road, ...SIDE]), inn, back, out, f(ROAD_OUT)); }), first: parkedFirst, min: 0, state: parkedFirst ? 'parked' : 'away', timer: (parkedFirst ? 14 : 1) + rnd() * 26 });
    v.trips = v.sets[0];
    v.guest = kind === 'car' && fleet.length % 2 === 1; fleet.push(v); if (parkedFirst) park(v); }
  function park(v) { { const c = v.trips.in[0].c; place(v, c.getPointAt(1), c.getTangentAt(1), false); v.on = true; if (v.rider) v.rider.visible = false; }
  }
  function place(v, p, t, reverse) { const s = reverse ? -1 : 1; v.x = p.x; v.z = p.z; v.hx = t.x * s; v.hz = t.z * s; v.g.position.set(p.x, 0, p.z); v.g.rotation.y = Math.atan2(-v.hz, v.hx); }
  [[5.8, -36.1], [15.5, -31.7], [5.8, -43.9], [15.5, -39.5]].forEach(([x, z], i) => { const s = x < 10 ? -1 : 1; resident('car', [[11.1, z + 6.5], [11.1 + s * .2, z + 2.6], [11 + s * 2.4, z + .25], [x - s * 1, z], [x, z]], [[x, z], [x - s * 2.4, z], [11 + s * .2, z - 1.6], [11, z - 4.2]], [[11, z - 4.2], [11.2, z + 1], [11.3, z + 4]].filter(p => p[1] < -30.4), i < 2); });
  slots.slice(0, 6).forEach(([x, z], i) => { const s = x < 9 ? -1 : 1, n = z > -49.7 ? 1 : -1, far = Math.abs(x - 10) > 2.5; resident('motor', [[11.1, -40], [10.8, -46.5], ...(far ? [[10 + s * 1.3, -49.3], [x - s * 1.4, -49.8]] : [[10.2, -48.6]]), [x, -49.8 + n * 1.1], [x, z]], [[x, z], [x, -49.9 + n * .6], [x + s * .5, -49.9]], [[x + s * .5, -49.9], [x - s * 1.2, -49.7], ...(far ? [[11.4 + s * .8, -49]] : []), [11.4, -45.5], [11.3, -38]], i % 2 === 0); });

  // Penghuni lahan parkir baru, hanya aktif mulai tahapnya
  for (const [min, lane, x, z] of MOVING) {
    const v = Object.assign(vehicle('car', campusRoot), { min, first: fleet.length % 2 === 0, state: 'off', timer: 4 + rnd() * 30, guest: fleet.length % 2 === 1 }), s = Math.sign(x - lane), far = min > 1;
    const rest = [...(far ? [[-21.5, 3.5], [-24.5, 3.7], [-28, 4.2], [-34, 4.4], [-36.9, 3]] : [[-21.3, 3.1], [-23, 1.6]]), [lane - s * .2, z + 3], [lane + s * .8, z + .5], [x - s * 1.2, z], [x, z]], enter = [[-16.7, 7.6], [-17.3, 5], [-19.2, 3.7], ...rest];
    // Mundur ke arah belakang, lalu maju keluar lewat bukaan depan yang sama dengan waktu masuk
    const out = lane + 1, leave = [[lane + .1, z - 4.2], [out, z - .5], [out, Math.min(z + 4, -1.5)], ...(far ? [[out, .4], [-36.8, 2.2], [-35.2, 3.8], [-31, 3.8], [-24, 3.3]] : [[-22.1, 1.9]]), [-19.7, 3.2], [-17.1, 3.8], [-15.2, 5.1], [-14.25, 7.1]];
    const back = [[x, z], [x - s * 2.4, z], [lane - s * .1, z - 1.7], [lane + .1, z - 4.2]];
    const tail = ROAD_OUT.slice(ROAD_OUT.findIndex(q => q[1] === 9.4)); v.sets = [LEFT, LEFT, MIDDLE].map(road => trips([...road, ...enter], [], back, leave, tail)); v.trips = v.sets[0]; fleet.push(v);
  }
  { // Pengantar: masuk gerbang tengah, berhenti di depan tangga, keluar gerbang kanan; tidak lewat palang
    const stop = [-4.3, 19.3], v = Object.assign(vehicle('car', campusRoot), { min: 0, drop: true, first: false, state: 'away', timer: 9 }), t = { in: [{ c: curve([...MIDDLE.slice(0, 5), [-6.4, 23.4], [-6.25, 21], [-5.6, 19.65], stop]) }], out: [{ c: curve([stop, [-2, 19.3], ...ROAD_OUT.slice(ROAD_OUT.findIndex(q => q[0] === 5.5))]) }] };
    v.sets = [t, t, t]; v.trips = t; fleet.push(v);
  }
  { // Gedung 2: pola yang sama dengan Gedung 1 (jalurnya digeser), lalu dari lobi bisa lurus ke portal parkiran
    const geserX = pts => pts.map(([x, z]) => [x + UNI.dx, z]), masuk = [[-95, 30.2], [-83, 30.2], ...geserX([[-14, 30.2], ...MIDDLE.slice(3, 5), [-6.4, 23.4], [-6.25, 21], [-5.6, 19.65]])], stop = [-4.3 + UNI.dx, 19.3];
    const antar = Object.assign(vehicle('car', campusRoot), { min: 0, uni: true, drop: true, first: false, state: 'off', timer: 5 });
    antar.trips = { in: [{ c: curve([...masuk, stop]) }], out: [{ c: curve([stop, ...geserX([[-2, 19.3], ...ROAD_OUT.slice(ROAD_OUT.findIndex(q => q[0] === 5.5), -1)]), [95, 30.2]]) }] }; antar.sets = [antar.trips, antar.trips, antar.trips]; fleet.push(antar);
    UNI_BAYS.forEach(([x, z], i) => {
      const v = Object.assign(vehicle('car', campusRoot), { min: 0, uni: true, first: !i, state: 'off', timer: 12 + i * 14, guest: !!i }), tail = ROAD_OUT.slice(ROAD_OUT.findIndex(q => q[1] === 9.4));
      const c = curve([...masuk, stop, [-66, 19.35], [-60, 19.4], [-54, 19.5], [-50.5, 18.6], [-46.8, 15.8], [-42.5, 14.5], [x - 5, 14.3], [x - 1.9, 15.4], [x - .15, 18], [x, z]]);
      const t = trips([[0, 0]], [[1, 0]], [[x, z], [x, z - 2.5], [x + .6, z - 4.5], [x + 3.6, z - 5.9]], [[x + 3.6, z - 5.9], [x - .5, 16.7], [x - 5, 17.1], [-43.5, 16.6], [-46.5, 13.6], [-46.6, 8.4], [-45.4, 4.8], [-42.4, 3.4], [-38, 3.4], [-35.2, 3.8], [-31, 3.8], [-24, 3.3], [-19.7, 3.2], [-17.1, 3.8], [-15.2, 5.1], [-14.25, 7.1]], tail);
      let gate = 0; while (c.getPointAt(gate / c.len).x < PORTAL.x) gate += .1;
      t.in = [{ c, gate, arm: 'uni' }]; v.trips = t; v.sets = [t, t, t]; fleet.push(v);
    });
  }
  /** Ganti tahap parkir: kendaraan yang sedang jalan dikembalikan ke petaknya atau ke luar kampus. */
  function setStage(n) {
    stage = n; for (const v of fleet) {
      v.trips = v.sets[uni ? 0 : tour?.depan ? 2 : tour ? 1 : 0]; v.v = 0; v.back = false; v.paid = false;
      if (n < v.min || (v.uni && !uni) || (v.drop && tour?.depan && !uni)) { v.state = 'off'; v.on = false; v.x = 0; v.z = 200; continue; }
      if (v.drop || v.state === 'in' || v.state === 'out' || v.state === 'off') { v.state = v.first ? 'parked' : 'away'; v.timer = 3 + rnd() * 24; v.on = false; v.x = 0; v.z = 200; }
      if (v.state === 'parked') park(v);
    }
  }
  let stage = 0;
  // Palang parkir: turun menutup jalur, naik setelah kartu di-tap atau tamu selesai di mesin
  const legOf = v => v.trips[v.state]?.[v.leg], armOf = v => arms[legOf(v)?.arm ?? v.state]; // portal Gedung 2 punya palang sendiri
  const arms = Object.fromEntries(['in', 'out', 'uni'].map(k => { const { x, z, yaw, long } = GATE[k] ?? PORTAL, g = build(make.arm(1, long)); g.position.set(x, 1.02, z); g.rotation.set(0, yaw, 0, 'YXZ'); campusRoot.add(g); return [k, { g, side: 1, a: 0 }]; }));
  function moveArms(dt) {
    for (const k in arms) { const m = arms[k], open = !uni && (tour?.depan || (k === 'in' && moving())) || fleet.some(v => (v.state === 'in' || v.state === 'out') && armOf(v) === m && v.paid && legOf(v)?.gate && v.s < legOf(v).gate + v.long + .4); if (k === 'uni') m.g.visible = uni; m.a = Math.max(0, Math.min(1, m.a + (open ? dt : -dt) / .9)); m.g.rotation.x = -m.side * m.a * 1.42; }
  }
  /** Kecepatan maksimum di dekat palang: berhenti, tap, tunggu palang naik. */
  function atGate(v, gate, dt) {
    const stop = gate - v.long - .5 - v.s; if (stop < -.6 && v.paid && armOf(v).a > .9) return 99;
    if (!v.paid) { if (stop < .2) { v.tap += dt; if (v.tap > (v.guest ? (v.state === 'in' ? 2.5 : 4) : 1.2)) v.paid = true; return 0; } return .15 + stop * .8; }
    return armOf(v).a > .9 || stop < -v.long ? 99 : 0;
  }

  /* Kendaraan tour: datang di lajur dekat, berhenti lewat gerbang, mundur masuk, parkir, lalu maju keluar. */
  let uni = false, geser = 0, daftar = []; // uni = tour memakai gerbang Gedung 2, digeser sejauh geser; daftar = rombongan yang sedang dipilih
  let tour = null; // hasil susun(): tempat tiap kendaraan, dan apakah jalur gerbang kiri terpakai
  const HOLD = { 1: -25, [-1]: 9 }, buses = Array.from({ length: MAKS }, () => {
    const v = Object.assign(vehicle('bus', campusRoot), { state: 'away', i: 0, spot: [999, 999, 999, 999], models: {} });
    for (const [k, spec] of Object.entries(TOUR)) { const g = build(tourParts(spec)); v.g.add(g); v.models[k] = g; }
    blockers[1].push(v.spot); return v;
  });
  // Dua bus milik universitas: sehari-hari tersimpan di ujung belakang jalan Gedung 2, tetap tampak walau aktivitas dimatikan
  const kampus = BUS_KAMPUS.map(({ kind, slot }) => {
    const spec = TOUR[kind], v = Object.assign(vehicle('bus', campusRoot), { state: 'off', i: 0, spot: [999, 999, 999, 999], path: tourPath(spec, slot), long: spec.length / 2, wide: spec.width / 2 });
    v.g.add(build(tourParts({ ...spec, stripe: '#1f6b52' }))); v.g.children[0].scale.set(v.long * 1.12, 1, v.wide * 1.35); for (const p of v.path.pts) p.x += TOUR_UNI; blockers[1].push(v.spot); return v;
  });
  let pulang = false; // bus kampus sedang dalam perjalanan pulang ke tempat simpannya
  const jalanKampus = () => kampus.filter(b => ['come', 'back'].includes(b.state));
  /** Langsung taruh bus kampus di tempat simpannya (ada = true), atau hilangkan bila Gedung 2 belum dibangun. */
  function simpanKampus(ada = uni) {
    pulang = false; for (const b of kampus) { Object.assign(b, { state: ada ? 'parked' : 'off', i: 0, v: 0, on: ada, back: false }); pose3(b, b.path.pts[0]); b.g.visible = ada; if (ada) isiSpot(b); else b.spot.fill(999); }
  }
  const isiSpot = b => b.spot.splice(0, 4, b.x - b.wide, b.x + b.wide, b.z - b.long, b.z + b.long);
  /** Simulasikan bus kampus datang dari jalan raya lalu mundur ke tempat simpannya. Bila rombongan tour sedang bergerak, menunggu giliran. */
  function datangKampus() {
    if (!uni || shut) return; simpanKampus(); pulang = true;
    for (const b of kampus) { Object.assign(b, { state: 'away', on: false, x: 0, z: 200 }); b.g.visible = false; b.spot.fill(999); } if (!convoy().some(b => ['come', 'back', 'leave', 'go'].includes(b.state))) setStage(stage);
  }
  function runKampus(dt, player) {
    if (!pulang) return;
    if (kampus.every(b => b.state === 'away')) { if (!busy() && !moving() && !convoy().some(b => b.state === 'go') && !through.some(o => o.lane > 0 && o.x < -72)) berbaris(kampus); return; }
    kampus.forEach((b, i) => { if (b.state !== 'parked') moveBus(b, kampus[i - 1], dt, player); }); if (kampus.every(b => b.state === 'parked')) pulang = false;
  }
  // Rombongan bergerak sebagai konvoi: datang bersama, masuk dari yang terdalam, pulang bersama dari yang terdepan
  let coming = true, rest = 0; // rest = sisa waktu sebelum rombongan datang atau pulang
  const convoy = () => tour ? buses.slice(0, tour.slots.length) : [], nose = b => b.z + b.long;
  const moving = () => convoy().some(b => ['come', 'back', 'leave'].includes(b.state)) || jalanKampus().length > 0, waiting = () => (pulang || (!!tour && rest <= 15)) && !moving();
  /** Lalu lintas ditahan: lajur dekat sejak bus melewati garisnya, lajur jauh saat bus siap berbelok; saat pulang ditahan sampai seluruh rombongan keluar. */
  const holds = lane => { const c = [...convoy(), ...jalanKampus()], gone = c.some(b => b.state === 'go'); return c.some(b => (b.state === 'back' && nose(b) > 27) || (b.state === 'leave' && (gone || nose(b) > 18)) || (b.state === 'come' && (lane > 0 ? b.x - b.long > -24.5 + geser : b.x > -18 + geser))); };
  // Tiga gerbang geser dan pintu pejalan kaki, rel di dalam pagar: terbuka selama menerima parkir, tertutup bersama saat kampus tutup
  let shut = false; const gate = { open: 1 }, leaves = GATES.flatMap(({ w, from, to }) => from.map((x, i) => { const g = build(make.leaf(w)); g.position.set(x, 0, GATE_Z - i * .09); campusRoot.add(g); return { g, x, to }; }));
  // Gerbang Gedung 2: tertutup sehari-hari, hanya terbuka selama rombongan tour masuk atau keluar
  const pagarTour = new THREE.Group(); pagarTour.visible = false; scene.add(pagarTour); for (const b of kampus) pagarTour.add(b.g); // terpisah dari root: tetap tampak tertutup walau aktivitas dimatikan
  const khusus = { open: 0, group: pagarTour, shutNow() { this.open = 0; for (const { g, x } of this.leaves) g.position.x = x; }, spot: [999, 999, 999, 999], leaves: GATES[0].from.map((x, i) => { const g = build(make.leaf(GATES[0].w)); g.position.set(x + TOUR_UNI, 0, GATE_Z - i * .09); pagarTour.add(g); return { g, x: x + TOUR_UNI, to: GATES[0].to + TOUR_UNI }; }) };
  // Tiga gerbang Gedung 2 (masuk, pejalan kaki, keluar) bergerak bersama gerbang Gedung 1
  const leaves2 = [GATES[1], GATES[3], GATES[2]].flatMap(({ w, from, to }) => from.map((x, i) => { const g = build(make.leaf(w)); g.position.set(to + UNI.dx, 0, GATE_Z - i * .09); pagarTour.add(g); return { g, x: x + UNI.dx, to: to + UNI.dx }; }));
  blockers[1].push(khusus.spot); const siap = () => (uni ? khusus.open : gate.open) === 1;
  function slideGate(dt) {
    khusus.open = Math.max(0, Math.min(1, khusus.open + (uni && !shut && moving() ? dt : -dt) / 6)); const e2 = khusus.open * khusus.open * (3 - 2 * khusus.open);
    for (const { g, x, to } of khusus.leaves) g.position.x = x + (to - x) * e2; khusus.spot.splice(0, 4, ...(uni && khusus.open < .6 ? [BAY_BUS.x0 + TOUR_UNI, BAY_BUS.x1 + TOUR_UNI, GATE_Z - .2, GATE_Z + .2] : [999, 999, 999, 999]));
    gate.open = Math.max(0, Math.min(1, gate.open + (shut ? -dt : dt) / 6)); const e = gate.open * gate.open * (3 - 2 * gate.open);
    for (const { g, x, to } of [...leaves, ...leaves2]) g.position.x = x + (to - x) * e;
  }
  /** Tutup atau buka semua gerbang; kendaraan yang sedang jalan dikembalikan ke tempatnya. */
  function setShut(v) {
    shut = v; GROUND.shut = v; setTour([]); simpanKampus(); if (!v) return;
    for (const p of people) if (p.f === 1 && !p.sit && !p.stair && p.path?.length) { // yang belum sampai pintu berhenti di sisinya, yang sedang di pintu diselesaikan
      const all = [p.at, ...p.path], i = all.findIndex((k, j) => (k === 'g0' && all[j + 1] === 'g1') || (k === 'g1' && all[j + 1] === 'g0'));
      if (i > 0) { p.path = all.slice(1, i + 1); p.goal = all[i]; } else if (i === 0 && p.at === 'g1' && p.z < 26.4) { p.at = 'g0'; p.path = ['g1']; p.goal = 'g1'; }
    }
  }
  /** Apakah titik ada di badan kendaraan b pada satu pose, dengan jarak tambahan m. */
  const inBus = (b, p, x, z, m) => { const dx = x - p.x, dz = z - p.z; return Math.abs(dx * p.hx + dz * p.hz) < b.long + m && Math.abs(dx * p.hz - dz * p.hx) < b.wide + m; };
  /** Apakah titik tersapu badan kendaraan b dalam 2 m ke depan. */
  const swept = (b, x, z, m) => {
    if (inBus(b, b, x, z, m)) return true; const dir = b.state === 'back' ? -1 : 1, { pts, step } = b.path;
    for (let d = .5; d <= 2; d += .5) { const p = b.state === 'come' || b.state === 'go' ? { ...b, x: b.x + d } : pts[Math.max(0, Math.min(pts.length - 1, Math.round(b.i + dir * d / step)))]; if (inBus(b, p, x, z, m)) return true; }
    return false;
  };
  const pose3 = (b, p) => { b.x = p.x; b.z = p.z; b.hx = p.hx; b.hz = p.hz; b.g.position.set(p.x, 0, p.z); b.g.rotation.y = Math.atan2(-p.hz, p.hx); };
  /** list = kunci TOUR tiap kendaraan yang datang (atau nama ROMBONGAN); kosong = hari biasa. */
  function setTour(list) {
    if (typeof list === 'string') list = ROMBONGAN[list] ?? []; daftar = list; tour = list.length ? susun(list, uni) : null; coming = true; rest = 0;
    buses.forEach((v, i) => {
      Object.assign(v, { on: false, state: 'away', v: 0, back: false, x: 0, z: 200 }); v.g.visible = false; v.spot.fill(999); const m = tour?.slots[i]; if (!m) return;
      const spec = TOUR[m.kind]; v.path = tourPath(spec, m.slot); for (const p of v.path.pts) p.x += geser; v.long = spec.length / 2; v.wide = spec.width / 2; for (const k in v.models) v.models[k].visible = k === m.kind; v.g.children[0].scale.set(v.long * 1.12, 1, v.wide * 1.35);
    });
    setStage(stage);
  }
  /** Pindahkan jalur tour ke gerbang Gedung 2 (tahap universitas) atau kembalikan ke gerbang kiri. */
  function setUni(v) { if (v === uni) return; uni = v; geser = v ? TOUR_UNI : 0; khusus.shutNow(); setTour(daftar); simpanKampus(); }
  /** Seluruh rombongan muncul beriringan di ujung jalan, atau bersiap pulang bersama. */
  const berbaris = list => { let x = -95; list.forEach((b, i) => { if (i) x -= list[i - 1].long + b.long + 2.5; pose3(b, { x, z: BAY_BUS.lane, hx: 1, hz: 0 }); b.on = true; b.v = 8; b.state = 'come'; }); };
  function depart(list) {
    if (coming) berbaris(list);
    else for (const b of list) { b.state = 'leave'; b.i = 0; b.spot.fill(999); }
  }
  function runBus(dt, player) {
    slideGate(dt); if (shut) return; runKampus(dt, player); if (!tour) return; const list = convoy();
    if (list.every(b => b.state === (coming ? 'away' : 'parked'))) { if ((rest -= dt) > 0 || busy() || pulang || (coming && through.some(o => o.lane > 0 && o.x < -72))) return; depart(list); }
    const order = coming ? list : [...list].reverse(); order.forEach((b, i) => { if (b.state !== 'away' && b.state !== 'parked') moveBus(b, order[i - 1], dt, player); }); // lead = kendaraan tepat di depannya dalam iringan
    if (list.every(b => b.state === (coming ? 'parked' : 'away'))) { coming = !coming; rest = coming ? 10 : 25; }
  }
  function moveBus(b, lead, dt, player) {
    const { pts, step } = b.path, end = pts.at(-1), road = b.state === 'come' || b.state === 'go', side = road ? .05 : .35; // di jalan raya pejalan di tepi jalan tidak menghalangi
    const near = campusRoot.visible && (pejalan(b).some(p => Math.abs(p.x - b.x) < 11 && Math.abs(p.z - b.z) < 11 && (swept(b, p.x, p.z, side) || (!road && p.path.length && p.wait <= 0 && swept(b, p.x + Math.sin(p.yaw) * .7, p.z + Math.cos(p.yaw) * .7, .2)))) || (player && swept(b, player.x, player.z, side)));
    const behind = lead && lead.on && lead.state !== 'parked' ? Math.hypot(lead.x - b.x, lead.z - b.z) - lead.long - b.long : 99; // jarak ke kendaraan di depannya, aman juga di tikungan
    if (road) {
      const come = b.state === 'come', queue = come && lead && !(lead.state === 'parked' || (lead.state === 'back' && nose(lead) < 26.5)); // tunggu di belakang garis sampai yang di depan masuk gerbang
      const left = (queue ? Math.min(end.x, HOLD[1] + geser - b.long) : end.x) - b.x, g = Math.min(lead && lead.x > b.x && lead.z > 28 ? behind : 99, ...through.filter(o => o.lane > 0 && o.x > b.x).map(o => o.x - b.x - b.long - o.long));
      let want = Math.min(come ? Math.max(0, left) * .7 : 8, 8, Math.max(0, (g - 2) * .9)); if (near) want = 0;
      if (come && !queue && left < .06) { pose3(b, end); b.v = 0; if (roadClear() && siap()) { b.state = 'back'; b.i = pts.length - 1; } return; }
      ease(b, come && !queue && !near ? Math.max(.12, want) : want, dt); pose3(b, { x: come ? Math.min(end.x, b.x + b.v * dt) : b.x + b.v * dt, z: BAY_BUS.lane, hx: 1, hz: 0 }); b.g.visible = Math.abs(b.x) < 95.5;
      if (b.x > 101) { Object.assign(b, { on: false, state: 'away', x: 0, z: 200, v: 0 }); b.g.visible = false; } return;
    }
    const back = b.state === 'back', left = (back ? b.i : pts.length - 1 - b.i) * step;
    const wait = !back && nose(b) > 25.9 && nose(b) < 27 && !(roadClear() && siap()), quick = back && nose(b) < 22; // menunggu di gerbang sampai jalan kosong; di jalur lurus boleh lebih cepat
    b.back = back; ease(b, near || wait ? 0 : Math.min(back ? quick ? 2.6 : 1.9 : 2.8, .15 + left * (back ? .7 : 2), Math.max(0, (behind - (back ? 1.5 : 1.2)) * .9)), dt);
    b.i = Math.max(0, Math.min(pts.length - 1, b.i + (back ? -1 : 1) * b.v * dt / step));
    const p = pts[Math.floor(b.i)], q = pts[Math.ceil(b.i)], k = b.i % 1, mix = n => p[n] + (q[n] - p[n]) * k; pose3(b, { x: mix('x'), z: mix('z'), hx: mix('hx'), hz: mix('hz') });
    if (back && !b.i) { b.state = 'parked'; b.v = 0; b.back = false; isiSpot(b); }
    else if (!back && b.i >= pts.length - 1) b.state = 'go';
  }
  /** Jalan di depan gerbang sudah kosong dari mobil dan motor? */
  const roadClear = () => !through.some(o => o.x > HOLD[1] + geser + .3 && o.x < HOLD[-1] + geser - .3);

  let phase = 'in', last = 0, batch = 0;
  const busy = () => fleet.some(v => v.state === 'in' || v.state === 'out' || (v.drop && v.state === 'parked'));
  const start = (v, ph) => { v.state = ph; v.paid = false; v.tap = 0; v.leg = 0; v.s = 0; v.v = ph === 'in' ? 6 : 0; v.on = true; if (v.rider) v.rider.visible = true; };
  function direct(dt) { // masuk dan keluar bergantian per rombongan supaya tidak berpapasan di bukaan lahan parkir
    if (shut || gate.open < 1) return;
    last += dt; for (const v of fleet) if (v.state === 'away' || v.state === 'parked') v.timer -= dt;
    const ready = ph => fleet.filter(v => !(v.drop && (ph === 'out' || v.uni)) && !(v.uni && ph === 'in' && fleet.some(o => o !== v && o.uni && (o.state === 'in' || (o.drop && (o.state === 'parked' || (o.state === 'out' && o.x < -56)))))) && v.state === (ph === 'in' ? 'away' : 'parked') && v.timer <= 0).sort((a, b) => a.timer - b.timer)[0];
    if (!busy()) { batch = 0; const other = phase === 'in' ? 'out' : 'in'; if (ready(other)) phase = other; }
    for (const v of fleet) if (v.drop && v.state === 'parked' && v.timer <= 0) start(v, 'out');
    if (moving() || waiting()) return; // selama bus bermanuver, kendaraan lain ditahan satpam
    const tamu = fleet.find(v => v.uni && v.drop); // pengantar Gedung 2 punya gerbang sendiri, jadi tidak ikut giliran Gedung 1
    if (uni && tamu.state === 'away' && tamu.timer <= 0 && !fleet.some(o => o.uni && !o.drop && o.state === 'away' && o.timer < -60) && !fleet.some(o => o.state === 'in' && (o.uni || o.x < -55)) && !through.some(o => o.lane === 1 && o.x < -78)) return start(tamu, 'in');
    const v = batch < 3 && last > 5 && ready(phase); if (!v) return;
    if (phase === 'in' && fleet.some(o => o.state === 'in' && !!o.uni !== !!v.uni && o.x < -60)) return; // jangan muncul berimpitan dengan kendaraan gedung sebelah
    if (phase === 'in' && through.some(o => o.lane === 1 && o.x < -78)) return;
    if (phase === 'out' && fleet.some(o => o.state === 'out' && (!o.leg || o.z < -22 || (stage && o.x < -17.5)))) return; // keluar dari petak satu per satu
    start(v, phase); last = 0; batch++;
  }
  /** Kendaraan dengan lintasan yang sama: antreannya diukur menyusuri lintasan, selain itu dilihat langsung. */
  const kelompok = v => !!v.uni && (v.state === 'in' || !!v.drop);
  /** Pejalan di lantai dasar yang terlihat dari kendaraan v, termasuk bayangannya di halaman Gedung 2. */
  function pejalan(v) {
    const out = []; for (const p of people) if (p.f === 1 && !p.sit && !p.stair && p.shown && (p.g !== JALAN_KAKI || p.path.length)) { out.push(p); // yang sedang istirahat di selasar berdiri di luar jalur kendaraan
      if (uni && v.x < -30 && p.g !== JALAN_KAKI) out.push({ x: p.x + UNI.dx, z: p.z, yaw: p.yaw, path: p.path, wait: p.wait, tunggu: p.tunggu }); }
    return out;
  }
  /** Jarak bebas menyusuri lintasan sendiri, jadi tetap benar di tikungan: antre di belakang rombongan, berhenti untuk orang. */
  function pathGap(v, c, reverse, player) {
    let best = 99; const front = [], last = v.leg === v.trips[v.state].length - 1, done = k => k.state === 'in' ? k.s : k.s - k.trips.out[k.leg].c.len; // masuk diukur dari awal jalan, keluar dari ujung jalan
    if (last) for (const o of fleet) if (o !== v && o.state === v.state && o.leg === v.leg && kelompok(o) === kelompok(v)) { const d = done(o) - done(v); if (d > 0 || (d === 0 && o.id < v.id)) { best = Math.min(best, d - v.long - o.long); if (Math.hypot(o.x - v.x, o.z - v.z) < 14) front.push(o); } }
    const walkers = campusRoot.visible ? pejalan(v).filter(p => Math.abs(p.x - v.x) < 10 && Math.abs(p.z - v.z) < 10) : []; for (const p of [...walkers]) if (p.path.length && p.wait <= 0 && !p.tunggu) for (const k of [.8, 1.6]) walkers.push({ x: p.x + Math.sin(p.yaw) * k, z: p.z + Math.cos(p.yaw) * k }); // termasuk posisinya sesaat lagi
    if (player) walkers.push(player);
    const body = (o, x, z) => { const dx = x - o.x, dz = z - o.z; return Math.abs(dx * o.hx + dz * o.hz) < o.long + v.wide + .2 && Math.abs(dx * o.hz - dz * o.hx) < o.wide + v.wide + .2; }; // jalur berbelok balik: dekat walau jarak lintasannya jauh
    if (walkers.length || front.length) for (let d = walkers.length ? 0 : v.long * .5; d < Math.min(9, c.len - v.s + v.long); d += .5) {
      const u = Math.min(1, (v.s + d) / c.len), q = c.getPointAt(u), over = Math.max(0, v.s + d - c.len), t = c.getTangentAt(u), x = q.x + t.x * over, z = q.z + t.z * over;
      if (walkers.some(p => Math.hypot(p.x - x, p.z - z) < v.wide + (z > 29.7 || p.tunggu ? .1 : .45))) { best = Math.min(best, d - v.long - .3); break; }
      if (d >= v.long * .5 && front.some(o => body(o, x, z))) { best = Math.min(best, d - v.long); break; }
    }
    return best;
  }
  function gap(v, dir, player) { // jarak bebas di depan kendaraan
    let best = 99; const hx = v.hx * dir, hz = v.hz * dir;
    const see = (x, z, r, long) => { const dx = x - v.x, dz = z - v.z, f = dx * hx + dz * hz, l = Math.abs(dx * hz - dz * hx); if (f > 0 && f < 14 && l < v.wide + r) best = Math.min(best, f - v.long - long); };
    for (const o of vehicles) if (o !== v && o.on && !(v.state && o.state === v.state && o.leg === v.leg && v.leg === v.trips[v.state].length - 1 && kelompok(o) === kelompok(v))) {
      const dx = v.x - o.x, dz = v.z - o.z, mutual = dx * o.hx + dz * o.hz > 0 && Math.abs(dx * o.hz - dz * o.hx) < o.wide + v.wide; // saling berhadapan: id kecil jalan dulu
      if (o.state === 'parked' || (mutual && v.id < o.id)) continue; const along = Math.abs(o.hx * hx + o.hz * hz), across = Math.abs(o.hx * hz - o.hz * hx); // ukuran o dilihat dari arah v
      see(o.x, o.z, along * o.wide + across * o.long, along * o.long + across * o.wide);
    }
    if (campusRoot.visible) for (const p of pejalan(v)) if (!(v.z > 29.7 && p.z < 29.2)) see(p.x, p.z, p.tunggu ? .1 : .42, .5); // pejalan di trotoar tidak menahan mobil di jalan raya
    if (player) see(player.x, player.z, .5, .8);
    return best;
  }
  const ease = (v, want, dt) => { v.v += Math.max(-9 * dt, Math.min(2.4 * dt, want - v.v)); if (v.v < .02) v.v = 0; };
  function drive(dt, player) {
    for (const v of through) {
      v.hx = v.lane; v.hz = 0; let g = gap(v, 1, player); if (holds(v.lane)) { const d = (HOLD[v.lane] + geser - v.x) * v.lane - v.long; if (d > -.4) g = Math.min(g, d + 1.6); } ease(v, Math.min(v.cruise, Math.max(0, (g - 1.6) * 1.3)), dt); v.x += v.lane * v.v * dt;
      if (Math.abs(v.x) > 95 && v.x * v.lane > 0) v.x = v.lane * Math.min(-95, ...vehicles.filter(o => o !== v && o.on && o.x * v.lane < -80 && Math.abs(o.z - (v.lane > 0 ? 30.4 : 33.9)) < 1.5).map(o => o.x * v.lane - o.long - v.long - 5)); // muncul lagi di belakang antrean
      v.z = v.lane > 0 ? 30.2 : 33.9; v.g.position.set(v.x, 0, v.z); v.g.rotation.y = v.lane > 0 ? 0 : Math.PI; v.g.visible = Math.abs(v.x) < 95.5;
    }
    if (!campusRoot.visible) return;
    direct(dt); moveArms(dt); runBus(dt, player);
    for (const v of fleet) {
      v.g.visible = v.on; if (v.state !== 'in' && v.state !== 'out') continue;
      const { c, reverse } = v.trips[v.state][v.leg], left = c.len - v.s, lastLeg = v.leg === v.trips[v.state].length - 1, stop = !lastLeg || v.state === 'in';
      let want = reverse ? 1.1 : v.z > 28.8 ? (v.state === 'in' && v.x > -26 ? 4 : 7.5) : left < 9 && v.state === 'in' ? 1.7 : 3.6;
      if (stop) want = Math.min(want, .25 + left * .9);
      if (v.s > 0 || !v.leg) want = Math.min(want, Math.max(0, (Math.min(gap(v, reverse ? -1 : 1, player), pathGap(v, c, reverse, player)) - .9) * 1.2));
      const { gate } = v.trips[v.state][v.leg]; if (gate && (uni || !tour?.depan)) want = Math.min(want, atGate(v, gate, dt));
      if (v.state === 'out' && v.x > 9 && v.z > 23.5 && v.z < 26.5 && vehicles.some(o => o.on && o !== v && o.z > 29 && o.z < 31.5 && o.x > -16 && o.x < 15)) want = 0; // beri jalan sebelum masuk jalan raya
      if (v.uni && v.drop && v.state === 'out' && v.x > -56 && v.x < -48 && v.z > 23.5 && v.z < 26.5 && vehicles.some(o => o.on && o !== v && o.z > 29 && o.z < 31.5 && o.x > -81 && o.x < -50)) want = 0;
      v.back = !!reverse; ease(v, want, dt); v.s = Math.min(c.len, v.s + v.v * dt); const u = v.s / c.len; place(v, c.getPointAt(u), c.getTangentAt(u), reverse);
      if (c.len - v.s < .03) {
        if (!lastLeg) { v.leg++; v.s = 0; v.v = 0; } else if (v.state === 'in') { v.state = 'parked'; v.v = 0; v.back = false; v.timer = v.drop ? 6 : 22 + rnd() * 35; if (v.rider) v.rider.visible = false; } else { v.state = 'away'; v.on = false; v.timer = 6 + rnd() * 16; v.x = 0; v.z = 200; }
      }
    }
  }

  let time = 0;
  /** floors: lantai teratas yang tampil; night 0..1; player: posisi pemain di halaman, atau null. */
  function update(dt, { dream, on = p => !p, teras = true, floors, night, open = true, player, fill = null }) { // fill: keterisian 0..1 per zona saat simulasi
    courtOpen = open;
    time += dt; campusRoot.visible = dream; drive(dt, player); if (!dream) return;
    const part = night > .5 ? .4 : 1;
    for (const p of people) { p.shown = p.f <= floors && on(p.gate) && (teras || !p.optional) && (open || !p.court) && (fill && p.zone ? p.order === undefined ? fill(p.zone) > 0 || p.f === 1 : p.rank < fill(p.zone) : !p.extra && ((p.i * 7 % 10) / 10 < part || (p.court && p.stand))); if (p.shown) stepPerson(p, dt, time); else if (p.posed !== false) { hide(p); if (p.idle) p.posed = false; } }
    ball.visible = on('b'); for (const g of machines) g.visible = on('r'); if (on('r')) runMachines(time);
    for (const k in P) P[k].instanceMatrix.needsUpdate = true; blobs.instanceMatrix.needsUpdate = true;
  }
  /** Hitung ulang tempat duduk per zona (tahap atau teras berganti); mengembalikan jumlahnya. */
  function seating(on, teras, top = 9) { // top = lantai teratas yang dipakai
    const n = {}; for (const zone of new Set(people.map(p => p.zone))) if (zone) { const list = seatsIn(zone, on, teras, top).sort((a, b) => a.order - b.order); n[zone] = list.length; list.forEach((p, i) => { p.rank = i / list.length; }); } return n;
  }
  /** Orang yang sama untuk gedung kembar: memakai posisi yang sama, digeser dx. Yang berada di luar gedung dan gerbangnya disembunyikan. */
  function twin(dx) {
    const g = new THREE.Group(); g.position.x = dx;
    for (const o of [...Object.values(P), blobs]) {
      const m = o.material.clone(), q = new THREE.InstancedMesh(o.geometry, m, 1); q.instanceMatrix = o.instanceMatrix; q.instanceColor = o.instanceColor; q.count = total; q.frustumCulled = false;
      m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
        { vec3 p = instanceMatrix[3].xyz; if (p.x < -17. || p.y < 3.6 && (p.x < -12.2 || p.z < -22.6 || p.z > 30. || (p.z < -21.2 && p.x < -4.4) || (p.z < -12.2 && p.x > 12.95) || (p.z > 17. && abs(p.x) > 1.6 && p.z < 28. && p.x < -10.2))) gl_Position = vec4(2., 2., 2., 1.); }`); };
      g.add(q);
    }
    return g;
  }
  /** Dua gerobak di samping gapura bergeser d meter; x = letak baru gapura belakang food court. */
  function setLapak(d, x) {
    for (const p of people) if (p.lapak) p.x += d;
    Object.assign(GROUND.pts, { pW: x < 5 ? [x, -19.12] : [x, -20.5], pX: [x, -22.1], pD: [x, -28.1] });
    for (const p of people) if (p.g === GROUND && !p.stair && [p.at, ...p.path].some(k => k === 'pW' || k === 'pX' || k === 'pD')) { [p.x, p.z] = GROUND.pts[p.at]; p.path = []; p.wait = .5; }
  }
  return { root, twin, setLapak, khusus, kampus: { bus: kampus, datang: datangKampus, simpan: simpanKampus, get jalan() { return pulang; } }, setUni, update, setStage, setTour, setShut, buses, gate, seating, seal, vehicles, fleet, people };
}
