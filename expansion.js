// Tahap STT: perluasan lahan di belakang (samping kiri parkiran), berisi dome serbaguna.
// Fase: 's' = tahap STT; isi dome: 'b' = olahraga, 'e' = acara, 'r' = robotika, 'z' = pentas seni (pentas.js); 'p' = lahan sebelum diperluas.
import * as THREE from 'three';
import { RUANG_PENTAS, buildPentas } from './pentas.js';

/** Batas lahan perluasan (meter). */
export const PLOT = { x: -45, back: -68, front: -27.8 };
/** Dome: dinding luar aula, depan lobi, tinggi dinding, dan puncak atap lengkung. */
export const DOME = { x0: -43.2, x1: -1.2, z0: -66.4, z1: -34, lobby: -30, wall: 4.6, top: 11.4 };
const COURTS = [-30.7, -13.64], MID = -50.2, FLOOR = .06;                 // sumbu dua lapangan 28 x 15 m, memanjang searah z; 2 m bebas ke tribun di kedua sisi dan di antaranya
const RUANG = [-31.2, -25.7, -18.7, -11.7, -1.35];                             // batas ruang depan: gudang | ganti pria | ganti wanita | lobi
/** Pintu utama di ujung kanan depan, dekat Gedung 1 dan jauh dari ring; dua pintu di sudut belakang. */
const DOOR = [-8.2, -4.2], BELAKANG = [[-42, -39.2], [-5.2, -2.4]];
/** Tribun: [x tepi belakang, arah ke lapangan, jumlah baris]. */
const TRIBUN = [[-42.9, 1, 3], [-1.5, -1, 3]], BARIS = .88;
const STAGE = { x0: -32.2, x1: -12.2, z0: -65.9, z1: -61.4, h: .8 };
const CHAIRS = { rows: 20, blocks: 4, cols: 12, w: .54, d: .9, aisle: 1.8, z: -58.6 };

export const EXPANSION_ROOMS = [
  ...RUANG_PENTAS, // sebelum dome, karena letaknya di dalam dome
  { id: 'dome', floor: 1, phase: 's', name: 'Dome', desc: 'Dua lapangan basket ukuran penuh berdampingan, dengan tribun di kedua sisi. Pintu utamanya di ujung kanan depan, dekat Gedung 1, dan dua pintu lain di sudut belakang. Tombol Dome di atas mengganti isinya: olahraga, acara (panggung dan 960 kursi), pentas seni (simulasi konser dari pintu dibuka sampai penonton pulang), atau robotika (lintasan robot, robot sepak bola, labirin, dan area drone berjaring).', rect: [-42.9, -1.5, -66.1, -34.3], spawn: [-6.2, -36], look: [-22, -54] },
  { id: 'lobi-dome', floor: 1, phase: 's', name: 'Lobi dome', desc: 'Pintu utama dome: meja tiket dan peminjaman lapangan.', rect: [-11.7, -1.35, -34, -30], spawn: [-6.2, -31], look: [-6.2, -40] },
  { id: 'ganti-wanita', floor: 1, phase: 's', name: 'Ganti wanita', desc: 'Ruang ganti dengan loker, bangku, dan tiga bilik toilet.', rect: [-18.7, -11.7, -34, -30], spawn: [-17.7, -33], look: [-12.2, -32] },
  { id: 'ganti-pria', floor: 1, phase: 's', name: 'Ganti pria', desc: 'Ruang ganti dengan loker, bangku, dan tiga bilik toilet.', rect: [-25.7, -18.7, -34, -30], spawn: [-19.6, -33.2], look: [-25.2, -32] },
  { id: 'gudang-dome', floor: 1, phase: 's', name: 'Gudang dome', desc: 'Kursi acara, panggung bongkar pasang, bola, dan alat olahraga.', rect: [-31.2, -25.7, -34, -30], spawn: [-26.6, -33.2], look: [-31.2, -31] },
];

/** Apakah titik ini masuk lahan perluasan? Dipakai untuk menyembunyikan padi tetangga. */
export const inPlot = (x, z) => x > PLOT.x && x < 2.6 && z > PLOT.back && z < PLOT.front;
const ROBO = { arena: [COURTS[0], MID], drone: [COURTS[1], MID] };        // titik tengah dua area robotika, masing-masing di atas satu lapangan
/** Lintasan pengikut garis, dipakai juga oleh robot yang bergerak di life.js. */
export const track = t => { const a = t * Math.PI * 2, r = 1 + .16 * Math.sin(3 * a); return [ROBO.arena[0] + 4.3 * r * Math.cos(a), ROBO.arena[1] - 7.75 + 2.9 * r * Math.sin(a)]; };
/** Lintasan terbang drone ke-i di dalam jaring. */
export const flightPath = (i, t) => [ROBO.drone[0] + 3.6 * Math.sin(t * (.5 + i * .13) + i * 2), 2.9 + 1.2 * Math.sin(t * .7 + i * 3), ROBO.drone[1] - 1.75 + 6.4 * Math.cos(t * (.33 + i * .09) + i)];

export function buildExpansion({ at, raw, box, cyl, add, T, mat, c, road, rnd, flatPoly, block, hang, rampart, lampPost, YARD, bots }) {
  const crowd = [], during = (l, p, fn) => at(l, p, () => raw(fn));
  const { x0, x1, z0, z1, lobby, wall, top } = DOME, t = .3, cx = (x0 + x1) / 2, R = (x1 - x0) / 2;
  const metal = c.metal, court = c.court;

  /* ---------- Lahan & pagar ---------- */
  during('site', 'a', () => rampart(YARD.slice(9, 15)));
  during('site', 'O', () => rampart([[PLOT.x, PLOT.back], [PLOT.x, PLOT.front]])); // dibuka saat lahan universitas menyambung
  during('site', 's', () => {
    rampart([YARD[9], [YARD[9][0], PLOT.back], [PLOT.x, PLOT.back]]);
    flatPoly([YARD[9], [YARD[9][0], PLOT.back], [PLOT.x, PLOT.back], [PLOT.x, PLOT.front], [2.8, -27.8], [3.5, -33.6], [1.8, -37.6], [0, -44.4]], .012, c.lawn);
    box(PLOT.x + 1, 3.4, -.1, .024, -30, -27.95, road.paver);              // jalan kaki sepanjang depan dome, dari penyeberangan parkiran
    box(-1.2, 2.2, -.1, .023, -44.4, -30, road.paver); box(-1.2, .9, -.1, .023, z0, -44.4, road.paver); // sisi parkiran: jalur keluar samping
    for (let x = -18; x < 0; x += 2) box(x, x + 1.96, 0, .13, -27.95, -27.8, road.kerb);
    for (const [x, z] of [[-26.4, -28.15], [-38, -28.15], [-.45, -30.6], [-.95, -47], [-.95, -63.5]]) lampPost(x, z);
    for (const x of [-42, -39.5, -36.4, -33.6]) { cyl(x, 0, 2.4, -31.8, .15, .1, mat.bark, 8); block(1, x - .15, x + .15, -31.95, -31.65); for (let i = 0; i < 6; i++) add(new THREE.IcosahedronGeometry(.75, 1), mat.leaf, T(x + (rnd() - .5) * .9, 2.7 + rnd() * .8, -31.8 + (rnd() - .5) * .9)); }
  });

  /* ---------- Dome: dinding dan atap ---------- */
  const LOW = 2.6; // dinding di atas batas ini ikut lapisan plafon, supaya denah lantai 1 memperlihatkan isinya
  /** Dinding sejajar sumbu x ('x') atau z ('z') dengan bukaan pintu [a, b] setinggi 2,4 m. */
  const wallRun = (axis, at0, from, to, gaps, y0, y1, solid = c.wall) => {
    const put = (a, b, lo, hi, m, th = t / 2) => axis === 'x' ? box(a, b, lo, hi, at0 - th, at0 + th, m) : box(at0 - th, at0 + th, lo, hi, a, b, m);
    let cur = from;
    for (const [a, b] of [...gaps, [to, to]]) {
      if (a > cur) { put(cur, a, y0, y1, solid); if (y0 < 1) axis === 'x' ? block(1, cur, a, at0 - t / 2, at0 + t / 2) : block(1, at0 - t / 2, at0 + t / 2, cur, a); }
      if (b > a && y1 > 2.4) put(a, b, Math.max(2.4, y0), y1, solid);
      if (b > a && y0 < 1) for (const e of [a, b]) put(e - .05, e + .05, 0, 2.4, c.accent, t / 2 + .03);
      cur = b;
    }
  };
  const shell = (y0, y1) => {
    wallRun('z', x1 - t / 2, z0, z1, [], y0, y1); wallRun('z', x0 + t / 2, z0, z1, [], y0, y1);
    wallRun('x', z0 + t / 2, x0, x1, BELAKANG, y0, y1);
    wallRun('x', z1 - t / 2, x0, x1, [[-27.8, -26.4], [-20.8, -19.4], [-18, -16.6], DOOR], y0, y1);
  };
  const tribun = ([tepi, arah, n], p = -63.5, q = -37) => {
    const X = u => tepi + arah * u, kotak = (u, v, y0, y1, a, b, m) => box(Math.min(X(u), X(v)), Math.max(X(u), X(v)), y0, y1, a, b, m);
    for (let i = 0; i < n; i++) { const a = i * BARIS, h = .45 * (n - i); kotak(a, a + BARIS, 0, h, p, q, c.kerb); kotak(a + .33, a + .73, h, h + .05, p + .1, q - .1, i % 2 ? c.accent : c.fabric2);
      for (let z = p + .6; z < q - .5; z += .62) if (rnd() < .26) crowd.push({ x: X(a + .48), z, y: h - .36, yaw: arah * Math.PI / 2, phase: 's' }); }
    block(1, Math.min(X(0), X(n * BARIS)), Math.max(X(0), X(n * BARIS)), p, q);
  };
  during('f1', 's', () => {
    shell(0, LOW);
    box(x0, x1, -.1, FLOOR, z0, z1, c.sport); box(RUANG[0], RUANG[4], -.1, FLOOR - .005, z1, lobby, c.tile);
    // Lobi, dua ruang ganti, gudang
    const f = lobby - t / 2;
    wallRun('x', f, RUANG[0], RUANG[3], [], 0, LOW); for (const x of RUANG) wallRun('z', x, z1, lobby, [], 0, LOW, c.wall);
    for (const [a, b] of [[RUANG[3], DOOR[0]], [DOOR[1], RUANG[4]]]) { box(a, b, 0, LOW, f - .03, f + .03, c.pane); block(1, a, b, f - .06, f + .06); }
    for (const x of [RUANG[3] + .2, DOOR[0], DOOR[1], RUANG[4] - .2]) box(x - .06, x + .06, 0, LOW, f - .06, f + .06, c.frame);
    box(-11.2, -9.7, 0, 1.05, -33, -32.4, c.oak); box(-11.25, -9.65, 1.05, 1.1, -33.05, -32.35, c.board); block(1, -11.2, -9.7, -33, -32.4); crowd.push({ x: -10.4, z: -33.35, yaw: 0, y: FLOOR, stand: true, phase: 's' });
    for (const k of [0, 1]) { // ruang ganti pria, lalu wanita yang dicerminkan: pintunya berdekatan di tengah, di antara kedua ring
      const a = RUANG[k ? 2 : 1], X = u => k ? a + 7 - u : a + u, kotak = (u, v, y0, y1, p, q, m) => box(Math.min(X(u), X(v)), Math.max(X(u), X(v)), y0, y1, p, q, m), tutup = (u, v, p, q) => block(1, Math.min(X(u), X(v)), Math.max(X(u), X(v)), p, q);
      for (let i = 0; i < 6; i++) kotak(.3 + i * .55, .82 + i * .55, FLOOR, 1.9, -33.7, -33.2, i % 2 ? c.accent : c.steel); tutup(.3, 3.6, -33.7, -33.2); // loker di dinding aula, bilik di sisi depan
      kotak(.5, 3.4, .42, .48, -32.6, -32.2, c.oak); for (const u of [.7, 3.2]) kotak(u - .04, u + .04, FLOOR, .42, -32.55, -32.25, c.dark); tutup(.5, 3.4, -32.6, -32.2);
      for (let i = 0; i <= 3; i++) { const u = .25 + i * 1.1; kotak(u - .02, u + .02, .15, 2.05, -31.5, -30.3, c.accent); tutup(u - .02, u + .02, -31.5, -30.3); if (i < 3) { kotak(u + .06, u + 1.04, .15, 2.05, -31.52, -31.48, c.accent); tutup(u, u + 1.1, -31.55, -31.45); cyl(X(u + .55), FLOOR, .46, -30.75, .15, .2, c.board, 14); } }
      kotak(4.4, 6.4, .78, .86, -30.75, -30.3, c.board); tutup(4.4, 6.4, -30.75, -30.3); for (const u of [4.9, 5.9]) cyl(X(u), .86, .89, -30.52, .16, .18, c.steel, 16); kotak(4.4, 6.4, 1.15, 2, -30.33, -30.3, c.pane);
    }
    for (let i = 0; i < 4; i++) for (let k = 0; k < 6; k++) box(-30.8 + i * .7, -30.3 + i * .7, FLOOR + k * .16, FLOOR + k * .16 + .1, -31, -30.4, c.fabric2); block(1, -30.8, -28.2, -31, -30.4); // kursi acara bertumpuk
    box(-30.9, -28.4, FLOOR, 1, -33.7, -33, c.oak); block(1, -30.9, -28.4, -33.7, -33); for (let i = 0; i < 8; i++) add(new THREE.SphereGeometry(.12, 12, 8), c.fabric, T(-30.7 + i * .3, 1.12, -33.35));
    for (const q of TRIBUN) tribun(q);
    for (const x of COURTS) lines(x);
    for (const [p, q] of BELAKANG) hang('Keluar', (p + q) / 2, 2.62, z0 + t + .03, .24, 0, 'f1s');
    box(PLOT.x + .2, .9, -.1, .024, PLOT.back + .2, z0, c.path); box(x1, -1.1, -.1, .024, z0, -44.4, c.path); // jalan keluar dari pintu belakang ke sisi parkiran
    for (const [text, a] of [['Gudang dome', -27.1], ['Ganti pria', -20.1], ['Ganti wanita', -17.3]]) hang(text, a, 2.72, z1 - t - .03, .22, Math.PI, 'f1s');
  });
  during('c1', 's', () => {
    shell(LOW, wall);
    wallRun('x', lobby - t / 2, RUANG[0], RUANG[4], [], LOW, 3.5); for (const x of [RUANG[0], RUANG[4]]) wallRun('z', x, z1, lobby, [], LOW, 3.5);
    box(RUANG[0] - .3, RUANG[4] + .3, 3.5, 3.7, z1, lobby + .3, c.accent); box(-11.5, -1.5, 3.1, 3.25, lobby, lobby + 1.7, c.accent); // atap lobi dan kanopi pintu
    // Atap lengkung: busur elips menerus sepanjang aula
    const N = 56, over = .7, arc = (r, h) => Array.from({ length: N + 1 }, (_, i) => { const a = Math.PI * i / N; return [cx + r * Math.cos(a), wall + h * Math.sin(a)]; });
    const outer = arc(R + .5, top - wall), under = arc(R + .3, top - wall - .22).reverse(), ext = (pts, depth, z, m) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), { depth, bevelEnabled: false }); add(g, m, T(0, 0, z)); };
    ext([...outer, ...under], z1 - z0 + over * 2, z0 - over, metal);
    // Rusuk rangka baja di dalam dan garis sambungan di luar
    const rib = (r, h, w, d, z, m) => ext([...arc(r, h), ...arc(r - w, h - w).reverse()], d, z - d / 2, m);
    for (let i = 0; i <= 6; i++) { const z = z0 + .6 + (z1 - z0 - 1.2) * i / 6; rib(R - .3, top - wall - .3, .35, .22, z, c.steel); rib(R + .56, top - wall + .06, .1, .16, z, c.accent); }
    // Dinding ujung di bawah lengkung: bidang kaca dengan kisi
    for (const z of [z0 + .08, z1 - .16]) {
      ext(arc(R + .3, top - wall - .22), .08, z, c.gable);
      for (let k = -4; k <= 4; k++) { const x = cx + k * 4.4, h = (top - wall - .4) * Math.sqrt(Math.max(0, 1 - ((x - cx) / (R - .3)) ** 2)); box(x - .07, x + .07, wall, wall + h, z - .04, z + .12, c.frame); }
      box(x0, x1, wall - .1, wall + .12, z - .1, z + .18, c.accent);
    }
    for (const x of [-36, -28.7, -15.7, -8.4]) for (const z of [-61, -53.8, -46.6, -39.4]) { const y = wall + (top - wall - .75) * Math.sqrt(1 - ((x - cx) / (R - .3)) ** 2); box(x - .5, x + .5, y - .12, y, z - .2, z + .2, c.lamp); }
    hang('Dome', -6.2, 4.05, lobby + .02, .62, 0, 'c1s');
  });

  /* ---------- Robotika: arena robot di satu lapangan, area drone berjaring di lapangan lain ---------- */
  during('f1', 'r', () => {
    const y = FLOOR + .01;
    { // Arena: lintasan garis, robot sepak bola, labirin. Papan pembatas dan matras bisa dibongkar.
      const [X, Z] = ROBO.arena, b = (x0, x1, y0, y1, z0, z1, m) => box(X + x0, X + x1, y0, y1, Z + z0, Z + z1, m), lock = (x0, x1, z0, z1) => block(1, X + x0, X + x1, Z + z0, Z + z1);
      b(-5.5, 5.5, FLOOR, y, -12, 12, c.board);
      for (const [m, n, o, r] of [[-5.5, 5.5, -12, -11.9], [-5.5, 5.5, 11.9, 12], [-5.5, -5.4, -12, 12], [5.4, 5.5, -12, -1.2], [5.4, 5.5, .8, 12]]) { b(m, n, y, .3, o, r, c.accent); lock(m, n, o, r); }
      const N = 90; for (let i = 0; i < N; i++) { const [x, z] = track(i / N), [u, v] = track((i + 1) / N); add(new THREE.BoxGeometry(Math.hypot(u - x, v - z) + .05, .004, .12), c.dark, T((x + u) / 2, y + .004, (z + v) / 2, -Math.atan2(v - z, u - x))); }
      b(-3.7, 3.7, y, y + .006, -2.2, 2.8, c.turf); for (const [m, n, o, r] of [[-3.7, 3.7, -2.2, -2.14], [-3.7, 3.7, 2.74, 2.8], [-3.7, -3.64, -2.2, 2.8], [3.64, 3.7, -2.2, 2.8], [-.03, .03, -2.2, 2.8]]) b(m, n, y + .006, y + .012, o, r, c.board);
      { const g = new THREE.RingGeometry(.74, .8, 32); g.rotateX(-Math.PI / 2); add(g, c.board, T(X, y + .013, Z + .3)); } for (const x of [-4, 3.7]) for (const [p, q, h0, h1] of [[-.38, -.33, 0, .4], [.93, .98, 0, .4], [-.38, .98, .36, .4]]) b(x, x + .3, y + h0, y + h1, p, q, c.fabric);
      for (const [x, z, a, m] of [[-2.5, .2, 1.5, 0], [-1.2, -1, 1.2, 0], [-1.1, 1.5, 1.8, 0], [2.5, .4, -1.5, 1], [1.2, -.7, -1.8, 1], [1.1, 1.6, -1.2, 1]]) bots.rover(X + x, y + .006, Z + z, a, m ? c.accent : c.fabric); add(new THREE.SphereGeometry(.07, 12, 8), c.fabric, T(X + .2, y + .08, Z + .35));
      const w = (m, n, o, r) => b(m - .04, n + .04, y, .46, o - .04, r + .04, c.fabric2); // labirin
      w(-3.2, 3.2, 5, 5); w(-3.2, 3.2, 10.8, 10.8); w(-3.2, -3.2, 5, 9.2); w(3.2, 3.2, 6.4, 10.8); for (const [x, o, r] of [[-1.8, 6.4, 10.8], [-.4, 5, 9.3], [1, 6.4, 10.8]]) w(x, x, o, r); w(1, 2.1, 6.4, 6.4); w(2.1, 3.2, 8.4, 8.4); lock(-3.2, 3.2, 5, 10.8); bots.rover(X - 2.5, y, Z + 7.8, 0, c.fabric);
    }
    { // Area drone: jaring tergantung dari rangka atap, bukaan di sisi tengah dome
      const [X, Z] = ROBO.drone, h = 6, [a, b, p, q] = [X - 5.7, X + 5.7, Z - 12, Z + 12], gate = [Z - 1.2, Z + .8], net = (x0, x1, z0, z1, lo = FLOOR) => box(x0, x1, lo, h, z0, z1, c.mesh);
      box(a, b, FLOOR, y, p, q, c.turf); for (const z of [p, q]) { net(a, b, z - .01, z + .01); block(1, a, b, z - .06, z + .06); } for (const [x, m, n] of [[a, p, gate[0]], [a, gate[1], q], [b, p, q]]) { net(x - .01, x + .01, m, n); block(1, x - .06, x + .06, m, n); } net(a - .01, a + .01, ...gate, 2.3); box(a, b, h - .01, h + .01, p, q, c.mesh);
      for (let i = 0; i <= 4; i++) box(a, b, h - .03, h + .03, p + i * 6 - .02, p + i * 6 + .02, c.steel); for (const x of [a, b]) { box(x - .03, x + .03, h - .04, h + .04, p, q, c.steel); for (const z of [p, q]) box(x - .02, x + .02, FLOOR, h, z - .02, z + .02, c.steel); } for (const z of gate) box(a - .04, a + .04, FLOOR, 2.35, z - .04, z + .04, c.accent);
      for (const dx of [-2.7, 0, 2.7]) { const x = X + dx, z = Z + 9; cyl(x, y, y + .02, z, .75, .75, c.dark, 28); cyl(x, y + .02, y + .03, z, .62, .62, c.fabric, 28); for (const [m, n, o] of [[-.3, -.2, .3], [.2, .3, .3], [-.2, .2, .05]]) box(x + m, x + n, y + .03, y + .036, z - o, z + o, c.board); }
      for (const [dx, dz, e, ry] of [[-2.7, -7, 2, .5], [2.7, -7, 2.6, -.5], [0, -2, 1.7, 0], [-2.9, 3.5, 2.4, .9], [2.5, 3.9, 2, -.9]]) { const x = X + dx, z = Z + dz; add(new THREE.TorusGeometry(.95, .06, 8, 28), c.accent, T(x, e, z, ry)); cyl(x, y, e - .95, z, .04, .06, c.dark, 8); cyl(x, y, y + .03, z, .3, .3, c.dark, 16); block(1, x - .12, x + .12, z - .12, z + .12); }
    }
    for (const [z, kind] of [[-56, 'printer'], [-52.4, 'laptop'], [-48.8, 'arm'], [-45.2, 'laptop']]) { // meja tim di sisi parkiran, tidak menutup pintu darurat
      const x = -5.2; box(x - .4, x + .4, .74, .79, z - 1.2, z + 1.2, c.oak); for (const o of [-1.1, 1.1]) for (const u of [-.32, .32]) box(x + u - .025, x + u + .025, FLOOR, .74, z + o - .025, z + o + .025, c.dark); block(1, x - .4, x + .4, z - 1.2, z + 1.2);
      for (const o of [-.6, .6]) { bots[kind](x, .79, z + o, kind === 'laptop' ? -Math.PI / 2 : -Math.PI / 2); teamChair(x - .8, z + o, Math.PI / 2); }
    }
  });
  function teamChair(x, z, yaw) {
    const M4 = T(x, FLOOR, z, yaw), put = (w, h, d, a, b, e, m) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(a, b, e); add(g, m, M4); };
    put(.42, .04, .42, 0, .44, 0, c.fabric2); put(.42, .4, .04, 0, .68, -.19, c.fabric2); for (const a of [-.17, .17]) for (const b of [-.17, .17]) put(.03, .43, .03, a, .215, b, c.dark);
    if (rnd() < .75) crowd.push({ x, z, yaw, y: FLOOR, phase: 'r' });
  }
  for (const [x, z, yaw] of [[-31.4, -53.3, Math.PI], [-28.4, -53.4, 2.9], [-34.6, -49.8, 1.6], [-25, -49.4, -1.6], [-13, -39.3, Math.PI], [-10.2, -39.3, 3], [-21.6, -46.4, 1.5], [-21.4, -54, 1.7]]) crowd.push({ x: x - .9, z, yaw, y: FLOOR, stand: true, phase: 'r' });

  /* ---------- Lapangan ---------- */
  function lines(x) {
    const y = FLOOR + .002, h = .006, w = .05, q = c.board, H = 14, W = 7.5, line = (a, b, p, r) => box(a, b, y, y + h, p, r, q);
    const ring = (r, z, s = 0, len = Math.PI * 2) => { const g = new THREE.RingGeometry(r - w, r, 48, 1, s, len); g.rotateX(-Math.PI / 2); add(g, q, T(x, y + h, z)); };
    box(x - W, x + W, y - .001, y + .001, MID - H, MID + H, court);
    for (const s of [-1, 1]) { line(x + s * W - w / 2, x + s * W + w / 2, MID - H, MID + H); line(x - W, x + W, MID + s * H - w / 2, MID + s * H + w / 2); }
    line(x - W, x + W, MID - w / 2, MID + w / 2); ring(1.8, MID);
    for (const s of [-1, 1]) {
      const end = MID + s * H, free = end - s * 5.8, rim = end - s * 1.575, lo = Math.min(end, free), hi = Math.max(end, free), a = Math.acos(6.6 / 6.75);
      box(x - 2.45, x + 2.45, y + .001, y + .004, lo, hi, c.accent); for (const o of [-2.45, 2.45]) line(x + o - w / 2, x + o + w / 2, lo, hi); line(x - 2.45, x + 2.45, free - w / 2, free + w / 2);
      ring(1.8, free, s > 0 ? 0 : Math.PI, Math.PI); ring(6.775, rim, (s > 0 ? 0 : Math.PI) + a, Math.PI - 2 * a);
      const zc = rim - s * 6.75 * Math.sin(a); for (const o of [-6.6, 6.6]) line(x + o - w / 2, x + o + w / 2, Math.min(end, zc), Math.max(end, zc));
    }
  }
  during('f1', 'b', () => {
    for (const x of COURTS) for (const s of [-1, 1]) { // ring dengan tiang menempel dinding, dilipat saat ada acara
      const end = MID + s * 14, face = end - s * 1.2, back = s > 0 ? z1 - t : z0 + t, rim = end - s * 1.575, lo = Math.min(face, back), hi = Math.max(face, back);
      for (const o of [-.45, .45]) { box(x + o - .05, x + o + .05, 3.35, 3.45, lo, hi, c.steel); box(x + o - .05, x + o + .05, 0, 3.45, back - s * .1 - .05, back - s * .1 + .05, c.steel); }
      box(x - .9, x + .9, 2.9, 3.95, face - .02, face + .02, c.board); for (const [a, b, p, q] of [[-.3, .3, 3.05, 3.1], [-.3, .3, 3.45, 3.5], [-.3, -.25, 3.05, 3.5], [.25, .3, 3.05, 3.5]]) box(x + a, x + b, p, q, face - .03, face + .03, c.accent);
      const g = new THREE.TorusGeometry(.225, .018, 8, 24); g.rotateX(Math.PI / 2); add(g, c.fabric, T(x, 3.05, rim)); add(new THREE.CylinderGeometry(.22, .14, .42, 14, 3, true), c.net, T(x, 2.83, rim)); box(x - .05, x + .05, 3.03, 3.07, Math.min(face, rim + s * .22), Math.max(face, rim + s * .22), c.fabric);
    }
  });
  for (let i = 0; i < 10; i++) crowd.push({ x: COURTS[1], z: MID, y: FLOOR, stand: true, play: { a: i % 2 ? 4.6 : 6, b: 7 + i % 3 * 1.8, u: .31 + i * .023, v: .23 + (i * 7 % 10) * .017, p: i * 1.9, team: i % 2 }, phase: 'b' });
  for (const [x, z, yaw] of [[-29.8, -57.6, Math.PI], [-31.6, -58, 2.9], [-27.9, -58.2, -2.9], [-33, -56.4, 2.6], [-29, -41.6, 0], [-31.2, -42.6, .3], [-25.8, -43.4, -.5]]) crowd.push({ x, z, yaw, y: FLOOR, stand: true, phase: 'b' });

  /* ---------- Acara: panggung, layar, kursi ---------- */
  during('f1', 'e', () => {
    const { x0: a, x1: b, z0: p, z1: q, h } = STAGE, { rows, blocks: n, cols, w, d, aisle, z } = CHAIRS;
    box(a, b, 0, h, p, q, c.rug); box(a, b, h, h + .02, p, q, c.floor); block(1, a, b, p, q); for (const x of [a + 1.2, b - 2.6]) for (let i = 0; i < 3; i++) { box(x, x + 1.4, 0, h - .2 - i * .2, q + i * .3, q + .3 + i * .3, c.oak); } for (const x of [a + 1.2, b - 2.6]) block(1, x, x + 1.4, q, q + .9);
    box(-27.4, -17, 1.6, 5.6, p + .1, p + .25, c.frame); box(-27.2, -17.2, 1.75, 5.45, p + .25, p + .28, c.screen); for (const x of [-27, -17.4]) box(x - .1, x + .1, h, 1.7, p + .1, p + .25, c.frame);
    box(-25.8, -25.1, h, h + 1.15, -62.7, -62.2, c.oak); crowd.push({ x: -25.45, z: -63.05, yaw: 0, y: h, stand: true, phase: 'e' });
    for (let i = 0; i < 5; i++) { const x = -21.8 + i * .95; box(x - .28, x + .28, h + .4, h + .48, -63.6, -63.05, c.fabric); box(x - .28, x + .28, h + .48, h + 1.05, -63.68, -63.6, c.fabric); box(x - .22, x + .22, h, h + .4, -63.5, -63.15, c.dark); crowd.push({ x, z: -63.3, yaw: 0, y: h, phase: 'e' }); }
    for (const x of [a + .8, b - .8]) { box(x - .35, x + .35, h, h + 1.8, -64.6, -64, c.dark); }
    const bw = cols * w, total = n * bw + (n - 1) * aisle, left = (a + b) / 2 - total / 2;
    box((a + b) / 2 - aisle / 2 + .1, (a + b) / 2 + aisle / 2 - .1, FLOOR, FLOOR + .015, q, -36.5, c.fabric);
    for (let r = 0; r < rows; r++) for (let k = 0; k < n; k++) {
      const s = left + k * (bw + aisle), zc = z + r * d; block(1, s, s + bw, zc - .25, zc + .25);
      for (let i = 0; i < cols; i++) { const x = s + (i + .5) * w; box(x - .21, x + .21, .46, .5, zc - .2, zc + .2, c.fabric2); box(x - .21, x + .21, .56, .92, zc + .19, zc + .22, c.fabric2); for (const o of [-.19, .19]) box(x + o - .012, x + o + .012, FLOOR, .9, zc + .17, zc + .2, c.dark); for (const o of [-.19, .19]) box(x + o - .012, x + o + .012, FLOOR, .46, zc - .18, zc - .15, c.dark);
        if (rnd() < .72 - r * .03) crowd.push({ x, z: zc, yaw: Math.PI, y: FLOOR, phase: 'e' }); }
    }
  });
  during('f1', 'z', () => buildPentas({ box, c, block, hang }));
  return crowd;
}
