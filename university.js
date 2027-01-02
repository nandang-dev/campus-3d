// Tahap universitas: lahan di kiri parkiran sampai tepi jalan dan sejajar belakang dome, berisi gedung kembar dan perluasan parkir.
// Fase: 'U' = lahan universitas dibeli, 'V' = belum, 'P' / 'Q' = gerbang dibuka / ditutup.
import { PLOT } from './expansion.js';
import { PARK } from './parking.js';
import { POHON_UKM, UKM_ROOMS, buildUkm, limas } from './ukm.js';
import { TOILET, TOILET_ROOMS, buildToilet } from './toilet.js';
import { BUS_KAMPUS, GATES, GATE_Z, TOUR_UNI } from './bus.js';

/** x = batas kiri lahan; dx = jarak geser gedung kembar dari gedung utama; front = garis pagar depan (meter). */
export const UNI = { x: -92, dx: -65, front: 27.72 };
/** Jalan masuk dua arah di kiri parkiran, dari jalan raya sampai parkir belakang. */
const ROAD = { x0: -51, x1: -45 };
/** Parkir belakang: dua deret mobil mengapit lorong, lalu tiga blok motor beratap di ujung belakang (tepi depan tiap blok). MOTOR = petak mobil yang dijadikan jalur motor: masuk di kanan, keluar di kiri; m0..m1 = deret motor di antaranya. Di kanannya, c1 sampai tepi jalan, tempat menyimpan bus kampus. */
const BACK = { x0: -91, x1: -52, m0: -88.4, m1: -57.2, c1: -54.5, cars: [-48.9, -38.1], motors: [-61.7, -55.6, -49.5] }, MOTOR = [0, 13];
const FRONT = { x0: -44.2, x1: -19.2, z: 18.7, aisle: [12.7, 18.7] };
const BAY = 2.6, DEPTH = 4.8;
/** Selasar pejalan kaki di depan masjid, dari jalan Gedung 2 sampai jalur samping Gedung 1. meja = penyeberangan yang ditinggikan [x0, x1, z0, z1]: ujung kiri, ujung kanan, dan depan dome. */
export const SELASAR = { x0: -45, x1: -18.2, z0: 7.5, z1: 12.5, meja: [[-51, -45, 10.05, 12.4], [-18.1, -13, 8.3, 10.7], [-51, -45, -30.1, -27.95]] };
/** Jalur orang yang berjalan di lahan universitas: titik dan sambungannya, dipakai life.js. */
export const JALAN_KAKI = {
  pts: { ja: [-12.2, 7.6], jb: [-12.2, 9.5], jc: [-18.6, 9.5], jd: [-20.5, 11.1], je: [-25.4, 11.1], jf: [-31.7, 11.1], jg: [-38, 11.1], jh: [-43.4, 11.1], ji: [-51.9, 11.2], jk: [-51.9, -8], jl: [-51.9, -29], jm: [-43.5, -29], jn: [-33, -29], jo: [-43.4, 8.4], jp: [-31.7, 9], jq: [-51.9, 15.6], jr: [-24, -29], js: [-17.4, -29], jt: [-6.2, -29] },
  chains: ['ja jb jc jd je jf jg jh ji jk jl jm jn jr js jt', 'jh jo', 'jf jp', 'ji jq'],
  rest: ['ja', 'jo', 'jp', 'jq', 'jk', 'jn', 'js', 'je', 'jg'],
};
/** Portal parkir di ujung jalur lobi Gedung 2, satu arah masuk. x, z = tiang palang; bentuknya sama dengan GATE di parking.js. */
export const PORTAL = { x: -52.6, z: 21.75, yaw: Math.PI, long: 4.2, tap: [-53.45, 22.05] };
/** Jalur lobi: dari gerbang masuk, lewat depan lobi, sampai portal. */
const LOBBY = { z0: 17.4, z1: 21.7 };
/** Petak parkir depan yang dikosongkan untuk mobil simulasi: nomor petak dan titik tengahnya. */
const KEEP = [4, 7];
export const UNI_BAYS = KEEP.map(i => [-44.2 + (i + .5) * BAY, FRONT.z + DEPTH / 2]);
const count = (a, b, w) => Math.floor((b - a) / w + 1e-6);

/** Nomor petak di kedua deret parkir belakang yang dikosongkan untuk jalan kaki dari parkir motor ke food court. */
const WALKWAY = 12, MUAT = 1; // MUAT = petak di depan pintu teralis gudang, untuk bongkar muat
const BACK_CARS = count(BACK.x0, BACK.x1, BAY) + count(BACK.x0, BACK.c1, BAY) - 3 - MOTOR.length;
/** Petak parkir tambahan, dihitung dari ukuran yang sama dengan gambarnya. */
export const UNI_LOTS = { motor: BACK.motors.length * 2 * count(BACK.m0, BACK.m1, .8), mobil: BACK_CARS + count(FRONT.x0, FRONT.x1, BAY) - 2 }; // dua petak Parkir 2 jadi jalan tembus
/** Perluasan food court Gedung 2 sampai parkir belakang. gate = lorong lurus dari parkiran ke plaza. */
const COURT = { x0: -85, x1: -52.2, z0: -33, z1: -22.5, gate: [-60.4, -58.4] };
/** Gudang Gedung 2 di ujung kiri food court. pintu = rolling door ke food court (z0..z1), teralis = pintu teralis ke parkir belakang (x0..x1). */
const GUDANG = { x0: -90.9, x1: -85.3, z0: -32.7, z1: -28.2, pintu: [-30.7, -28.7], teralis: [-88.3, -86] };
const MENU = ['Bakso', 'Ayam Geprek', 'Pecel Lele', 'Nasi Goreng', 'Sate Padang', 'Gado-gado', 'Batagor', 'Siomay', 'Martabak', 'Dimsum', 'Jus Buah', 'Kopi & Teh', 'Kue Basah'];
const COURT_TREES = [3, 8]; // sela di deret gerobak kiri untuk pohon
const COURT_CARTS = [...[0, 1, 2].map(i => -53.3 - i * 1.85), ...Array.from({ length: 12 }, (_, i) => i).filter(i => !COURT_TREES.includes(i)).map(i => -61.5 - i * 1.9)];
const COURT_TABLES = [...[0, 1, 2].map(i => -53.2 - i * 1.95), ...Array.from({ length: 12 }, (_, i) => -61.7 - i * 1.95)].flatMap(x => [[x, -28.2], [x, -25.4]]);
/** Tempat duduk tambahan: enam per meja panjang, tiga per bangku gerobak. */
export const COURT_SEATS = COURT_TABLES.length * 6 + COURT_CARTS.length * 3;
export const inUni = (x, z) => z > PLOT.back && z < UNI.front && x > UNI.x && (x < PLOT.x || (x < PARK.x[0] && z > PARK.z1));

export const UNI_ROOMS = [
  { id: 'gedung-2', floor: 1, phase: 'U', twin: true, name: 'Gedung 2', desc: 'Gedung kembar dengan susunan ruang dan jumlah lantai yang sama dengan gedung utama. Semua ruangnya bisa dimasuki dalam mode jalan, lewat lobi atau tangga luar.', rect: [UNI.dx - 12, UNI.dx + 12, -12, 12], spawn: [UNI.dx, 20], look: [UNI.dx, 0] },
  { id: 'parkir-depan', floor: 1, phase: 'U', name: 'Parkir depan', desc: `Parkir tamu di tepi jalan raya, ${count(FRONT.x0, FRONT.x1, BAY)} petak mobil menghadap selasar pejalan kaki. Masuknya lurus dari lobi Gedung 2 lewat portal, atau tembus dari Parkir tahap 2.`, rect: [-45, -18.2, 12.5, 27.5], spawn: [-43, 15.7], look: [-25, 15.7] },
  { id: 'selasar', floor: 1, phase: 'U', name: 'Selasar tengah', desc: 'Jalur pejalan kaki selebar hampir 5 meter yang menghubungkan Gedung 1 dan Gedung 2, sekaligus halaman depan masjid. Ada atap peneduh, pohon, bangku, dan lampu. Di kedua ujungnya penyeberangan ditinggikan supaya kendaraan melambat. Penyeberangan yang sama ada di belakang, menuju dome.', rect: [-45, -18.2, 7.5, 12.5], spawn: [-44, 11.1], look: [-25, 11.1] },
  { id: 'parkir-belakang', floor: 1, phase: 'U', name: 'Parkir belakang', desc: `Parkir di belakang Gedung 2, sejajar dengan dome: ${BACK_CARS} petak mobil dan ${UNI_LOTS.motor} petak motor beratap. Motor masuk lewat petak paling kanan dan keluar lewat petak paling kiri. Di ujung jalan ada tempat menyimpan dua bus milik universitas. Masuknya lewat portal Gedung 2 atau tembus dari Parkir tahap 2; keluarnya lewat palang keluar Gedung 1.`, rect: [UNI.x, -45, PLOT.back, -33], spawn: [-47, -41], look: [-70, -44] },
  { id: 'lobi-2', floor: 1, phase: 'U', name: 'Jalur lobi Gedung 2', desc: 'Polanya sama dengan Gedung 1: masuk dari gerbang kiri, turunkan penumpang di depan lobi, lalu belok kanan untuk keluar tanpa kena palang. Yang mau parkir jalan lurus ke portal. Gerbang tengah khusus pejalan kaki. Seperti di Gedung 1, ada kafe outdoor di kanan lobi dan ramp kursi roda di kirinya.', rect: [UNI.dx - 8.6, -51, 17.4, 27.5], spawn: [UNI.dx, 24], look: [UNI.dx, 10] },
  { id: 'gerbang-tour', floor: 1, phase: 'U', name: 'Gerbang tour', desc: 'Khusus bus tour dan bus kampus. Gerbang ini tertutup sehari-hari dan hanya terbuka selama bus masuk atau keluar. Bus tour mundur masuk lalu parkir berjajar di tepi kiri jalan, misalnya 5 Elf atau 3 bus besar. Bus kampus lewat di sebelahnya menuju tempat simpannya di ujung belakang.', rect: [-51, -45, 19, 27.6], spawn: [-46, 20], look: [-48, 27] },
  { id: 'foodcourt-2', floor: 1, phase: 'U', name: 'Food court Gedung 2', desc: `Food court utama universitas untuk pedagang warga sekitar, buka 08.00-21.00. Ada ${10 + COURT_CARTS.length} gerobak bertenda dan ${72 + COURT_SEATS} tempat duduk, dari plaza belakang gedung sampai parkir belakang.`, rect: [COURT.x0, COURT.x1, COURT.z0, -12.4], spawn: [UNI.dx + 5.6, -14.3], look: [UNI.dx + 5.6, -20] },
  { id: 'gudang-uni', floor: 1, phase: 'U', name: 'Gudang Gedung 2', desc: 'Di ujung kiri food court, khusus barang milik kampus: meja lipat, kursi cadangan, dan alat kebersihan. Pintu lebarnya langsung ke food court, tempat paling ramai. Di belakangnya ada pintu teralis ke parkiran, dengan satu petak khusus bongkar muat.', rect: [GUDANG.x0, GUDANG.x1, GUDANG.z0, GUDANG.z1], spawn: [-86.6, -29.6], look: [-89.5, -31.4] },
  ...TOILET_ROOMS, ...UKM_ROOMS,
  { id: 'taman-tengah', floor: 1, phase: 'U', name: 'Taman samping', desc: 'Jalan dan rumput di antara toilet, food court, dan ruang UKM.', rect: [UNI.x, COURT.x0, GUDANG.z1, -18.2], spawn: [-85.8, -19.4], look: [-85.8, -27] },
];

export function buildUniversity({ at, raw, box, cyl, add, T, THREE, mat, c, road, rnd, block, hang, rampart, lampPost, car, motor, paints, ironFence, tree, crowd, court, loft, column, arch, balustrade }) {
  const on = (p, fn) => at('site', p, () => raw(fn)), { x0: r0, x1: r1 } = ROAD;
  const line = (a, b, p, q) => box(a, b, .034, .046, p, q, road.line);
  const mark = (x, z, ry) => { const s = new THREE.Shape([[-.12, -1], [.12, -1], [.12, .2], [.4, .2], [0, 1], [-.4, .2], [-.12, .2]].map(q => new THREE.Vector2(...q))), g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2); add(g, road.line, T(x, .05, z, ry)); }; // ry 0 = ke belakang (-z)
  /** Deret petak mobil sepanjang sumbu x, tepi belakangnya z. */
  const cars = (x0, x1, z, full, skip = []) => {
    const n = count(x0, x1, BAY);
    for (let i = 0; i <= n; i++) line(x0 + i * BAY - .05, x0 + i * BAY + .05, z, z + DEPTH);
    for (let i = 0; i < n; i++) if (rnd() < full && !skip.includes(i)) car(x0 + (i + .5) * BAY, z + DEPTH / 2, rnd() < .5 ? Math.PI / 2 : -Math.PI / 2, paints[Math.floor(rnd() * 5)]);
  };
  /** Blok motor beratap: dua deret mengapit lorong 1,9 m. */
  const motors = front => {
    const { m0: x0, m1: x1 } = BACK, n = count(x0, x1, .8), rows = [front - 1, front - 4.9];
    for (const z of rows) { box(x0, x1, .024, .032, z - 1, z + 1, road.paver); for (let i = 0; i <= n; i++) line(x0 + i * .8 - .02, x0 + i * .8 + .02, z - 1, z + 1); for (let i = 0; i < n; i++) if (rnd() < .6) motor(x0 + (i + .5) * .8, z, z === rows[0] ? Math.PI / 2 : -Math.PI / 2, paints[Math.floor(rnd() * 5)]); }
    for (const z of [front - .15, front - 5.75]) for (let x = x0 + .1; x <= x1; x += 4.8) { cyl(x, 0, 2.6, z, .05, .05, c.steel, 8); block(1, x - .05, x + .05, z - .05, z + .05); }
    box(x0 - .2, x1, 2.6, 2.66, front - 6, front + .1, c.accent); for (let x = x0; x < x1; x += 1) box(x, x + .04, 2.66, 2.69, front - 6, front + .1, c.accent);
    for (let x = x0 + 5; x < x1; x += 9.6) box(x, x + 3, 2.53, 2.57, front - 3, front - 2.9, c.lamp);
  };
  const lawn = (a, b, p, q) => box(a, b, -.1, .02, p, q, c.lawn), pave = (a, b, p, q, m = road.paver) => box(a, b, -.1, .03, p, q, m);

  /** Penyeberangan yang ditinggikan: kendaraan melewatinya seperti polisi tidur. Garisnya sejajar arah kendaraan. */
  const meja = ([a, b, p, q]) => {
    box(a, b, -.1, .07, p + .3, q - .3, road.paver); for (const [e, s] of [[p, 1], [q, -1]]) box(a, b, -.1, .05, Math.min(e, e + s * .3), Math.max(e, e + s * .3), road.kerb);
    for (let x = a + .25; x < b - .3; x += .6) box(x, x + .34, .07, .08, p + .35, q - .35, road.line);
  };
  /** Selasar di depan masjid: perkerasan, atap peneduh di dua sisi dengan tengah terbuka menghadap masjid, bangku, pohon, dan patok pembatas parkiran. */
  const selasar = () => {
    const { x0, x1, z0, z1 } = SELASAR; SELASAR.meja.forEach(meja);
    pave(x0, x1 + .2, z0, z1, c.path); box(x0, x1 - .4, 0, .14, z1, z1 + .15, road.kerb); pave(-45, -44, -30, -27.95); // sambungan ke jalan kaki dome
    for (let x = x0 + .7; x < x1 - .6; x += 1.7) { cyl(x, 0, .8, z1 - .15, .05, .05, c.accent, 10); cyl(x, .68, .74, z1 - .15, .056, .056, c.lamp, 10); block(1, x - .05, x + .05, z1 - .2, z1 - .1); }
    for (const [a, b] of [[-41.9, -35.9], [-27.5, -21.5]]) { // atap peneduh
      box(a, b, 2.72, 2.8, 9.9, 12.3, c.accent); box(a + .05, b - .05, 2.62, 2.72, 11.95, 12.1, c.steel); box(a + .6, b - .6, 2.69, 2.715, 11, 11.12, c.lamp);
      for (const x of [a + .4, (a + b) / 2, b - .4]) { cyl(x, 0, 2.65, 12.02, .06, .06, c.steel, 10); box(x - .03, x + .03, 2.62, 2.72, 9.95, 12, c.steel); block(1, x - .06, x + .06, 11.96, 12.08); }
    }
    for (const x of [-35.2, -28.2]) { box(x - .7, x + .7, 0, .42, 8, 9.4, c.wall); box(x - .6, x + .6, .42, .44, 8.1, 9.3, mat.soil); block(1, x - .7, x + .7, 8, 9.4); tree(x, 8.8, 2.9, 1, mat.leaf); }
    let n = 0; for (const x of [-40.6, -37.9, -25.5, -22.8]) { // bangku membelakangi masjid
      box(x - .9, x + .9, .4, .46, 8.1, 8.55, c.oak); for (const e of [-.75, .7]) box(x + e, x + e + .05, .02, .4, 8.15, 8.5, c.dark); block(1, x - .9, x + .9, 8.1, 8.55);
      for (const e of [-.5, .45]) crowd.push({ f: 1, x: x + e, z: 8.33, y: .03, yaw: 0, court: false, extra: n++ % 3 === 2, phase: 'U' });
    }
    for (const x of [-33.4, -30]) lampPost(x, 12);
    for (let z = 2.1; z < 7.1; z += .6) box(-44.3, -42.5, .034, .048, z, z + .34, road.line); // dari selasar ke tangga masjid
  };

  // Pagar dan gerbang
  on('U', () => {
    rampart([[PLOT.x, PLOT.back], [UNI.x, PLOT.back], [UNI.x, UNI.front]]);
    // Empat bukaan dari kiri: kendaraan masuk, pejalan kaki, kendaraan keluar, dan bus tour
    const d = UNI.dx, open = [[d - 8.75, d - 4.35], [d - 1.55, d + 1.55], [d + 8.4, d + 12.45], [r0, r1]]; let from = UNI.x;
    for (const [a, b] of open) { ironFence(from, a, UNI.front); from = b; for (const x of [a, b]) { box(x - .2, x + .2, 0, 2.3, 27.45, 27.99, c.wall); box(x - .27, x + .27, 2.3, 2.42, 27.36, 28.08, c.accent); add(new THREE.SphereGeometry(.15, 14, 10), c.lamp, T(x, 2.56, UNI.front)); } }
    ironFence(from, PARK.x[0], UNI.front);
    for (const g of GATES.slice(1)) box(d + Math.min(g.from[0], g.to) - .05, d + Math.max(g.from.at(-1), g.to) + g.w, .02, .05, GATE_Z - .13, GATE_Z + .04, c.steel); // rel; daun gerbangnya di life.js
    for (const [x, text] of [[d - 11, 'Antar jemput & parkir'], [d + 6.3, 'Keluar'], [r1 + 2, 'Khusus bus']]) hang(text, x, 2.24, 27.84, .24, 0, 'siteU');
  });
  on('Q', () => { for (const [a, b] of [[-8.7, -4.3], [-1.5, 1.5], [8.4, 12]]) block(1, UNI.dx + a, UNI.dx + b, 27.1, 27.5); });

  on('U', () => {
    // Alas lahan, jalan masuk, dan sawah di luar batas baru
    lawn(UNI.x, r0, PLOT.back, UNI.front); lawn(PARK.x[2], PARK.x[0], PARK.z1, UNI.front);
    box(-190, 190, -.43, -.13, -190, 98, mat.soil); box(-190, -98, -.33, -.03, 28, 36, mat.asphalt);
    box(r0, r1, -.1, .034, PLOT.back + .1, 28.4, road.drive);
    box(r0 + .1, r1, .02, .05, GATE_Z - .13, GATE_Z + .04, c.steel); // rel gerbang tour, daunnya digambar di life.js
    for (let z = -44; z < 11; z += 2.4) box(-48.05, -47.95, .035, .046, z, z + 1.2, road.line);
    for (const z of [10, -8, -24, -36]) { mark(-49.5, z, 0); mark(-46.5, z, Math.PI); }
    // Parkir depan di lahan tepi jalan
    const [a, b] = FRONT.aisle; box(PARK.x[2], PARK.x[0] - .4, -.1, .03, SELASAR.z1, FRONT.z + DEPTH + .2, road.drive);
    cars(FRONT.x0, FRONT.x1, FRONT.z, .55, KEEP); selasar();
    for (const x of [-40, -28]) { mark(x, a + 1.5, -Math.PI / 2); mark(x, b - 1.5, Math.PI / 2); }
    box(PARK.x[0] - .4, PARK.x[0] - .05, 0, .8, SELASAR.meja[1][3], UNI.front - .3, c.hedge); block(1, PARK.x[0] - .4, PARK.x[0], SELASAR.meja[1][3], UNI.front); // mulai setelah ujung selasar
    box(-45, -18.6, 0, .8, 24.1, 24.5, c.hedge); block(1, -45, -18.6, 24.1, 24.5);
    box(-42.15, PARK.x[0] - .2, 0, .16, PARK.z1 - .1, PARK.z1 + .1, road.kerb); box(-45.1, -44.9, 0, .16, PARK.z0, 2, road.kerb); mark(-40.6, 5.8, Math.PI / 2); mark(-40.6, 3.2, -Math.PI / 2); // jalan tembus dari Parkir tahap 2
    for (const x of [-40, -32, -24]) tree(x, 25.9, 2.6, 1.5, mat.leaf);
    for (const x of [-38, -25]) lampPost(x, 24.9);
    // Halaman depan dan jalan keliling Gedung 2
    const d = UNI.dx, { z0: l0, z1: l1 } = LOBBY, strip = (a, b, p, q) => box(a, b, -.1, .034, p, q, road.drive);
    pave(d - 14, d + 3.48, 11.5, l0); pave(d + 11.97, r0, 11.5, l0); pave(d - 14, d - 8.6, l0, 23.9); pave(d - 1.55, d + 1.55, l1, 28.4); pave(d + 12.2, r0, -24, 11.5); pave(d - 4.4, d - 1.55, 22.7, 24.1);
    strip(d - 8.6, r0, l0, l1); strip(d - 8.6, d - 4.45, l1, 28.4); strip(d + 8.5, d + 12.35, l1, 28.4);
    for (let z = l0 + .3; z < l1; z += .55) box(d - 1.4, d + 1.4, .036, .05, z, z + .3, road.line); // penyeberangan ke lobi
    for (let x = d - 8.4; x < d - 4.6; x += .55) box(x, x + .3, .036, .05, 22.7, 24.1, road.line); // penyeberangan ke tangga luar
    mark(d - 6.5, 25.9, 0); mark(d + 4.5, 19.5, -Math.PI / 2); mark(d + 10.2, 24.4, Math.PI); mark(-50, 18.8, -Math.PI / 2);
    // Portal parkir: tiang palang, mesin tiket di sisi kanan sopir, dan pagar tanaman supaya tidak bisa dipintas
    const { x: px, z: pz, tap: [tx, tz] } = PORTAL;
    box(px - .14, px + .14, 0, 1.15, pz - .02, pz + .3, c.accent); block(1, px - .2, px + .2, pz, pz + .35);
    box(tx - .25, tx + .25, 0, .12, tz - .1, tz + .4, road.kerb); box(tx - .17, tx + .17, .12, 1.35, tz, tz + .3, c.dark); box(tx - .12, tx + .12, .95, 1.22, tz - .02, tz, c.screen); block(1, tx - .25, tx + .25, tz - .1, tz + .4);
    for (const [x, p, q] of [[r0 - .5, 12.6, l0 - .1], [r0 - 1.35, 22.3, 27.2]]) { box(x, x + .4, 0, .8, p, q, c.hedge); block(1, x, x + .4, p, q); } // yang dekat gerbang mundur sedikit: moncong bus kampus berayun di sini
    hang('Masuk parkir', px, 2.5, pz + .15, .3, -Math.PI / 2, 'siteU'); cyl(px, 1.15, 2.4, pz + .15, .04, .04, c.steel, 8);
    for (const [x, z] of [...POHON_UKM, [-89.3, -20.2]]) tree(x, z, 3, 1.8, mat.leaf);
    // penghalang badan gedung, tangga, dan ramp disalin dari Gedung 1 di building.js
    // Plaza belakang dan taman samping
    pave(d - 4.4, d + 12.2, -22.5, -11.8, c.path);
    for (let i = 0; i < 18; i++) rnd(); // bekas pohon yang tempatnya dipakai gudang; urutan acak benda lain tidak ikut berubah
    lampPost(-87, -20.3);
    // Parkir belakang
    box(UNI.x + .2, r0, -.1, .022, PLOT.back + .1, -33.1, road.drive);
    cars(BACK.x0, BACK.c1, BACK.cars[0], .55, [...MOTOR, WALKWAY]); cars(BACK.x0, BACK.x1, BACK.cars[1], .55, [WALKWAY, MUAT]);
    for (const x of [-64, -78]) { mark(x, BACK.cars[0] + DEPTH + 1.5, -Math.PI / 2); mark(x, BACK.cars[1] - 1.5, Math.PI / 2); }
    BACK.motors.forEach(motors);
    for (const x of [-88, -72, -60.3]) lampPost(x, -49.2);
    // Jalur motor: masuk di petak kanan, menyusuri lorong tiap blok, keluar di petak kiri
    const ujung = PLOT.back + .5; MOTOR.forEach((n, i) => { const x = BACK.x0 + n * BAY; box(x + .1, x + BAY - .1, .022, .03, ujung, BACK.cars[0] + DEPTH, road.paver); for (const z of [-46.5, -52, -58, -64]) mark(x + BAY / 2, z, i ? 0 : Math.PI); });
    for (const f of BACK.motors) for (const x of [-64, -80]) mark(x, f - 2.95, Math.PI / 2);
    for (const [x, t] of [[BACK.m1 - 2, 'Masuk motor'], [BACK.m0 + 2, 'Keluar motor']]) hang(t, x, 2.3, BACK.motors.at(-1) + .2, .34, 0, 'siteU');
    // Tempat simpan dua bus kampus di ujung jalan, dipisah pembatas dari jalur motor
    box(BACK.c1, r0, -.1, .034, PLOT.back + .1, -44.2, road.drive); box(BACK.c1 - .1, BACK.c1 + .1, 0, .16, PLOT.back + .2, -49.4, road.kerb); block(1, BACK.c1 - .1, BACK.c1 + .1, PLOT.back + .2, -49.4);
    box(r1, r1 + 1.2, -.1, .034, PLOT.back + .1, -30.1, road.drive); box(r1 + 1.2, r1 + 1.35, 0, .16, PLOT.back + .2, -30.1, road.kerb); // jalan dilebarkan untuk ayunan moncong bus
    for (let z = -67; z < -49; z += 2.5) { cyl(BACK.c1, .16, .95, z, .05, .05, c.steel, 8); box(BACK.c1 - .055, BACK.c1 + .055, .75, .85, z - .055, z + .055, c.accent); }
    for (const { slot } of BUS_KAMPUS) { const x = slot.x + TOUR_UNI, [p, q] = [slot.nose - 12.4, slot.nose + .5]; for (const s of [-1.55, 1.55]) line(x + s - .06, x + s + .06, p, q); line(x - 1.55, x + 1.55, q - .12, q); box(x - 1, x + 1, 0, .14, p + .1, p + .3, road.kerb); }
    for (const x of BUS_KAMPUS.map(b => b.slot.x + TOUR_UNI)) { cyl(x, 0, 2.2, -67.75, .04, .04, c.steel, 8); hang('Bus kampus', x, 2.4, -67.7, .34, 0, 'siteU'); }
  });

  // Perluasan food court: gerobak di tepi parkiran menghadap gedung, meja panjang di tengah
  const { x0, x1, z0, z1, gate: [g0, g1] } = COURT, YAW = [Math.PI / 2, -Math.PI / 2, 0, Math.PI]; let n = 0;
  const pakai = { open: 'R', shut: 'S', sit: (f, x, z, dir, y, optional, always, stand) => crowd.push({ f, x, z, y, yaw: YAW[dir], stand, extra: !always && n++ * 7 % 10 > 5, phase: 'U' }) }; // 'R' / 'S' = buka / tutup
  on('U', () => {
    pave(x0, UNI.dx + 12.2, z0, z1, c.path); pave(x0, UNI.dx - 4.4, z1, -21.2, c.path); pave(UNI.dx + 12.2, r0, z0, -24);
    COURT_CARTS.forEach((x, i) => court.cart(x, -31.35, MENU[i], true, i, pakai)); for (const [x, z] of COURT_TABLES) court.longTable(x, z, pakai);
    for (const i of COURT_TREES) { const x = -61.5 - i * 1.9; box(x - .4, x + .4, 0, .3, -31.7, -30.95, c.wall); box(x - .34, x + .34, .3, .32, -31.64, -31.01, mat.soil); block(1, x - .4, x + .4, -31.7, -30.95); tree(x, -31.3, 2.9, .8, mat.leaf); }
    // Pagar tanaman di tepi parkiran dan taman, terputus di lorong dan jalan setapak
    const hedge = (a, b, p, q) => { box(a, b, 0, .45, p, q, c.wall); block(1, a, b, p, q); const X = b - a > q - p, L = X ? b - a : q - p; for (let t = .13; t < L; t += .25) add(new THREE.IcosahedronGeometry(.18 + rnd() * .04, 0), rnd() < .5 ? c.hedge : mat.leaf, T(X ? a + t : (a + b) / 2, .58, X ? (p + q) / 2 : p + t)); };
    hedge(x0, g0, z0, z0 + .25); hedge(g1, x1, z0, z0 + .25); hedge(x0, x0 + .25, z0 + .25, GUDANG.pintu[0] - .1); hedge(x0, x0 + .25, -26.4, -21.2);
    // Gapura di ujung lorong dan penyeberangan lewat petak parkir yang dikosongkan
    for (const x of [g0 + .05, g1 - .05]) { cyl(x, 0, 2.7, z0 + .12, .045, .045, c.frame, 12); block(1, x - .05, x + .05, z0 + .07, z0 + .17); } box(g0, g1, 2.62, 2.77, z0 + .07, z0 + .17, c.frame);
    for (const [z, ry] of [[z0 + .06, Math.PI], [z0 + .18, 0]]) hang('Food court warga', (g0 + g1) / 2, 2.42, z, .3, ry, 'siteU');
    const b = BACK.x0 + WALKWAY * BAY, [atas, bawah] = BACK.cars; for (const [p, q] of [[bawah + .1, bawah + DEPTH], [atas + DEPTH + .2, bawah - .2]]) for (let x = b + .25; x < b + BAY - .3; x += .55) box(x, x + .3, .034, .048, p, q, road.line);
    // Jalur bercat dari parkir motor: menyusuri tepi jalur masuk motor, lalu lewat petak yang dikosongkan
    const k = BACK.m1, hijau = (p, q, r, s) => box(p, q, .03, .04, r, s, c.accent); hijau(k, k + 1, PLOT.back + .5, atas); hijau(b + .3, k + 1, atas - .55, atas + .5); hijau(b + .3, k - .3, atas + .5, atas + DEPTH);
    line(k + 1, k + 1.08, PLOT.back + .5, atas + .5);
    for (const x of [-55.1, -66.5, -77]) lampPost(x, -23.4);
    // Wastafel dan tempat sampah terpilah di ujung kiri
    box(-83.6, -81.6, .02, .85, -22, -21.5, c.board); box(-83.6, -81.6, .85, 1.6, -21.55, -21.5, c.board); block(1, -83.6, -81.6, -22, -21.5); for (const x of [-83.2, -82.6, -82]) { cyl(x, .851, .856, -21.8, .12, .12, c.steel, 16); box(x - .015, x + .015, 1.02, 1.05, -21.78, -21.55, c.steel); }
    for (const [i, m] of [c.accent, c.books[2], c.books[1]].entries()) { const x = -81.2 + i * .38; box(x, x + .32, .02, .8, -21.9, -21.55, m); box(x - .02, x + .34, .8, .85, -21.92, -21.53, c.dark); } block(1, -81.22, -80.1, -21.92, -21.53);
  });

  buildUkm({ on, at, raw, box, cyl, add, T, THREE, pave, lampPost, block, hang, crowd, mat, c, loft, column, arch, balustrade });

  buildToilet({ on, at, raw, box, cyl, pave, block, hang, mat, c, column });

  // Gudang: dinding dan isinya, atapnya ikut lapisan langit-langit supaya terbuka di tampilan Lantai 1
  on('U', () => {
    const { x0: a, x1: b, z0: p, z1: q, pintu: [d0, d1], teralis: [t0, t1] } = GUDANG, H = 2.9, D = 2.4, wall = (x0, x1, z0, z1, y0 = 0) => { box(x0, x1, y0, H, z0, z1, c.wall); if (!y0) block(1, x0, x1, z0, z1); };
    box(a, b, -.1, .05, p, q, c.path); wall(a, a + .12, p, q); wall(a, b, q - .12, q); wall(b - .12, b, p, d0); wall(b - .12, b, d1, q); wall(b - .12, b, d0, d1, D); pave(b, x0 + .1, d0 - .1, -28, c.path);
    for (const z of [d0, d1]) box(b - .14, b + .03, 0, D + .06, z - .04, z + .04, c.frame); box(b - .14, b + .03, D, D + .07, d0, d1, c.frame); box(b - .1, b - .04, D - .22, D, d0, d1, c.steel); box(b - .44, b - .13, D, D + .32, d0, d1, c.steel); // rolling door tergulung
    wall(a, t0, p, p + .12); wall(t1, b, p, p + .12); wall(t0, t1, p, p + .12, D); pave(t0, t1, -33.2, p); for (const x of [t0, t1]) box(x - .04, x + .04, 0, D + .06, p - .03, p + .14, c.frame); box(t0, t1, D, D + .07, p - .03, p + .14, c.frame);
    // Pintu teralis lipat dua daun: satu tertutup, satu terlipat ke samping
    const daun = (x0, x1, n) => { for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; box(x - .012, x + .012, .06, D, p + .03, p + .06, c.steel); } for (const y of [.1, .85, 1.6, D - .05]) box(x0, x1, y, y + .035, p + .025, p + .065, c.steel); block(1, x0, x1, p, p + .1); }, m = (t0 + t1) / 2;
    daun(t0 + .05, m, 10); daun(t1 - .2, t1 - .05, 5); box(m - .03, m + .05, 1.05, 1.25, p + .01, p + .08, c.dark);
    { const k = BACK.x0 + MUAT * BAY, e = BACK.cars[1]; for (let i = 0; i < 6; i++) box(k + .25, k + BAY - .25, .034, .046, e + .5 + i * .75, e + .62 + i * .75, road.line); } // petak bongkar muat
    const WARNA = [c.oak, c.accent, c.board, c.path]; let k = 0;
    const rak = (x0, x1, z0, z1) => { const X = x1 - x0 > z1 - z0, [s, e] = X ? [x0, x1] : [z0, z1]; block(1, x0, x1, z0, z1); for (const x of [x0 + .02, x1 - .02]) for (const z of [z0 + .02, z1 - .02]) box(x - .02, x + .02, .05, 2.45, z - .02, z + .02, c.steel);
      for (let y = .2; y < 2.1; y += .55) { box(x0, x1, y, y + .04, z0, z1, c.steel); for (let u = s + .06; u < e - .45; u += .56) { const h = y + .24 + (k * 5 % 4) * .05, m = WARNA[k++ * 3 % 4]; X ? box(u, u + .48, y + .04, h, z0 + .05, z1 - .05, m) : box(x0 + .05, x1 - .05, y + .04, h, u, u + .48, m); } } };
    rak(a + .14, a + .64, p + .2, q - .2); rak(a + .9, t0 - .6, p + .14, p + .64); rak(a + .9, t0 - .5, q - .64, q - .14);
    for (let i = 0; i < 5; i++) { const x = b - .2 - i * .09; box(x - .04, x, .08, .86, p + .3, d0 - .15, c.oak); } block(1, b - .62, b - .12, p + .2, d0 - .1); // meja lipat disandarkan
    for (const x of [-88.5, -87.95]) { for (let i = 0; i < 7; i++) box(x, x + .42, .45 + i * .09, .5 + i * .09, q - .6, q - .18, c.fabric2); for (const e of [.02, .4]) for (const z of [q - .58, q - .2]) box(x + e - .015, x + e + .015, .05, .45, z - .015, z + .015, c.dark); } block(1, -88.5, -87.5, q - .62, q - .12); // kursi cadangan
    hang('Gudang Gedung 2', b + .03, D + .28, (d0 + d1) / 2, .2, Math.PI / 2, 'siteU'); hang('Bongkar muat', m, D + .28, p - .03, .2, Math.PI, 'siteU');
  });
  at('c1', 'U', () => raw(() => { const { x0: a, x1: b, z0: p } = GUDANG; const H = 2.9, r = TOILET.z1; /* satu atap untuk gudang dan toilet */ loft(o => [[a - Math.min(o, .2), r + o], [a - Math.min(o, .2), p - o], [b + o, p - o], [b + o, r + o]], [[0, H], [.02, H + .08], [.22, H + .28], [.22, H + .36], [.32, H + .4], [.32, H + .5]], mat.concrete, c.wall); limas({ add, THREE, mat }, a - .1, b + .2, p - .2, r + .2, H + .5, H + 2.1); box(-88.6, -87.6, 2.85, 2.9, -30.6, -30.45, c.lamp); }));
  at('c1', 'R', () => raw(() => COURT_CARTS.forEach((x, i) => court.tent(x, -31.35, i))));
}
