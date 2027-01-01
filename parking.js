// Perluasan parkir ke lahan di kiri jalur samping, dua tahap. Jalur samping tetap dua lajur; palang masuk dan keluar tetap di tempatnya.
// Fase: '0' = belum diperluas, '1' = tahap 1 ke atas, '2' = tahap 2, '3' = hanya tahap 1.
import { BAY_BUS, GATES, GATE_Z } from './bus.js';

/** Tepi kiri lahan per tahap; z0..z1 dari pagar belakang sampai ujung depan (meter). */
export const PARK = { x: [-18.2, -31, -45], z0: -27.8, z1: 7.5 };
/** Palang parkir, sama untuk semua fase: masuk di ujung jalur gerbang kiri, keluar setelah kolong tangga. x, z = tiang palang; yaw = arah palang (0 = +z); tap = mesin, di sisi kanan jalur tepat di sisi sopir. */
export const GATE = { in: { x: -14.32, z: 17.6, yaw: -Math.PI / 2, long: 3.55, tap: [-14.22, 20.1], face: -Math.PI / 2 }, out: { x: -9.75, z: 18.75, yaw: 2.42, long: 4.15, tap: [-11.25, 17.12], face: 2.5 } };
const BAY = 2.6, TOP = 7.2, bayZ = i => TOP - (i + .5) * BAY;            // 13 petak dari depan ke belakang
const OPEN = { front: [1.9, 7.3], back: [-25.45, -23.6] };                 // bukaan ke jalur samping: mobil keluar masuk di depan, yang belakang hanya selebar motor

/** Petak yang dipakai mobil simulasi: [tahap minimal, x lorong, x petak, z]. */
export const MOVING = [[2, -38, -42.4, bayZ(7)], [2, -38, -33.3, bayZ(5)], [2, -38, -42.4, bayZ(6)], [2, -38, -33.3, bayZ(3)], [1, -23.8, -28.7, bayZ(4)], [1, -23.8, -28.7, bayZ(6)]];
const BIKES = 7; // mulai petak ini, deret mobil di samping lorong dijadikan petak motor (3 motor per petak)
export const inLot = (x, z) => z > PARK.z0 && z < PARK.z1 && x < PARK.x[0] ? x > PARK.x[1] ? 1 : x > PARK.x[2] ? 2 : 0 : 0;

/** Jumlah petak di seluruh kampus per tahap perluasan. */
export const LOTS = [{ motor: 27, mobil: 12 }, { motor: 93, mobil: 19 }, { motor: 137, mobil: 33 }];

export const PARKING_ROOMS = [
  { id: 'palang', floor: 1, name: 'Palang masuk', desc: 'Mobil dan motor yang mau parkir masuk lewat gerbang kiri, tap kartu atau ambil tiket di sini, lalu lurus ke jalur samping. Dari gerbang ke palang ada 10 meter, jadi 2 mobil bisa antre di dalam pagar, dan di belakang palang masih ada ruang untuk mobil keluar yang berbelok ke kolong tangga. Palang keluar ada setelah kolong tangga, jadi kolong itu hanya dilewati kendaraan keluar. Tamu tanpa kartu atau uang elektronik membayar tunai ke petugas parkir di palang keluar. Pengantar masuk lewat gerbang tengah dan keluar lewat gerbang kanan tanpa kena palang.', rect: [-18.2, -14.2, 15.5, 22], spawn: [-15.4, 23.6], look: [-15.8, 17.5] },
  { id: 'parkir-1', floor: 1, phase: '1', name: 'Parkir tahap 1', desc: 'Tambahan 66 petak motor dan 7 petak mobil. Motor di satu deret beratap, di blok belakang, dan di ujung deret mobil. Jalur samping tetap dua lajur (± 6 m): masuk di sisi parkir, keluar di sisi gedung. Saat acara besar, satu lajurnya dipakai menjajarkan dua bus dan mobil lewat di lajur sebelahnya. Petak mobil serba guna: garis kecilnya membagi satu petak untuk 3 motor, jadi kalau motor membeludak muat 21 motor lagi. Mobil masuk dan keluar dari bukaan depan karena lorongnya cukup untuk putar balik; motor punya bukaan sendiri di belakang, yang ditutup setelah ada masjid.', rect: [-31, -18.2, -27.8, 7.5], spawn: [-22.6, 2.6], look: [-24, -12] },
  { id: 'parkir-2', floor: 1, phase: '2', name: 'Parkir tahap 2', desc: 'Tambahan 16 petak mobil dan 44 petak motor, sebagian besar beratap di belakang. Dua petak mobil di depan tahap 1 dibuka menjadi jalan penghubung.', rect: [-45, -31, -27.8, 7.5], spawn: [-37, 4.6], look: [-38, -12] },
];

/** Jalur di balik gerbang geser depan kiri: jalan masuk parkir sehari-hari, juga jalan masuk bus. */
PARKING_ROOMS.push({ id: 'bus', floor: 1, name: 'Gerbang masuk', desc: 'Gerbang geser dua daun selebar 5,7 m, terbuka selama kampus menerima parkir. Relnya di dalam pagar, jadi tidak memakai bahu jalan. Bus dan Elf tour juga masuk dari sini, mundur melewati palang yang diangkat, lalu parkir di jalur samping; mobil lewat di lajur sebelahnya. Untuk acara besar, bus ketiga berhenti di jalur ini, jadi mobil sementara masuk lewat gerbang tengah dan dicatat petugas.', rect: [-18.2, -12, 19, 27.6], spawn: [-13, 22.5], look: [-16, 26] });

/** Batas daerah halaman untuk gabungan tahap parkir dan STT. */
export function yardFor(YARD, park, stt, back, uni = null) { // uni = batas kiri lahan universitas
  if (uni !== null) return [...YARD.slice(0, 10), [1.8, back], [uni, back], [uni, YARD[0][1]]];
  const x = PARK.x[park], pts = stt ? [...YARD.slice(0, 10), [1.8, back], [-45, back], [-45, PARK.z0]] : YARD.slice(0, 14);
  pts.push([x, PARK.z0]); if (park) pts.push([x, PARK.z1], [-18.2, PARK.z1]); pts.push(YARD[15]);
  return pts.filter((p, i) => !i || Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) > .01);
}

export function buildParking({ at, raw, box, cyl, T, add, THREE, mat, c, road, rnd, block, hang, rampart, lampPost, car, motor, paints, ironFence, ironGate, crowd }) {
  const on = (p, fn) => at('site', p, () => raw(fn)), [X0, X1, X2] = PARK.x, { z0, z1 } = PARK, busy = MOVING.map(m => m[2].toFixed(1) + ',' + m[3]);
  // Pagar: tiap ruas hanya berdiri kalau menjadi batas lahan yang dimiliki (fase '4' dan '5' = batas dengan lahan dome)
  on('0', () => rampart([[X0, z0], [X0, z1]]));
  on('M', () => rampart([[X1, z1], [X0, z1]])); on('3', () => rampart([[X1, z0], [X1, z1]]));
  on('N', () => rampart([[X2, z0], [X2, z1], [X1, z1]])); // 'M' / 'N' = tahap 1 / 2 selama lahan universitas belum dibeli
  on('4', () => rampart([[X0, z0], [X1, z0]])); on('5', () => rampart([[X1, z0], [X2, z0]]));

  /** Pilar gerbang berlampu di garis pagar depan. */
  const pillar = e => { box(e - .2, e + .2, 0, 2.3, 27.45, 27.99, c.wall); box(e - .27, e + .27, 2.3, 2.42, 27.36, 28.08, c.accent); add(new THREE.SphereGeometry(.15, 14, 10), c.lamp, T(e, 2.56, 27.72)); };
  const line = (a, b, p, q) => box(a, b, .024, .038, p, q, road.line);
  /** Deret petak mobil dari indeks i0 sampai i1; face = arah buka petak (+1 ke +x). */
  const cars = (x0, x1, i0, i1, face, p0, bikes = 99) => {
    for (let i = i0; i <= i1 + 1; i++) line(x0, x1, TOP - i * BAY - .05, TOP - i * BAY + .05);
    for (let i = i0; i <= i1; i++) { const z = bayZ(i), k = face > 0 ? x0 + .3 : x1 - .5, x = (x0 + x1) / 2; box(k, k + .2, .02, .15, z - .8, z + .8, road.kerb);
      if (i >= bikes) { for (const j of [-1, 0, 1]) { const y = z + j * BAY / 3; if (j) line(x0, x1, y - j * BAY / 6 - .03, y - j * BAY / 6 + .03); if ((i * 3 + j + p0) % 5) motor(face > 0 ? x0 + 1.6 : x1 - 1.6, y, j ? 0 : Math.PI, paints[(i + j + 6) % 5]); } continue; }
      if (!busy.includes(x.toFixed(1) + ',' + z) && (i * 5 + p0) % 7 > 1) car(x, z, (i + p0) % 2 ? 0 : Math.PI, paints[(i * 2 + p0) % 5]); }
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
  const rearMotors = (x0, n, gap, only = null, mulai = 0) => { // only: nomor petak di deret belakang yang digambar di fase lain
    for (const [z, t] of [[-26.5, 0], [-22.6, 1]]) for (let i = mulai; i < n; i++) { if (only !== null && (only < 0 ? !t && i === ~only : t || i !== only)) continue; const x = x0 + i * .8; if (t && Math.abs(x - gap) < .75) continue; box(x - .4, x + .4, .024, .032, z - 1, z + 1, road.paver); for (const e of [-.4, .4]) box(x + e - .02, x + e + .02, .03, .04, z - 1, z + 1, road.line); if ((i + t * 2) % 6 !== 4) motor(x, z, i % 2 ? Math.PI / 2 : -Math.PI / 2, paints[(i * 3 + t + 1) % 5]); }
  };
  const rearRoof = (x0, n, r0, r1) => {
    for (let i = 0; i <= n; i += i + 4 > n && i < n ? n - i : 4) { const x = x0 - .4 + i * .8; post(x, -27.5, 3); post(x, -21.52, 2.6); }
    roof('z', -27.6, 3.05, -21.3, 2.65, r0, r1); // miring ke dalam supaya air hujan tidak jatuh ke lahan tetangga
  };
  /** Deret motor di tepi jalur samping, petak i0 sampai sebelum i1. */
  const sideMotors = (i0, i1) => { for (let i = i0; i < i1; i++) { const z = -.4 - i * .8; box(-21.1, -18.96, .03, .04, z - .42, z - .38, road.line); if (i % 5 !== 3 && i !== 12) motor(-20.05, z, i % 2 ? 0 : Math.PI, paints[(i * 3) % 5]); } };
  const pagarHijau = (a, b) => { box(-19.1, -18.7, 0, .6, a, b, c.hedge); block(1, -19.1, -18.7, a, b); };
  // Hilang selama masjid ada: semua atap motor (sudah terlindung pelat masjid), ujung belakang deret motor tahap 1 dan tiga petak di blok belakangnya, tiga petak mobil tahap 2, dan satu petak motor di tiang sudut
  on('T', () => { box(-21.4, -18.3, -.1, .03, -28, z0 + .3, c.path); }); // sudut belakang dipakai tangga masjid; motor lewat bukaan depan bersama mobil
  on('W', () => { pagarHijau(-27.6, OPEN.back[0]); sideMotors(25, 26); rearMotors(-30.5, 15, -23.8, null, 12); for (let i = 0; i < 6; i++) post(-18.92, -i * 4, 2.85); post(-18.92, -20.8, 2.85); roof('x', -21.4, 2.6, -18.92, 2.9, -20.95, .15); rearRoof(-30.5, 15, X1, -18.3); });
  on('X', () => { cars(X2 + .6, -40.4, 2, 4, 1, 2); rearMotors(-44.5, 17, -38, 0); rearRoof(-44.5, 17, X2 + .15, X1); });
  on('1', () => {
    box(X1, X0, -.1, .022, z0, z1, road.drive);
    // Satu deret motor beratap menghadap lorong mobil; jalur samping di belakangnya tetap dua lajur
    pagarHijau(OPEN.back[1], -21.1);
    box(-21.1, -18.96, .024, .034, -20.8, 0, road.paver); box(-18.96, -18.76, 0, .16, -20.8, 0, road.kerb); block(1, -18.96, -18.76, -20.8, 0);
    sideMotors(0, 25);
    for (const z of [-3, -14]) { mark(-17, z, 0); mark(-14.1, z, Math.PI); } for (let z = -20; z < 0; z += 2.4) line(-15.6, -15.5, z, z + 1.2); // lajur kiri: masuk di sisi parkir, keluar di sisi gedung
    // Deret mobil serba guna di sisi kiri; mobil putar balik di lorong lalu keluar lewat bukaan depan lagi
    cars(X1, -26.4, 2, 10, 1, 1, BIKES); split(X1, -26.4, 2, BIKES - 1); rearMotors(-30.5, 12, -23.8);
    lane(-23.8); mark(-20.2, 5.8, Math.PI / 2); mark(-20.2, 3.4, -Math.PI / 2);
    lampPost(-26, 7);
    hang('Parkir motor', -23.7, 2.42, -21.24, .34, 0, 'site1');
    hang('Parkir tahap 1', -28.6, 1.9, 7.2, .34, Math.PI, 'site1');
    // Penyeberangan dari lahan parkir ke jalur jalan kaki di sisi gedung, menuju ramp dan lobi
    box(-13, -12.05, 0, .06, 4.4, 12.6, c.path); for (const z of [6.6, 7.8]) { cyl(-12.9, 0, .8, z, .05, .05, c.accent, 10); block(1, -12.95, -12.85, z - .05, z + .05); }
    mark(-14.15, 3.2, Math.PI);
  });
  on('i', () => { // setelah ada selasar universitas, penyeberangannya pindah ke ujung selasar
    for (let x = -17.9; x < -13.1; x += .5) box(x - .14, x + .14, .04, .06, 4.7, 6.1, road.line);
    cyl(-12.9, 0, .8, 9, .05, .05, c.accent, 10); block(1, -12.95, -12.85, 8.95, 9.05);
    mark(-16.75, 10.4, 0); for (let z = 6.4; z < 11; z += 1.2) line(-15.45, -15.35, z, z + .6);
  });
  on('3', () => { // hanya tahap 1: di tahap 2 ujung depan ini jadi jalan penghubung
    cars(X1, -26.4, 0, 1, 1, 1); split(X1, -26.4, 0, 1); hang('Mobil / motor', X1 + .35, 1.9, -7, .34, Math.PI / 2, 'site3');
  });
  on('2', () => {
    box(X2, X1, -.1, .022, z0, z1, road.drive); box(X1 - .12, X1 + .12, 0, .16, -21.3, 1.9, road.kerb); block(1, X1 - .12, X1 + .12, -21.3, 1.9);
    rearMotors(-44.5, 17, -38, ~0); cars(-35.6, X1, 2, 10, -1, 3, BIKES); cars(X2 + .6, -40.4, 5, 10, 1, 2);
    lane(-38); mark(-29, 5.6, Math.PI / 2); mark(-29, 3.2, -Math.PI / 2); hang('Parkir motor', -37.7, 2.42, -21.24, .34, 0, 'site2');
    for (const [x, z] of [[-39, 7.1], [X1, -9.7]]) lampPost(x, z);
    hang('Parkir tahap 2', -36.5, 1.9, 7.2, .34, Math.PI, 'site2');
  });
  on('N', () => cars(X2 + .6, -40.4, 0, 1, 1, 2)); // di tahap universitas dua petak ini jadi jalan tembus ke parkir depan dan belakang
  // Jalur masuk di balik gerbang geser depan kiri
  on('d', () => {
    const { x0, x1 } = BAY_BUS;
    box(x0, x1, -.1, .02, 10.8, 19.4, c.lawn); box(x0, -14.05, -.1, .03, 10.8, 19.4, road.drive); box(x0, x1, -.1, .03, 19.4, 28.4, road.drive); box(x1 - .1, x1, .03, .045, 21, 27.4, road.line);
    pillar(x0); pillar(x1 + .2); ironFence(x1 + .4, -8.75, 27.72); mark(-15.7, 24.6, 0); mark(-16.2, 14.6, 0);
    // Gerbang tengah dan kanan juga geser; rel di dalam pagar, daunnya digambar di life.js karena bergerak
    for (const g of GATES) box(g.from[0] - .05, g.to + g.w, .02, .05, GATE_Z - .13, GATE_Z + .04, c.steel);
    for (const [x, text] of [[-10.3, 'Masuk parkir & bus'], [-3.15, 'Antar jemput'], [6.3, 'Keluar']]) hang(text, x, 2.24, 27.84, .24, 0, 'sited');
  });
}
