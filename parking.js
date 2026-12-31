// Perluasan parkir ke lahan di kiri jalur samping, dua tahap. Saat aktif, palang pindah ke depan jalur dan mobil masuk lewat gerbang baru di kiri tangga luar.
// Fase: '0' = belum diperluas, '1' = tahap 1 ke atas, '2' = tahap 2, '3' = hanya tahap 1.

/** Tepi kiri lahan per tahap; z0..z1 dari pagar belakang sampai ujung depan (meter). */
export const PARK = { x: [-18.2, -31, -45], z0: -27.8, z1: 7.5 };
/** Palang di depan jalur samping: pulau mesin di antara lajur masuk (kiri) dan keluar. */
export const GATE = { x: -15.5, z: 9.2, z0: 7.9, z1: 10.5 };
const BAY = 2.6, TOP = 7.2, bayZ = i => TOP - (i + .5) * BAY;            // 13 petak dari depan ke belakang
const OPEN = { front: [.5, 6], back: [-25.45, -23.6] };                 // bukaan ke jalur samping: mobil keluar masuk di depan, yang belakang hanya selebar motor

/** Petak yang dipakai mobil simulasi: [tahap minimal, x lorong, x petak, z]. */
export const MOVING = [[2, -38, -42.7, bayZ(4)], [2, -38, -33.3, bayZ(7)], [2, -38, -42.7, bayZ(6)], [2, -38, -33.3, bayZ(3)], [1, -23.8, -28.7, bayZ(4)], [1, -23.8, -28.7, bayZ(7)]];
export const inLot = (x, z) => z > PARK.z0 && z < PARK.z1 && x < PARK.x[0] ? x > PARK.x[1] ? 1 : x > PARK.x[2] ? 2 : 0 : 0;

/** Jumlah petak di seluruh kampus per tahap perluasan. */
export const LOTS = [{ motor: 27, mobil: 12 }, { motor: 107, mobil: 23 }, { motor: 139, mobil: 41 }];

export const PARKING_ROOMS = [
  { id: 'palang', floor: 1, phase: '0', name: 'Palang parkir', desc: 'Mahasiswa, dosen, dan pedagang tinggal tap kartu. Tamu mengambil tiket saat masuk dan membayar di mesin saat keluar. Letaknya di belakang, jadi antrean tidak sampai ke jalan raya dan mobil yang hanya menurunkan penumpang tidak kena palang.', rect: [-12.3, -1.8, -27.6, -22.2], spawn: [-2.6, -24.2], look: [-7, -24.9] },
  { id: 'palang-depan', floor: 1, phase: '1', name: 'Palang parkir', desc: 'Pindah ke depan jalur samping supaya semua lahan parkir ada di dalamnya. Mobil parkir masuk lewat gerbang sendiri di kiri tangga; pengantar tetap lewat gerbang utama dan tidak kena palang.', rect: [-18.2, -12.4, 7.6, 11], spawn: [-12.6, 6.6], look: [-15.3, 9.2] },
  { id: 'parkir-1', floor: 1, phase: '1', name: 'Parkir tahap 1', desc: 'Tambahan 80 petak motor beratap dan 11 petak mobil. Motor di dua deret tengah dan di blok belakang. Jalur samping dibuat lurus selebar satu mobil (± 4 m), dipakai bergantian. Petak mobil di seberangnya serba guna: garis kecilnya membagi satu petak untuk 3 motor, jadi kalau motor membeludak muat 33 motor lagi. Mobil masuk dan keluar dari bukaan depan karena lorongnya cukup untuk putar balik; motor punya bukaan sendiri di belakang.', rect: [-31, -18.2, -27.8, 7.5], spawn: [-22.6, 2.6], look: [-24, -12] },
  { id: 'parkir-2', floor: 1, phase: '2', name: 'Parkir tahap 2', desc: 'Tambahan 20 petak mobil dan 32 petak motor beratap di belakang. Dua petak mobil di depan tahap 1 dibuka menjadi jalan penghubung.', rect: [-45, -31, -27.8, 7.5], spawn: [-37, 4.6], look: [-38, -12] },
];

/** Batas daerah halaman untuk gabungan tahap parkir dan STT. */
export function yardFor(YARD, park, stt, back) {
  const x = PARK.x[park], pts = stt ? [...YARD.slice(0, 10), [1.8, back], [-45, back], [-45, PARK.z0]] : YARD.slice(0, 14);
  pts.push([x, PARK.z0]); if (park) pts.push([x, PARK.z1], [-18.2, PARK.z1]); pts.push(YARD[15]);
  return pts.filter((p, i) => !i || Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) > .01);
}

export function buildParking({ at, raw, box, cyl, T, add, THREE, mat, c, road, rnd, block, hang, rampart, lampPost, car, motor, paints, ironFence, ironGate, crowd }) {
  const on = (p, fn) => at('site', p, () => raw(fn)), [X0, X1, X2] = PARK.x, { z0, z1 } = PARK, busy = MOVING.map(m => m[2] + ',' + m[3]);
  // Pagar: tiap ruas hanya berdiri kalau menjadi batas lahan yang dimiliki (fase '4' dan '5' = batas dengan lahan dome)
  on('0', () => rampart([[X0, z0], [X0, z1]]));
  on('1', () => rampart([[X1, z1], [X0, z1]])); on('3', () => rampart([[X1, z0], [X1, z1]]));
  on('2', () => rampart([[X2, z0], [X2, z1], [X1, z1]]));
  on('4', () => rampart([[X0, z0], [X1, z0]])); on('5', () => rampart([[X1, z0], [X2, z0]]));

  const line = (a, b, p, q) => box(a, b, .024, .038, p, q, road.line);
  /** Deret petak mobil dari indeks i0 sampai i1; face = arah buka petak (+1 ke +x). */
  const cars = (x0, x1, i0, i1, face, p0) => {
    for (let i = i0; i <= i1 + 1; i++) line(x0, x1, TOP - i * BAY - .05, TOP - i * BAY + .05);
    for (let i = i0; i <= i1; i++) { const z = bayZ(i), k = face > 0 ? x0 + .3 : x1 - .5, x = (x0 + x1) / 2; box(k, k + .2, .02, .15, z - .8, z + .8, road.kerb); if (!busy.includes(x + ',' + z) && (i * 5 + p0) % 7 > 1) car(x, z, (i + p0) % 2 ? 0 : Math.PI, paints[(i * 2 + p0) % 5]); }
  };
  /** Garis bantu petak serba guna: satu petak mobil dibagi untuk 3 motor. */
  const split = (x0, x1, i0, i1) => { for (let i = i0; i <= i1; i++) for (const k of [1, 2]) for (const x of [x0 + .9, x1 - .7]) { const z = TOP - (i + k / 3) * BAY; line(x, x + .6, z - .03, z + .03); } };
  const mark = (x, z, ry) => { const s = new THREE.Shape([[-.12, -1], [.12, -1], [.12, .2], [.4, .2], [0, 1], [-.4, .2], [-.12, .2]].map(q => new THREE.Vector2(...q))), g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2); add(g, road.line, T(x, .045, z, ry)); }; // ry 0 = ke belakang (-z)

  /** Lorong dua arah: garis putus di tengah, masuk di kiri, keluar di kanan. */
  const lane = x => { for (let z = -20; z < 1; z += 2.4) line(x - .05, x + .05, z, z + 1.2); for (const z of [-3.5, -14]) { mark(x - 1.2, z, 0); mark(x + 1.2, z, Math.PI); } };
  /** Atap miring dari (a, ya) ke (b, yb) pada sumbu x atau z, lengkap dengan gording dan lampu di bawahnya. */
  const roof = (axis, a, ya, b, yb, p, q) => {
    const L = Math.hypot(b - a, yb - ya), k = Math.atan2(yb - ya, b - a), mid = (a + b) / 2, y = (ya + yb) / 2, w = q - p, m = (p + q) / 2;
    const put = (geo, mt, u, v, dy) => { const g = geo; g.translate(u, dy, v); if (axis === 'x') g.rotateZ(k); else { g.rotateY(-Math.PI / 2); g.rotateX(-k); } add(g, mt, axis === 'x' ? T(mid, y, m) : T(m, y, mid)); };
    put(new THREE.BoxGeometry(L, .05, w), c.accent, 0, 0, .05); for (const e of [-.4, 0, .4]) put(new THREE.BoxGeometry(.06, .09, w), c.steel, e * L, 0, -.02);
    for (let v = -w / 2 + .5; v < w / 2; v += .5) put(new THREE.BoxGeometry(L, .025, .04), c.accent, 0, v, .085);
    put(new THREE.BoxGeometry(.1, .04, w * .7), c.lamp, .12 * L, 0, -.03);
  };
  const post = (x, z, h) => { cyl(x, 0, h, z, .045, .045, c.steel, 10); block(1, x - .05, x + .05, z - .05, z + .05); };
  /** Blok motor beratap di pagar belakang: dua deret mengapit lorong 1,9 m; gap = celah masuk dari lorong mobil. */
  const rearMotors = (x0, n, gap, r0, r1) => {
    for (const [z, t] of [[-26.5, 0], [-22.6, 1]]) for (let i = 0; i < n; i++) { const x = x0 + i * .8; if (t && Math.abs(x - gap) < .75) continue; box(x - .4, x + .4, .024, .032, z - 1, z + 1, road.paver); for (const e of [-.4, .4]) box(x + e - .02, x + e + .02, .03, .04, z - 1, z + 1, road.line); if ((i + t * 2) % 6 !== 4) motor(x, z, i % 2 ? Math.PI / 2 : -Math.PI / 2, paints[(i * 3 + t + 1) % 5]); }
    for (let i = 0; i <= n; i += i + 4 > n && i < n ? n - i : 4) { const x = x0 - .4 + i * .8; post(x, -27.5, 3); post(x, -21.52, 2.6); }
    roof('z', -27.6, 3.05, -21.3, 2.65, r0, r1); // miring ke dalam supaya air hujan tidak jatuh ke lahan tetangga
  };
  on('1', () => {
    box(X1, X0, -.1, .022, z0, z1, road.drive);
    // Dua deret motor saling membelakangi di bawah satu atap: kiri dari lorong mobil, kanan dari jalur samping yang tinggal selebar satu mobil
    for (const [a, b] of [[OPEN.back[1], -21.1], [-27.6, OPEN.back[0]]]) { box(-18.75, -18.25, 0, .6, a, b, c.hedge); block(1, -18.75, -18.25, a, b); }
    box(-21.1, -16.75, .024, .034, -20.8, 0, road.paver); line(-18.96, -18.88, -20.8, 0);
    for (let i = 0; i < 26; i++) { const z = -.4 - i * .8; box(-21.1, -16.75, .03, .04, z - .42, z - .38, road.line); if (i % 5 !== 3 && i !== 12) motor(-20.05, z, i % 2 ? 0 : Math.PI, paints[(i * 3) % 5]); if (i % 6 !== 4 && i !== 15) motor(-17.8, z, i % 2 ? Math.PI : 0, paints[(i * 2 + 1) % 5]); if (i % 5 === 0) post(-18.92, z + .4, 2.85); }
    post(-18.92, -20.8, 2.85); roof('x', -21.4, 2.6, -18.92, 2.9, -20.95, .15); roof('x', -18.92, 2.9, -16.45, 2.6, -20.95, .15);
    for (const z of [-2, -14]) { mark(-14.6, z, 0); mark(-14.6, z - 3, Math.PI); } // satu lajur dipakai bergantian
    // Deret mobil serba guna di sisi kiri; mobil putar balik di lorong lalu keluar lewat bukaan depan lagi
    cars(X1, -26.4, 2, 10, 1, 1); split(X1, -26.4, 2, 10); rearMotors(-30.5, 15, -23.8, X1, -18.3);
    lane(-23.8); mark(-19.8, 5, Math.PI / 2); mark(-19.8, 2.4, -Math.PI / 2);
    lampPost(-26, 7);
    hang('Parkir motor', -23.7, 2.42, -21.24, .34, 0, 'site1');
    hang('Parkir tahap 1', -28.6, 1.9, 7.2, .34, Math.PI, 'site1');
    // Penyeberangan dari lahan parkir ke jalur jalan kaki di sisi gedung, menuju ramp dan lobi
    for (let x = -17.9; x < -13.1; x += .5) box(x - .14, x + .14, .04, .06, 4.7, 6.1, road.line);
    box(-13, -12.05, 0, .06, 4.4, 12.6, c.path); for (let z = 6.6; z < 12.6; z += 1.2) { cyl(-13.02, 0, .8, z, .05, .05, c.accent, 10); block(1, -13.07, -12.97, z - .05, z + .05); }
    // Palang
    const { x, z, z0: a, z1: b } = GATE;
    box(x - .3, x + .3, 0, .16, a, b, road.kerb); block(1, x - .3, x + .3, a, b);
    for (const e of [a, b]) { cyl(x, .16, .95, e, .07, .07, c.flagRed, 14); cyl(x, .5, .62, e, .073, .073, c.flagWhite, 14); }
    box(x - .16, x + .16, .16, 1.12, z - .16, z + .16, c.accent); box(x - .18, x + .18, 1.12, 1.16, z - .18, z + .18, c.frame);
    for (const [e, s] of [[z + .85, -1], [z - .85, 1]]) { box(x - .17, x + .17, .16, 1.45, e - .17, e + .17, c.frame); const f = x + s * .17, q = (m, n, h0, h1, u) => box(Math.min(f, f + s * .015), Math.max(f, f + s * .015), h0, h1, e + m, e + n, u); q(-.12, .12, 1.12, 1.36, c.screen); q(-.09, .09, .92, 1.06, c.lamp); q(-.1, .1, .74, .78, c.board); }
    cyl(x, .16, 2.3, b - .12, .035, .035, c.steel, 10); hang('Tap KTM / Ambil tiket', x, 2.3, b - .07, .2, 0, 'site1'); cyl(x, .16, 2.3, a + .12, .035, .035, c.steel, 10); hang('Tap KTM / Bayar tamu', x, 2.3, a + .07, .2, Math.PI, 'site1');
    line(-18, -15.7, 11.4, 11.6); line(-14.9, -13.1, 6.8, 7);
    // Pos jaga di pojok lahan, di samping palang
    const [m, n, p, q] = [-20.4, -18.5, 6.15, 7.35]; box(m, n, 0, .06, p, q, c.tile); box(m, n, .06, .95, p, p + .08, c.wall); box(m + .06, n - .06, .95, 1.95, p + .02, p + .05, c.pane); box(n - .08, n, .06, .95, p, q, c.wall); box(n - .06, n - .03, .95, 1.95, p, q, c.pane); box(m, n, 1.95, 2.25, p, p + .08, c.wall); box(n - .08, n, 1.95, 2.25, p, q, c.wall); box(m - .12, n + .12, 2.25, 2.33, p - .12, q + .1, c.accent); block(1, m, n, p, q);
    hang('Pos parkir', (m + n) / 2, 2.1, p - .03, .18, Math.PI, 'site1'); crowd.push({ x: -19.3, z: 6.8, yaw: 1.2, y: .06, stand: true, phase: '1' });
    // Gerbang masuk parkir sendiri di kiri tangga luar
    box(-18, -14.4, -.1, .032, 10.5, 28.4, road.drive); mark(-16.4, 23, 0); mark(-16.4, 15, 0);
    box(-13.7, -13.1, 0, .14, 22.6, 27.4, road.kerb); box(-13.65, -13.15, .1, .5, 22.7, 27.3, c.hedge); block(1, -13.7, -13.1, 22.6, 27.4);
    ironFence(-13.95, -8.75, 27.72); ironGate(-13.7, -10.1, 27.2);
    for (const e of [-18, -14.15]) { box(e - .2, e + .2, 0, 2.3, 27.45, 27.99, c.wall); box(e - .27, e + .27, 2.3, 2.42, 27.36, 28.08, c.accent); add(new THREE.SphereGeometry(.15, 14, 10), c.lamp, T(e, 2.56, 27.72)); }
    cyl(-13.4, 0, 2.2, 26.9, .035, .035, c.steel, 8); hang('Masuk parkir', -13.4, 2.2, 26.98, .3, 0, 'site1');
  });
  on('3', () => { // hanya tahap 1: di tahap 2 ujung depan ini jadi jalan penghubung
    cars(X1, -26.4, 0, 1, 1, 1); split(X1, -26.4, 0, 1); hang('Mobil / motor', X1 + .35, 1.9, -7, .34, Math.PI / 2, 'site3');
  });
  on('2', () => {
    box(X2, X1, -.1, .022, z0, z1, road.drive); box(X1 - .12, X1 + .12, 0, .16, -21.3, 1.9, road.kerb); block(1, X1 - .12, X1 + .12, -21.3, 1.9);
    rearMotors(-44.5, 17, -38, X2 + .15, X1); cars(-35.6, X1, 2, 10, -1, 3); cars(X2, -40.4, 0, 10, 1, 2);
    lane(-38); mark(-29, 5.6, Math.PI / 2); mark(-29, 3.2, -Math.PI / 2); hang('Parkir motor', -37.7, 2.42, -21.24, .34, 0, 'site2');
    for (const [x, z] of [[-39, 7.1], [X1, -9.7]]) lampPost(x, z);
    hang('Parkir tahap 2', -36.5, 1.9, 7.2, .34, Math.PI, 'site2');
  });
  // Yang dilepas saat jalur depan dipakai: taman kiri, pohonnya, dan pagar besi lama
  on('0', () => ironFence(-18.2, -8.75, 27.72));
}
