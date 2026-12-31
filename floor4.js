// Lantai 4 (rencana): susunannya sama dengan lantai 3, kelas di depan dan sisi gang, satu lab besar di sisi sawah, ruang sidang di belakang. Lantai 5 memakai tata ruang yang sama, satu tingkat di atasnya.
const PHASE = { 4: 'k', 5: 'l' }, UP = 4.3;
/** Sayap belakang lantai 4 (meter), segaris dengan ruang rapat lantai 3. */
export const WING4 = { x0: -11.85, x1: -6.2, z0: -20.6, z1: -12.4 };

export const FLOOR4_ROOMS = [
  { id: 'kelas-i', name: 'Kelas I', desc: 'Kelas 25 kursi lipat dengan meja lengan, disusun melengkung menghadap papan. Di sisi balkon depan.', rect: [-9.8, -1.5, 4.4, 9.4], spawn: [-2.2, 6.2], look: [-9, 7] },
  { id: 'kelas-j', name: 'Kelas J', desc: 'Kelas 25 kursi lipat dengan meja lengan, disusun melengkung menghadap papan. Di sisi balkon depan.', rect: [1.5, 9.8, 4.4, 9.4], spawn: [2.2, 6.2], look: [9, 7] },
  { id: 'kelas-k', name: 'Kelas K', desc: 'Kelas 24 kursi lipat dengan meja lengan, tiga baris melengkung dengan lorong tengah. Ada jendela samping.', rect: [1.5, 9.8, -.6, 4.4], spawn: [2.2, 1], look: [9, 2] },
  { id: 'lab-terpadu', name: 'Lab terpadu', desc: 'Satu ruang besar untuk praktik komputer, robotika, elektronika, dan jaringan. Lima meja bundar untuk kerja kelompok, masing-masing 5 orang, jadi cukup untuk 25 mahasiswa. Mejanya bisa digeser sesuai kebutuhan dosen. Sisi ruangan dan bagian belakang dipakai untuk rak komponen, lemari alat, printer 3D, dan rak jaringan.', rect: [-9.8, -1.5, -9.6, 4.4], spawn: [-2.3, .15], look: [-7, -5] },
  { id: 'sidang', name: 'Ruang sidang', desc: 'Sidang skripsi dan seminar proposal: tiga penguji, satu mahasiswa, dan layar presentasi.', rect: [1.5, 6.3, -9.6, -5.2], spawn: [2.2, -8.4], look: [4.5, -5.5] },
  { id: 'lppm', name: 'LPPM', desc: 'Lembaga penelitian dan pengabdian masyarakat: dua meja kerja dan rak laporan.', rect: [6.3, 9.8, -9.6, -5.2], spawn: [6.9, -6.6], look: [9, -8] },
  { id: 'dosen-2', name: 'Ruang dosen 2', desc: 'Dua belas meja kerja dengan laci dorong, 16 loker, dan tiga meja bundar untuk mahasiswa bimbingan. Tepat di atas ruang rapat dan segaris dengan dindingnya, dicapai lewat balkon belakang.', rect: [-11.85, -6.2, -20.6, -12.4], spawn: [-6.95, -13.2], look: [-9.5, -18.5] },
  { id: 'toilet-4', name: 'Toilet bersama', desc: 'Satu ruang untuk semua dengan bilik tertutup penuh: dua pria, dua wanita, dan empat wastafel bersama.', rect: [1.5, 7.8, -3, -.6], spawn: [2.1, -1.5], look: [7, -1.6] },
  { id: 'toilet-dosen', name: 'Toilet dosen', desc: 'Satu bilik untuk dosen, pintunya dari balkon kanan.', rect: [7.8, 9.8, -3, -.6], spawn: [9.2, -2], look: [8, -1.4] },
  { id: 'gudang-4', name: 'Gudang laporan', desc: 'Arsip skripsi dan laporan penelitian, masuk lewat LPPM.', rect: [7.9, 9.8, -5.2, -3], spawn: [8.7, -4.6], look: [8.7, -3] },
].map(r => ({ floor: 4, phase: PHASE[4], ...r }));
/** Padanan ruang di lantai 5: [id, nama]. */
const TWIN = { 'kelas-i': ['kelas-l', 'Kelas L'], 'kelas-j': ['kelas-m', 'Kelas M'], 'kelas-k': ['kelas-n', 'Kelas N'], 'lab-terpadu': ['lab-terpadu-2', 'Lab terpadu 2'], sidang: ['sidang-2', 'Ruang sidang 2'], lppm: ['riset', 'Ruang riset'], 'dosen-2': ['dosen-3', 'Ruang dosen 3'], 'toilet-4': ['toilet-5', 'Toilet bersama'], 'toilet-dosen': ['toilet-dosen-5', 'Toilet dosen'], 'gudang-4': ['gudang-5', 'Gudang arsip'] };
const TWIN_DESC = { lppm: 'Tempat dosen mengerjakan penelitian: dua meja kerja dan rak laporan.', 'dosen-2': 'Dua belas meja kerja dengan laci dorong, 16 loker, dan tiga meja bundar untuk mahasiswa bimbingan. Tepat di atas Ruang dosen 2, dicapai lewat balkon belakang.', 'gudang-4': 'Arsip skripsi dan laporan penelitian, masuk lewat Ruang riset.' };
export const FLOOR5_ROOMS = FLOOR4_ROOMS.map(r => ({ ...r, id: TWIN[r.id][0], name: TWIN[r.id][1], desc: TWIN_DESC[r.id] ?? r.desc, floor: 5, phase: PHASE[5] }));

const BACK = Math.PI, RIGHT = Math.PI / 2;
const WALLS4 = [
  ['kelas-i', -5.6, 15.3, 9.465, 0, .5], ['kelas-j', 5.6, 15.3, 9.465, 0, .5], ['lab-terpadu', -5.6, 15.3, -9.665, BACK, .5], ['sidang', 3.9, 15.3, -9.665, BACK, .4], ['lppm', 8, 15.3, -9.665, BACK, .4],
  ['dosen-2', -9, 15.4, -20.69, BACK, .5], ['dosen-2', -6.12, 15.71, -16.5, RIGHT, .36], ['dosen-2', -6.95, 15.5, -12.31, 0, .2], ['sidang', 1.415, 15.48, -8.25, -RIGHT, .2], ['gudang-4', 8.7, 15.55, -5.29, BACK, .2], ['lppm', 6.22, 15.48, -7.4, -RIGHT, .2],
];
const DOORS4 = [
  ['kelas-i', 4, -1.415, 6.2, RIGHT], ['kelas-j', 4, 1.415, 6.2, -RIGHT], ['lab-terpadu', 4, -1.415, .15, RIGHT], ['kelas-k', 4, 1.415, .15, -RIGHT], ['toilet-4', 4, 1.415, -1.8, -RIGHT], ['toilet-dosen', 4, 9.885, -1.8, RIGHT], ['lab-terpadu', 4, -1.415, -8.2, RIGHT],
];

export const UPPER_WALL_SIGNS = [...WALLS4, ...WALLS4.map(([id, x, y, ...r]) => [TWIN[id][0], x, y + UP, ...r])];
export const UPPER_DOOR_SIGNS = [...DOORS4, ...DOORS4.map(([id, , ...r]) => [TWIN[id][0], 5, ...r])];

/** Bangun lantai F (4 atau 5). Mengembalikan orang yang duduk di sana; terpisah dari seats supaya hanya muncul saat lantai ini ada. */
export function buildUpper(F, { at, raw, box, cyl, c, LEVEL, STAIR, seats, wall, block, table, chair, plant, shelf, pendant, panelLight, wallScreen, boardZ, desk, classSide, classBack, lecturers, loft, toiletShared, stairs, spiralTurn, bridge, AISLE, projectTables, lowCabinet, bots, pipeBlue, inox }) {
  const P = PHASE[F], up = (F - 4) * UP, inside = (l, fn) => at(l, P, () => raw(fn)), y = LEVEL[F].y, first = seats.length, { x0, x2, zA, mid, zB } = STAIR;
  inside('f' + (F - 1), () => stairs(F - 1));
  // Sayap belakang diteruskan di atas ruang rapat: pelat lantai, lalu atapnya. Teras lantai 3 di sebelahnya tetap terbuka.
  const { x0: a0, x1: a1, z0: b0, z1: b1 } = WING4;
  inside('c' + (F - 1), () => box(a0 - .07, a1 + .07, y - .5, y - .005, b0 - .07, b1 + .07, c.wall));
  inside('c' + F, () => loft(o => [[-11.92 - o, -20.67 - o], [-6.13 + o, -20.67 - o], [-6.13 + o, -12.33], [-11.92 - o, -12.33]], [[0, 15.98], [.3, 16.04], [.36, 16.2], [.85, 16.55], [.85, 16.75]].map(([o, h]) => [o, h + up]), c.wall));
  at('f' + F, F === 4 ? 'm' : P, () => raw(() => box(x0 - .08, x0 - .02, y, y + .95, mid, zA, c.steel))); // pagar: tangga berhenti di lantai teratas
  inside('f' + F, () => {
    for (const [a, b, p, q] of [[-9.8, 9.8, -9.6, zB], [-9.8, x0, zB, zA], [x2, 9.8, zB, zA], [-9.8, 9.8, zA, 9.4]]) box(a, b, y, y + .02, p, q, c.floor);
    // Dinding luar
    wall(F, 'x', 9.4, -9.8, 9.8, { doors: [0, AISLE], glass: true }); wall(F, 'x', -9.6, -9.8, 9.8, { doors: [0], glass: true });
    for (const s of [-1, 1]) { wall(F, 'z', s * 9.8, 4.4, 9.4); wall(F, 'z', s * 9.8, -9.6, -5.2); }
    wall(F, 'z', -9.8, -5.2, 4.4, { windows: true }); wall(F, 'z', 9.8, -.6, 4.4, { windows: true }); wall(F, 'z', 9.8, -3, -.6, { doors: [-1.8] }); wall(F, 'z', 9.8, -5.2, -3, { windows: true });
    // Dinding koridor dan sekat
    wall(F, 'z', -1.5, -9.6, 9.4, { doors: [-8.2, .15, 6.2] });
    wall(F, 'z', 1.5, -.6, 9.4, { doors: [.15, 6.2] }); wall(F, 'z', 1.5, -3, -.6, { doors: [-1.8] }); wall(F, 'z', 1.5, -9.6, -5.2, { doors: [-8.2] });
    wall(F, 'x', 4.4, -9.8, -1.5); wall(F, 'x', -.6, 1.5, 9.8); wall(F, 'x', -5.2, 1.5, 9.8, { doors: [8.7] });
    wall(F, 'x', -3, 1.5, 9.8); wall(F, 'z', x2 + .1, -5.2, -3); wall(F, 'z', 6.3, -9.6, -5.2, { doors: [-7.4], glass: true });
    for (const z of [-7.4, -2, 3.2, 7.6]) pendant(F, 0, z); plant(F, -1.1, 8.9);

    classSide(F, -1); classSide(F, 1, false); classBack(F, 1); toiletShared(F); // Kelas I-K / L-N
    // Lab terpadu: lima meja bundar untuk kerja kelompok, masing-masing 5 orang; papan di depan (+z)
    boardZ(F, 4.28, -7.4, 2.8, -1); boardZ(F, 4.28, -4.2, 2.8, -1, c.screen);
    table(F, -3, 3.3, 1.5, .7); bots.laptop(-3.3, y + .74, 3.3, BACK); bots.arm(-2.6, y + .74, 3.3, BACK, c.accent);
    projectTables(F, [[-7.25, 1], [-3.95, 1], [-5.6, -1.9], [-7.25, -4.8], [-3.95, -4.8]]);
    // Penyimpanan: rak komponen di dinding koridor dan dinding belakang, dua rak ganda, lemari rendah di bawah jendela
    for (const [z0, z1] of [[-6.4, -3.75], [-3.6, -.95]]) shelf(F, -1.76, z0, z1, -1, false);
    for (const [z0, z1] of [[-9.4, -7.45], [-7.35, -5.4]]) shelf(F, -9.55, z0, z1, 1, false);
    for (const x of [-7.3, -5]) for (const e of [-1, 1]) shelf(F, x + e * .17, -7.95, -6.75, e, false);
    lowCabinet(F, -5, 10);
    // Meja mesin di belakang dan rak perangkat jaringan
    table(F, -5.9, -9.15, 5.4, .7, c.board); for (const [k, x] of [['printer', -8.1], ['printer', -7.3], ['printer', -6.5], ['arm', -5.5], ['arm', -4.6], ['rover', -3.7]]) bots[k](x, y + .74, -9.15, 0, k === 'arm' && x > -5 ? c.accent : undefined);
    box(-2.35, -1.7, y, y + 2, -7.35, -6.65, c.dark); for (let i = 0; i < 7; i++) box(-2.28, -1.77, y + .25 + i * .24, y + .3 + i * .24, -6.65, -6.62, i % 2 ? c.lamp : c.screen); block(F, -2.35, -1.7, -7.35, -6.65);
    panelLight(F, -5.9, -8.3);
    // Ruang sidang & LPPM
    table(F, 3.9, -6.75, 2.6, .9); for (const x of [3, 3.9, 4.8]) chair(F, x, -7.45, 2, c.fabric); boardZ(F, -5.32, 3.9, 2.4, -1, c.screen); chair(F, 5.55, -6.75, 1, c.fabric2); panelLight(F, 3.9, -7.4);
    desk(F, 7.4, -8.6, 0); desk(F, 9.25, -7.3, 1); shelf(F, 9.55, -9.4, -8.5, -1); panelLight(F, 8, -7.4);
    shelf(F, 9.62, -4.9, -3.2, -1); panelLight(F, 8.7, -4.1);
    box(a0, a1, y, y + .02, b0, b1, c.floor); lecturers(F, { mx: -8.75, z0: -20.45, lz: -.6, tz: -14.4 });
    wall(F, 'z', a1, b0, b1, { glass: true }); wall(F, 'z', a0, b0, b1); wall(F, 'x', b0, a0, a1); wall(F, 'x', b1, a0, a1, { doors: [-6.95] });
    for (const z of [-18, -14.4]) panelLight(F, -9.2, z);
    // Tangga putar dan pipa tandon diteruskan satu lantai
    spiralTurn(y); bridge(y, -13.1);
    for (const [x, m] of [[11.63, pipeBlue], [11.75, inox]]) cyl(x, y + .55, y + 4.85, -13.3, .045, .045, m, 10); for (const b of [1.4, 2.8]) box(11.33, 11.83, y + b, y + b + .05, -13.36, -13.24, c.frame);
  });
  const YAW = [RIGHT, -RIGHT, 0, BACK];
  const sitting = seats.splice(first).map(([, x, z, dir, h], i) => ({ x, z, y: h, extra: i * 7 % 10 > 5, yaw: YAW[dir] ?? dir, phase: P }));
  return [...sitting, { x: -5.6, z: 3.4, y, yaw: BACK, stand: true, phase: P }]; // dosen di depan lab
}
