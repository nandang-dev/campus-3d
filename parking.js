// Perluasan parkir ke lahan di kiri jalur samping, dua tahap. Saat aktif, palang pindah ke depan jalur dan mobil masuk lewat gerbang baru di kiri tangga luar.
// Fase: '0' = belum diperluas, '1' = tahap 1 ke atas, '2' = tahap 2, '3' = hanya tahap 1.

/** Tepi kiri lahan per tahap; z0..z1 dari pagar belakang sampai ujung depan (meter). */
export const PARK = { x: [-18.2, -31, -45], z0: -27.8, z1: 7.5 };
/** Palang di depan jalur samping: pulau mesin di antara lajur masuk (kiri) dan keluar. */
export const GATE = { x: -15.3, z: 9.2, z0: 7.9, z1: 10.5 };
const BAY = 2.6, TOP = 7.2, bayZ = i => TOP - (i + .5) * BAY;            // 13 petak dari depan ke belakang
const OPEN = { front: [1.9, 6], back: [-26.6, -21.6] };                  // dua bukaan ke jalur samping: masuk di depan, keluar di belakang

/** Petak yang dipakai mobil simulasi: [tahap minimal, x lorong, x petak, z]. */
export const MOVING = [[2, -38, -42.7, bayZ(4)], [2, -38, -33.3, bayZ(8)], [2, -38, -42.7, bayZ(9)], [2, -38, -33.3, bayZ(3)]];
export const inLot = (x, z) => z > PARK.z0 && z < PARK.z1 && x < PARK.x[0] ? x > PARK.x[1] ? 1 : x > PARK.x[2] ? 2 : 0 : 0;

export const PARKING_ROOMS = [
  { id: 'palang', floor: 1, phase: '0', name: 'Palang parkir', desc: 'Mahasiswa, dosen, dan pedagang tinggal tap kartu. Tamu mengambil tiket saat masuk dan membayar di mesin saat keluar. Letaknya di belakang, jadi antrean tidak sampai ke jalan raya dan mobil yang hanya menurunkan penumpang tidak kena palang.', rect: [-12.3, -1.8, -27.6, -22.2], spawn: [-2.6, -24.2], look: [-7, -24.9] },
  { id: 'palang-depan', floor: 1, phase: '1', name: 'Palang parkir', desc: 'Pindah ke depan jalur samping supaya semua lahan parkir ada di dalamnya. Mobil parkir masuk lewat gerbang sendiri di kiri tangga; pengantar tetap lewat gerbang utama dan tidak kena palang.', rect: [-18.2, -12.4, 7.6, 11], spawn: [-12.6, 6.6], look: [-15.3, 9.2] },
  { id: 'parkir-1', floor: 1, phase: '1', name: 'Parkir tahap 1', desc: 'Tambahan 66 petak motor dan 4 petak mobil: satu deret motor di sisi jalur dan satu blok dua deret miring di seberangnya. Masuk dari bukaan depan, keluar dari bukaan belakang.', rect: [-31, -18.2, -27.8, 7.5], spawn: [-22.6, 2.6], look: [-24, -12] },
  { id: 'parkir-2', floor: 1, phase: '2', name: 'Parkir tahap 2', desc: 'Tambahan 22 petak mobil. Empat petak mobil di tahap 1 dibuka menjadi jalan penghubung, jadi bersihnya bertambah 18.', rect: [-45, -31, -27.8, 7.5], spawn: [-37, 4.6], look: [-38, -12] },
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
  const mark = (x, z, ry) => { const s = new THREE.Shape([[-.12, -1], [.12, -1], [.12, .2], [.4, .2], [0, 1], [-.4, .2], [-.12, .2]].map(q => new THREE.Vector2(...q))), g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2); add(g, road.line, T(x, .045, z, ry)); }; // ry 0 = ke belakang (-z)

  on('1', () => {
    box(X1, X0, -.1, .022, z0, z1, road.drive);
    // Deret motor membelakangi jalur samping, dibatasi pagar tanaman
    box(-18.75, -18.25, 0, .6, OPEN.back[1] + .1, OPEN.front[0] - .1, c.hedge); block(1, -18.75, -18.25, OPEN.back[1] + .1, OPEN.front[0] - .1);
    box(-21.2, -18.75, .02, .03, -21.4, 1.4, road.paver);
    for (let i = 0; i < 28; i++) { const z = 1 - i * .8; box(-21.1, -18.9, .03, .04, z - .42, z - .38, road.line); if (i % 5 !== 3 && i !== 12) motor(-20, z, i % 2 ? 0 : Math.PI, paints[(i * 3) % 5]); }
    // Blok motor: dua deret miring 45 derajat dengan lorong 1,2 m di tengahnya, celah masuk di tengah deret depan
    { const a = TOP - 2 * BAY, b = TOP - 11 * BAY, n = Math.floor((a - b - .6) / 1.13); box(X1 + .15, -26.4, .02, .03, b, a, road.paver);
      for (let i = 0; i < n; i++) for (const [x, t] of [[-27.3, 0], [-30.05, 1]]) { if (!t && Math.abs(i - (n - 1) / 2) < .8) continue; const z = a - .85 - i * 1.13; if ((i * 7 + t * 3) % 6 !== 2) motor(x, z, Math.PI / 4 + t * Math.PI / 2, paints[(i * 3 + t) % 5]); box(x - .85, x + .85, .03, .04, z + .545, z + .585, road.line); } }
    for (const z of [-3, -14]) mark(-23.8, z, 0); mark(-19.8, 4, Math.PI / 2); mark(-19.8, -24.3, -Math.PI / 2);
    for (const [x, z] of [[-26, 7], [-18.55, -9.5], [-26, -27.3], [-18, -27.3]]) lampPost(x, z);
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
  on('3', () => { cars(X1, -26.4, 0, 1, 1, 1); cars(X1, -26.4, 11, 12, 1, 1); });   // petak ujung, jadi jalan penghubung di tahap 2
  on('2', () => {
    box(X2, X1, -.1, .022, z0, z1, road.drive); box(X1 - .12, X1 + .12, 0, .16, -21.3, 1.9, road.kerb); block(1, X1 - .12, X1 + .12, -21.3, 1.9);
    cars(-35.6, X1, 2, 10, -1, 3); cars(X2, -40.4, 0, 12, 1, 2);
    for (const z of [-3, -14]) mark(-38, z, 0); mark(-29, 4.6, Math.PI / 2); mark(-29, -24, -Math.PI / 2);
    for (const [x, z] of [[-39, 7.1], [X1, -9.7], [-39, -27.3]]) lampPost(x, z);
    hang('Parkir tahap 2', -36.5, 1.9, 7.2, .34, Math.PI, 'site2');
  });
  // Yang dilepas saat jalur depan dipakai: taman kiri, pohonnya, dan pagar besi lama
  on('0', () => ironFence(-18.2, -8.75, 27.72));
}
