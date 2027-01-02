// Lantai atas dome: balkon bentuk U di atas tribun, deretan ruang di atas lobi (studio musik, operator, VIP, administrasi), ruang operasional di samping lobi, dan dua tangga.
import * as THREE from 'three';

/** Tinggi lantai balkon; penonton di baris tribun paling atas (1,35 m) masih bisa berdiri di bawah pelatnya. */
export const LANTAI = 3.8;
const PELAT = .3, KEPALA = LANTAI + 2.6, ATAP = LANTAI + 3.2;            // KEPALA: batas dinding yang tampil saat denah lantai 2 dibuka
/** Dua sisi dome: [x dinding dalam, arah ke lapangan]; jarak u di bawah diukur dari dinding itu. */
const SISI = [[-42.9, 1], [-1.5, -1]], LEBAR = 4;
/** Tangga bentuk U di ujung depan tribun: kaki dan puncaknya di z1, bordes di z0..zb. Jalur naik u a..b, jalur balik u 0..c. */
const TANGGA = { z0: -41, zb: -39.7, z1: -37, a: 1.37, b: 2.64, c: 1.27 };
const UJUNG = -63.5, MUKA = -34.3, TEPI = -35.7, DEPAN = -30.15;         // ujung balkon samping, dinding aula, tepi balkon depan, kaca muka
/** Tribun berhenti di sini; sisanya dipakai tangga. */
export const TRIBUN_AKHIR = TANGGA.z0;
/** Ruang atas dari kiri ke kanan: [x0, x1, pintu, jendela ke aula]. */
const R = { studio: [-43.05, -35, [-41.6, -40.2]], kontrol: [-35, -32, [-33.1, -32.2]], alat: [-32, -28.5, [-31, -29.6]], operator: [-28.5, -19, [-20.4, -19.4], [-27.9, -21]], pria: [-19, -15.75, [-18.6, -17.7]], wanita: [-15.75, -12.5, [-13.8, -12.9]], vip: [-12.5, -4.2, [-5.6, -4.6], [-11.9, -6.2]], administrasi: [-4.2, -1.35, [-3.95, -3], [-2.65, -1.65]] };
/** Ruang operasional di lantai 1: sekat ke lobi di x, dengan pintu a..b. */
export const OPS = { x: -4.1, a: -32.8, b: -31.9 };
const X = (s, u) => SISI[s][0] + SISI[s][1] * u, rentang = (s, u, v) => [X(s, u), X(s, v)].sort((a, b) => a - b);

const ruang = (id, k, name, desc) => ({ id, floor: 2, phase: 's', name, desc, rect: [R[k][0], R[k][1], -34, DEPAN], spawn: [(R[k][2][0] + R[k][2][1]) / 2, -33.3], look: [(R[k][0] + R[k][1]) / 2, -31] });
export const RUANG_BALKON = [
  ruang('studio-musik', 'studio', 'Studio musik', 'Ruang latihan band kampus: drum, keyboard, gitar, dan pengeras suara. Dindingnya dobel dengan panel peredam, karena dome berisik saat ada pertandingan.'),
  ruang('kontrol-musik', 'kontrol', 'Ruang kontrol studio', 'Meja rekaman dengan kaca dobel yang menghadap ke studio musik.'),
  ruang('alat-musik', 'alat', 'Gudang alat musik', 'Peti beroda, pengeras suara, dan alat musik. Dibawa turun ke panggung lewat tangga di dekatnya.'),
  ruang('operator-dome', 'operator', 'Ruang operator', 'Pengatur suara, lampu, dan layar, sekaligus meja komentator. Jendelanya menghadap lurus ke panggung.'),
  ruang('toilet-balkon-pria', 'pria', 'Toilet balkon pria', 'Dua bilik dan wastafel, tepat di atas ruang ganti supaya pipanya satu jalur.'),
  ruang('toilet-balkon-wanita', 'wanita', 'Toilet balkon wanita', 'Dua bilik dan wastafel, tepat di atas ruang ganti supaya pipanya satu jalur.'),
  ruang('vip-dome', 'vip', 'Ruang VIP', 'Ruang tamu undangan saat acara besar, dan ruang rapat panitia di hari biasa.'),
  ruang('administrasi-dome', 'administrasi', 'Ruang administrasi dome', 'Ruang santai pengelola dome, untuk rapat rutin dan membahas acara besar atau jadwal jangka panjang bersama panitia. Ada sofa dan kursi untuk tujuh orang, layar, dan papan jadwal bulanan. Pendaftaran harian dilayani di lantai 1.'),
  { id: 'operasional-dome', floor: 1, phase: 's', name: 'Ruang manajemen operasional', desc: 'Meja layanan dome: mahasiswa duduk berhadapan dengan petugas untuk mendaftarkan jadwal atau meminjam alat. Petugas juga memegang kunci dan radio. Di samping pintu utama supaya mudah didatangi.', rect: [OPS.x, -1.35, -34, -30], spawn: [-3.75, -32.3], look: [-1.8, -31.9] },
  { id: 'balkon-dome', floor: 2, phase: 's', name: 'Balkon dome', desc: 'Balkon bentuk U dengan 128 kursi di sisi kiri dan kanan, tepat di atas tribun. Balkon depan menghadap lurus ke panggung. Ada tangga di kedua sisi.', rect: [-42.9, -1.5, -66.1, -34], luas: 260, spawn: [-40.2, -36], look: [-22, -56] },
];

/** Daerah yang bisa dipijak di lantai balkon; pagar dan dindingnya ada di blockers[2]. */
export const BALKON_AREA = [...SISI.flatMap((_, s) => [[...rentang(s, 0, LEBAR), UJUNG, TANGGA.z0], [...rentang(s, TANGGA.b, LEBAR), TANGGA.z0, TANGGA.z1], [...rentang(s, 0, LEBAR), TANGGA.z1, MUKA]]), [X(0, LEBAR), X(1, LEBAR), TEPI, MUKA], [R.studio[0], R.administrasi[1], -34.35, DEPAN]];
export const diBalkon = (x, z) => x > -43.2 && x < -1.2 && z > -66.4 && z < -30;
/** Posisi di tangga balkon bagi orang yang sedang di lantai f: s = 0 di kaki, 1 di puncak. */
export function balkonStep(x, z, f) {
  const { z0, zb, z1, a, b } = TANGGA; if (f > 2 || z <= z0 || z >= z1) return null;
  const s = x < -22 ? 0 : 1, u = (x - SISI[s][0]) * SISI[s][1]; if (u < 0 || u > b) return null;
  const t = Math.min(1, (z1 - z) / (z1 - zb)) / 2;
  return { lo: 1, s: u > (a + TANGGA.c) / 2 ? t : 1 - t, only: 's', tinggi: LANTAI };
}

export function buildBalkon({ during, box, cyl, add, T, c, block, hang, wallRun, crowd, dome: { x0, x1, z0, z1, lobby, wall, t } }) {
  const F = LANTAI, tutup = (a, b, p, q) => block(2, a, b, p, q), padat = (a, b, y0, y1, p, q, m) => { box(a, b, y0, y1, p, q, m); tutup(a, b, p, q); };
  const kotak = (s, u, v, y0, y1, p, q, m) => box(...rentang(s, u, v), y0, y1, p, q, m), halang = (f, s, u, v, p, q) => block(f, ...rentang(s, u, v), p, q);
  /** Dinding sejajar x di lantai atas dengan pintu, dan satu jendela kaca lebar. */
  const muka = (z, a, b, pintu, kaca) => {
    if (!kaca) return wallRun('x', z, a, b, pintu, F, KEPALA, c.wall, F);
    const [p, q] = kaca; wallRun('x', z, a, p, pintu.filter(d => d[1] < p), F, KEPALA, c.wall, F); wallRun('x', z, q, b, pintu.filter(d => d[0] > q), F, KEPALA, c.wall, F);
    box(p, q, F, F + .9, z - t / 2, z + t / 2, c.wall); box(p, q, F + 2.35, KEPALA, z - t / 2, z + t / 2, c.wall); box(p, q, F + .9, F + 2.35, z - .03, z + .03, c.pane); tutup(p, q, z - t / 2, z + t / 2);
    for (const y of [F + .9, F + 2.35]) box(p - .05, q + .05, y - .05, y + .05, z - t / 2 - .04, z + t / 2 + .04, c.frame);
    const n = Math.max(1, Math.round((q - p) / 1.6)); for (let i = 0; i <= n; i++) { const x = p + (q - p) * i / n; box(x - .04, x + .04, F + .9, F + 2.35, z - .06, z + .06, c.frame); }
  };
  /** Pagar kaca berpegangan baja, searah x atau z. */
  const pagar = (a, b, p, q) => {
    const datar = b - a > q - p, L = datar ? b - a : q - p, n = Math.max(1, Math.round(L / 1.5)); box(a, b, F + .08, F + 1.02, p + .015, q - .015, c.pane); box(a - .01, b + .01, F + 1.02, F + 1.1, p - .02, q + .02, c.steel); tutup(a, b, p, q);
    for (let i = 0; i <= n; i++) { const x = datar ? a + L * i / n : (a + b) / 2, z = datar ? (p + q) / 2 : p + L * i / n; box(x - .025, x + .025, F, F + 1.02, z - .025, z + .025, c.steel); }
  };

  /* ---------- Tangga, dibangun penuh di denah lantai 1 ---------- */
  during('f1', 's', () => {
    const { z0: p, zb, z1: q, a, b, c: lebar } = TANGGA, N = 11, naik = F / (2 * N), d = (q - zb) / (N - 1);
    const miring = (x, za, ya, zc, yc) => { const L = Math.hypot(zc - za, yc - ya), g = new THREE.BoxGeometry(.05, .05, L); g.rotateX(-Math.atan2(yc - ya, zc - za)); add(g, c.steel, T(x, (ya + yc) / 2, (za + zc) / 2)); };
    for (const s of [0, 1]) {
      for (let i = 1; i < N; i++) { const y = naik * i, z = q - i * d, w = zb + i * d; kotak(s, a, b, Math.max(0, y - .3), y, z, z + d, c.kerb); kotak(s, a, b, y - .01, y + .006, z + d - .04, z + d, c.accent); kotak(s, 0, lebar, F / 2 + y - .3, F / 2 + y, w - d, w, c.kerb); kotak(s, 0, lebar, F / 2 + y - .01, F / 2 + y + .006, w - d, w - d + .04, c.accent); }
      kotak(s, 0, b, F / 2 - .25, F / 2, p, zb, c.kerb); kotak(s, 0, b, 0, F / 2 - .25, p, p + .12, c.wall); kotak(s, b - .12, b, 0, F / 2 - .25, p + .12, zb, c.wall);
      for (const u of [a - .05, b - .03]) { miring(X(s, u), q, .95, zb, F / 2 + .95); for (let i = 1; i < N; i += 2) kotak(s, u - .015, u + .015, naik * i, naik * i + .97, q - i * d + .1, q - i * d + .13, c.steel); }
      miring(X(s, lebar + .03), zb, F / 2 + .95, q, F + .95); for (let i = 1; i < N; i += 2) kotak(s, lebar + .015, lebar + .045, F / 2 + naik * i - .2, F / 2 + naik * i + .97, zb + i * d - .13, zb + i * d - .1, c.steel);
      kotak(s, b - .05, b, F / 2 + .95, F / 2 + 1, p, zb, c.steel); kotak(s, 0, b, F / 2 + .95, F / 2 + 1, p, p + .05, c.steel); kotak(s, b - .03, b - .01, F / 2, F / 2 + .95, p, zb, c.pane); kotak(s, 0, b, F / 2, F / 2 + .95, p + .01, p + .03, c.pane);
      halang(1, s, lebar, a, zb, q); halang(1, s, b, b + .05, p, q - .45); halang(1, s, 0, b, p - .05, p + .02);
      hang('Balkon', X(s, 2), 2.72, MUKA - .03, .24, Math.PI, 'f1s');
    }
    wallRun('z', OPS.x + t / 2, z1, lobby, [[OPS.a, OPS.b]], 0, 2.6); hang('Operasional', OPS.x - .03, 2.5, (OPS.a + OPS.b) / 2, .17, -Math.PI / 2, 'f1s');
    { // Ruang operasional: meja layanan dengan kursi tamu di sisi pintu, papan kunci di belakang petugas, rak radio dan P3K
      const { meja, kursi } = perabot(.06, 1), D = -1.5, y = .06, [a, b, p, q] = [-2.8, -2.2, -32.95, -31]; meja(a, b, p, q); box(a + .04, a + .07, y + .1, y + .72, p + .06, q - .06, c.accent);
      for (const z of [-32.5, -31.45]) { const m = z < -32 ? -32.74 : -31.2; box(b - .2, b - .17, y + .86, y + 1.16, m - .2, m + .2, c.dark); box(b - .17, b - .165, y + .88, y + 1.14, m - .18, m + .18, c.screen); box(b - .2, b - .17, y + .76, y + .86, m - .03, m + .03, c.dark); kursi(-1.84, z, -Math.PI / 2); kursi(-3.2, z + (z < -32 ? -.3 : .1), Math.PI / 2); }
      for (const z of [-32.15, -31.95]) box(a + .1, a + .31, y + .76, y + .775, z - .07, z + .07, c.board); box(a + .2, a + .42, y + .76, y + .79, -31.75, -31.68, c.fabric); // formulir jadwal
      for (const [x, z, yaw] of [[-1.84, -32.5, -1], [-1.84, -31.45, -1], [-3.2, -31.35, 1]]) crowd.push({ x, z, y, yaw: yaw * Math.PI / 2, phase: 's' });
      box(D - .05, D, y + 1, y + 1.7, -33.1, -32, c.oak); for (let i = 0; i < 8; i++) for (const k of [0, 1]) if ((i + k * 3) % 5) box(D - .08, D - .05, y + 1.08 + k * .32, y + 1.24 + k * .32, -33.02 + i * .13, -32.97 + i * .13, [c.lamp, c.fabric, c.accent][(i + k) % 3]);
      for (const h of [.1, .6, 1.1, 1.6]) box(-3.1, D, y + h, y + h + .04, -33.85, -33.5, c.steel); for (const x of [-3.1, D - .05]) box(x, x + .05, y, y + 1.64, -33.85, -33.5, c.dark); block(1, -3.1, D, -33.9, -33.5); for (let i = 0; i < 7; i++) box(-3 + i * .2, -2.92 + i * .2, y + 1.14, y + 1.32, -33.7, -33.64, c.dark);
      box(-3, -2.6, y + .64, y + .92, -33.8, -33.55, c.board); box(-2.82, -2.78, y + .7, y + .86, -33.55, -33.54, c.fabric); box(-2.88, -2.72, y + .76, y + .8, -33.55, -33.54, c.fabric); for (let i = 0; i < 3; i++) box(-2.45 + i * .3, -2.2 + i * .3, y + .14 + i % 2 * .5, y + .4 + i % 2 * .5, -33.8, -33.55, [c.fabric2, c.oak, c.fabric][i]);
    }
  });
  /** Meja, kursi, dan layar komputer di lantai setinggi F; arah layar 1 = ke +z, -1 = ke -z. */
  function perabot(F, lantai) {
    return {
      meja(a, b, p, q, h = .76, m = c.oak) { box(a, b, F + h - .05, F + h, p, q, m); for (const x of [a + .05, b - .1]) for (const z of [p + .05, q - .1]) box(x, x + .05, F, F + h - .05, z, z + .05, c.dark); block(lantai, a, b, p, q); },
      kursi(x, z, yaw) { const M = T(x, F, z, yaw), put = (w, h, d, e, f, g, m) => { const o = new THREE.BoxGeometry(w, h, d); o.translate(e, f, g); add(o, m, M); }; put(.46, .07, .44, 0, .45, 0, c.fabric2); put(.44, .42, .05, 0, .72, -.2, c.fabric2); put(.05, .42, .05, 0, .21, 0, c.dark); put(.4, .03, .4, 0, .02, 0, c.dark); },
      layar(x, z, w = .6, arah = 1) { const d = arah > 0 ? z + .03 : z - .005; box(x - w / 2, x + w / 2, F + .9, F + 1.25, z, z + .03, c.dark); box(x - w / 2 + .02, x + w / 2 - .02, F + .92, F + 1.23, d, d + .005, c.screen); box(x - .03, x + .03, F + .76, F + .9, z, z + .03, c.dark); },
    };
  }

  /* ---------- Pelat lantai dan penyangganya ---------- */
  during('c1', 's', () => {
    wallRun('x', lobby - t / 2, R.studio[0], R.administrasi[1], [], 2.6, F); for (const x of [R.studio[0], R.administrasi[1]]) wallRun('z', x, z1, lobby, [], 2.6, F); wallRun('z', OPS.x + t / 2, z1, lobby, [], 2.6, F - PELAT);
  });
  during('f2', 's', () => {
    const y = F - PELAT, { z0: p, z1: q, b } = TANGGA;
    for (const s of [0, 1]) {
      kotak(s, 0, LEBAR, y, F, UJUNG, p, c.tile); kotak(s, b, LEBAR, y, F, p, q, c.tile); kotak(s, 0, LEBAR, y, F, q, MUKA, c.tile);
      kotak(s, LEBAR, LEBAR + .06, y - .08, F + .06, UJUNG, TEPI, c.accent);                                          // lis tepi balkon
      for (const z of [UJUNG + .3, -58.9, -54.4, -49.9, -45.4, p - .25]) {                                            // tiang di belakang tribun dan balok konsol meruncing
        kotak(s, 0, .22, 1.35, y, z - .13, z + .13, c.steel);
        const g = new THREE.ExtrudeGeometry(new THREE.Shape([[0, y], [LEBAR, y], [LEBAR, y - .1], [.2, y - .75], [0, y - .75]].map(v => new THREE.Vector2(SISI[s][1] * v[0], v[1]))), { depth: .14, bevelEnabled: false }); add(g, c.steel, T(SISI[s][0], 0, z - .07));
      }
    }
    box(X(0, LEBAR), X(1, LEBAR), y, F, TEPI, MUKA, c.tile); box(X(0, LEBAR), X(1, LEBAR), y - .08, F + .06, TEPI - .06, TEPI, c.accent);
    box(R.studio[0], R.administrasi[1], y, F - .005, MUKA, lobby, c.tile);

    // Pagar tepi dan pagar lubang tangga
    for (const s of [0, 1]) {
      const g = (u, v, a, b) => pagar(...rentang(s, u, v), a, b);
      g(LEBAR - .08, LEBAR, UJUNG, TEPI); g(0, LEBAR, UJUNG, UJUNG + .08); g(0, b + .04, p - .08, p); g(b, b + .08, p, q); g(TANGGA.a, b + .08, q, q + .08);
    }
    pagar(X(0, LEBAR), X(1, LEBAR), TEPI, TEPI + .08);

    // Kursi balkon: dua baris, baris belakang satu undakan lebih tinggi, dengan celah di tengah
    for (const s of [0, 1]) for (const [blok, [a, n]] of [[-62.9, 16], [-51.4, 16]].entries()) {
      kotak(s, 1.95, 2.8, F, F + .2, a, a + n * .6, c.kerb); halang(2, s, 1.95, 3.85, a, a + n * .6);
      for (let i = 0; i < n; i++) for (const [k, u] of [2.2, 3.1].entries()) {
        const z = a + (i + .5) * .6, l = F + (k ? 0 : .2), m = (i + blok) % 2 ? c.accent : c.fabric2; kotak(s, u, u + .45, l + .4, l + .47, z - .24, z + .24, m); kotak(s, u - .05, u + .02, l + .44, l + .88, z - .24, z + .24, m); kotak(s, u + .12, u + .3, l, l + .4, z - .03, z + .03, c.dark);
        if ((i * 7 + k * 5 + blok * 3 + s * 4) % 11 < 3) crowd.push({ x: X(s, u + .24), z, y: l, yaw: SISI[s][1] * Math.PI / 2, phase: 's', f: 2 });
      }
    }
    for (const x of [-24.6, -23.9, -15.2]) crowd.push({ x, z: TEPI + .5, y: F, yaw: Math.PI, stand: true, phase: 's', f: 2 });

    // Dinding aula dan deretan ruang atas
    wallRun('z', x1 - t / 2, z0, z1, [], F, KEPALA, c.wall, F); wallRun('z', x0 + t / 2, z0, z1, [], F, KEPALA, c.wall, F); wallRun('x', z0 + t / 2, x0, x1, [], F, KEPALA, c.wall, F);
    box(x0, R.studio[0], F, KEPALA, z1 - t, z1, c.wall); box(R.administrasi[1], x1, F, KEPALA, z1 - t, z1, c.wall);
    for (const k in R) { const [a, b, pintu, kaca] = R[k]; muka(z1 - t / 2, a, b, [pintu], kaca); }
    for (const k of ['alat', 'operator', 'pria', 'wanita', 'vip', 'administrasi']) wallRun('z', R[k][0], z1, lobby, [], F, KEPALA, c.wall, F);
    for (const x of [R.studio[0], R.administrasi[1]]) wallRun('z', x, z1, lobby, [], F, KEPALA, c.wall, F);
    { const x = R.kontrol[0], [a, b] = [-33.1, -30.9]; for (const [m, n, lo, hi] of [[z1, a, F, KEPALA], [b, lobby, F, KEPALA], [a, b, F, F + .95], [a, b, F + 2.1, KEPALA]]) box(x - .15, x + .15, lo, hi, m, n, c.wall); for (const o of [-.1, .1]) box(x + o - .02, x + o + .02, F + .95, F + 2.1, a, b, c.pane); for (const y of [F + .95, F + 2.1]) box(x - .18, x + .18, y - .04, y + .04, a, b, c.frame); tutup(x - .15, x + .15, z1, lobby); } // kaca dobel studio
    const depan = lobby - t / 2; for (const [a, b, kaca] of [[R.studio[0], -38, [-41.6, -39.6]], [-38, -32, [-37, -35.6]], [-32, R.operator[0]], [R.operator[0], R.operator[1], [-27.4, -20.2]], [R.pria[0], R.wanita[1]], [R.vip[0], R.vip[1], [-11.7, -5]], [R.administrasi[0], R.administrasi[1], [-3.6, -1.9]]]) muka(depan, a, b, [], kaca);
    for (const x of [-17.4, -14.1]) { box(x - .5, x + .5, F + 1.75, F + 2.3, depan - t / 2 - .02, lobby + .02, c.pane); box(x - .55, x + .55, F + 1.68, F + 1.75, depan, lobby + .05, c.frame); }
    for (const x of [-43.05, -35, -28.5, -19, -12.5, -4.2, -1.35]) { box(x - .2, x + .2, F, KEPALA, lobby, lobby + .1, c.wall); box(x - .26, x + .26, F, F + .2, lobby, lobby + .16, c.accent); }
    // Jendela tinggi di sisi kiri dan kanan dome
    for (const x of [x0, x1]) for (let i = 0; i < 6; i++) { const z = -62 + i * 4.5, s = x === x0 ? -1 : 1, [a, b] = [x - .02 * (s > 0 ? 16 : 1), x + .02 * (s > 0 ? 1 : 16)]; box(a, b, F + 1.1, F + 2.4, z - .9, z + .9, c.gable); for (const e of [-.95, .9]) box(a - .03, b + .03, F + 1.05, F + 2.45, z + e, z + e + .05, c.frame); for (const y of [F + 1.05, F + 2.4]) box(a - .03, b + .03, y, y + .05, z - .95, z + .95, c.frame); }

    const papan = [['Studio musik', 'studio'], ['Kontrol', 'kontrol'], ['Alat musik', 'alat'], ['Operator', 'operator'], ['Pria', 'pria'], ['Wanita', 'wanita'], ['VIP', 'vip'], ['Administrasi', 'administrasi']]; for (const [s, k] of papan) hang(s, (R[k][2][0] + R[k][2][1]) / 2, F + 2.5, MUKA - .03, .18, Math.PI, 'f2s');
    isi();
  });
  during('c2', 's', () => {
    const l = lobby - t / 2; for (const x of [x0 + t / 2, x1 - t / 2]) wallRun('z', x, z0, z1, [], KEPALA, wall); for (const z of [z0 + t / 2, z1 - t / 2]) wallRun('x', z, x0, x1, [], KEPALA, wall);
    wallRun('x', l, R.studio[0], R.administrasi[1], [], KEPALA, ATAP); for (const k in R) wallRun('z', R[k][0], z1, lobby, [], KEPALA, ATAP); wallRun('z', R.administrasi[1], z1, lobby, [], KEPALA, ATAP);
    box(R.studio[0] - .3, R.administrasi[1] + .3, ATAP, ATAP + .2, z1, lobby + .3, c.accent); hang('Dome', -8.35, KEPALA + .3, lobby + .03, .5, 0, 'c2s');
    box(R.studio[0], R.administrasi[1], ATAP - .04, ATAP, z1, l, c.board); // plafon
    for (const k in R) { const m = (R[k][0] + R[k][1]) / 2; box(m - .6, m + .6, ATAP - .08, ATAP - .04, -32.2, -31.9, c.lamp); }
  });

  /* ---------- Isi ruang atas ---------- */
  function isi() {
    const { meja, kursi, layar } = perabot(F, 2);
    const cakram = (x, y, z, r, h, m) => cyl(x, y, y + h, z, r, r, m, 22);
    { // Studio: karpet, panel peredam, drum, pengeras suara, keyboard, mikrofon, gitar
      const [a, b] = R.studio; box(a + .15, b - .15, F, F + .012, -33.95, DEPAN, c.rug);
      for (let i = 0; i < 9; i++) for (const y of [.5, 1.3]) { const z = -33.7 + i * .38; if (i % 2) box(a + .15, a + .21, F + y, F + y + .7, z, z + .36, i % 4 === 1 ? c.fabric : c.dark); }
      for (let x = -39.9; x < -35.5; x += .5) for (const y of [.5, 1.3]) box(x, x + .44, F + y, F + y + .7, -33.98, -33.92, Math.round((x + 40) * 2) % 2 ? c.fabric : c.dark);
      const [x, z] = [-38.3, -31.1]; cakram(x, F + .012, z, 1, .03, c.dark); { const g = new THREE.CylinderGeometry(.28, .28, .42, 24); g.rotateX(Math.PI / 2); add(g, c.fabric, T(x, F + .34, z - .3)); const k = new THREE.CylinderGeometry(.25, .25, .44, 24); k.rotateX(Math.PI / 2); add(k, c.board, T(x, F + .34, z - .3)); }
      for (const [u, w, y, r, h] of [[-.5, 0, .5, .18, .16], [-.2, -.3, .75, .15, .2], [.2, -.3, .75, .15, .2], [.55, .05, .3, .21, .36]]) { cakram(x + u, F + y, z + w, r, h, c.fabric); cakram(x + u, F + y + h, z + w, r - .01, .01, c.board); } for (const [u, w, y] of [[-.75, -.35, 1.15], [.75, -.3, 1.2], [-.8, .15, .9]]) { cakram(x + u, F + y, z + w, .22, .012, c.lamp); cakram(x + u, F, z + w, .015, y, c.steel); } cakram(x, F + .42, z + .45, .17, .08, c.dark); cakram(x, F, z + .45, .03, .42, c.steel); tutup(x - 1, x + 1, z - .65, z + .7);
      for (const u of [-42.5, -41.6]) { box(u, u + .7, F, F + .75, DEPAN - .5, DEPAN - .08, c.dark); box(u + .05, u + .65, F + .08, F + .55, DEPAN - .52, DEPAN - .5, c.fabric2); } tutup(-42.5, -40.9, DEPAN - .5, DEPAN);
      box(-36.9, -35.6, F + .78, F + .88, -32.1, -31.75, c.dark); box(-36.85, -35.65, F + .88, F + .89, -31.95, -31.78, c.board); for (const u of [-36.7, -35.85]) box(u, u + .05, F, F + .78, -31.95, -31.9, c.steel); tutup(-36.9, -35.6, -32.1, -31.75);
      for (const [u, w] of [[-40.4, -32.2], [-38.2, -32.9]]) { cakram(u, F + .012, w, .14, .02, c.dark); cakram(u, F, w, .012, 1.45, c.steel); cakram(u, F + 1.45, w, .03, .09, c.dark); }
      for (const [i, w] of [-32.6, -32.1, -31.6].entries()) { box(-42.8, -42.72, F + .15, F + .55, w - .17, w + .17, [c.fabric, c.oak, c.accent][i]); box(-42.79, -42.74, F + .55, F + 1.15, w - .025, w + .025, c.dark); } tutup(-42.9, -42.65, -32.8, -31.4);
      for (const [u, w, yaw] of [[-40.4, -31.9, Math.PI], [-36.2, -31.35, Math.PI]]) crowd.push({ x: u, z: w, y: F, yaw, stand: true, phase: 's', f: 2 }); crowd.push({ x, z: z + .45, y: F, yaw: Math.PI, phase: 's', f: 2 });
    }
    { // Kontrol: meja rekaman di depan kaca
      const x = R.kontrol[0] + .25; box(x, x + .75, F + .7, F + .76, -33, -31, c.oak); box(x + .15, x + .7, F + .76, F + .84, -32.6, -31.4, c.dark); for (let i = 0; i < 9; i++) box(x + .2, x + .62, F + .84, F + .85, -32.5 + i * .12, -32.47 + i * .12, c.lamp); for (const z of [-32.95, -31.1]) box(x, x + .7, F, F + .7, z, z + .05, c.dark); tutup(x, x + .75, -33, -31);
      for (const z of [-32.9, -31.3]) box(x + .05, x + .25, F + .78, F + 1.1, z, z + .2, c.dark); kursi(x + 1.25, -32, -Math.PI / 2); crowd.push({ x: x + 1.25, z: -32, y: F, yaw: -Math.PI / 2, phase: 's', f: 2 });
      padat(-32.75, -32.2, F, F + 1.5, DEPAN - .6, DEPAN - .1, c.dark); for (let i = 0; i < 5; i++) box(-32.7, -32.25, F + .2 + i * .24, F + .36 + i * .24, DEPAN - .62, DEPAN - .6, i % 2 ? c.screen : c.steel);
    }
    { // Gudang alat musik: rak dan peti beroda
      const [a, b] = R.alat; for (const y of [.1, .8, 1.5]) box(a + .2, b - .2, F + y, F + y + .05, DEPAN - .65, DEPAN - .05, c.oak); for (const x of [a + .2, (a + b) / 2, b - .25]) box(x, x + .05, F, F + 1.9, DEPAN - .65, DEPAN - .6, c.steel); tutup(a + .2, b - .2, DEPAN - .65, DEPAN);
      for (let i = 0; i < 6; i++) box(a + .35 + i * .5, a + .72 + i * .5, F + (i % 2 ? .85 : .15), F + (i % 2 ? 1.25 : .6), DEPAN - .55, DEPAN - .15, [c.fabric, c.dark, c.fabric2][i % 3]); for (let i = 0; i < 3; i++) cakram(a + .7 + i * .85, F + 1.55, DEPAN - .35, .22, .22, [c.fabric, c.board, c.accent][i]);
      padat(a + .25, a + .95, F + .1, F + .9, -32.9, -31.8, c.dark); for (const y of [.1, .5, .87]) box(a + .24, a + .96, F + y, F + y + .03, -32.91, -31.79, c.steel);
    }
    { // Operator: meja panjang di balik jendela aula
      meja(-27.8, -21.2, -33.9, -33.1); for (const x of [-27.2, -26.3, -24.4, -23.5, -22.3]) layar(x, -33.75); box(-25.9, -24.9, F + .76, F + .84, -33.6, -33.2, c.dark); for (let i = 0; i < 7; i++) box(-25.82 + i * .13, -25.79 + i * .13, F + .84, F + .85, -33.55, -33.25, c.lamp);
      for (const [i, x] of [-26.8, -25.4, -23.9, -22.2].entries()) { kursi(x, -32.7, Math.PI); if (i !== 1) crowd.push({ x, z: -32.7, y: F, yaw: Math.PI, phase: 's', f: 2 }); }
      padat(-28.2, -27.6, F, F + 1.9, DEPAN - .7, DEPAN - .1, c.dark); for (let i = 0; i < 6; i++) box(-28.15, -27.65, F + .2 + i * .27, F + .38 + i * .27, DEPAN - .72, DEPAN - .7, i % 3 ? c.steel : c.screen);
    }
    for (const k of ['pria', 'wanita']) { // Toilet: dua bilik di sisi muka, wastafel di dinding samping
      const a = k === 'pria' ? R.pria[0] + .15 : R.wanita[1] - .15, d = k === 'pria' ? 1 : -1, r = (u, v) => [a + d * u, a + d * v].sort((m, n) => m - n); // u dari dinding terdekat pintu
      for (const u of [.9, 1.92, 2.94]) { const [m, n] = r(u - .02, u + .02); padat(m, n, F + .12, F + 2.05, -31.6, DEPAN - .02, c.accent); } for (const u of [.95, 1.97]) { const [m, n] = r(u, u + .92); padat(m, n, F + .12, F + 2.05, -31.62, -31.58, c.accent); cakram(a + d * (u + .46), F, -30.75, .2, .4, c.board); }
      const [m, n] = r(2.45, 2.92); padat(m, n, F + .78, F + .86, -33.6, -32.3, c.board); for (const z of [-33.25, -32.65]) cakram((m + n) / 2, F + .86, z, .15, .02, c.steel); const [e, f] = r(2.9, 2.93); box(e, f, F + 1.15, F + 1.95, -33.6, -32.3, c.pane);
    }
    { // VIP: sofa menghadap aula, meja rapat, lemari minum
      for (const x of [-11.6, -9.2]) { padat(x, x + 1.9, F + .1, F + .45, -32.7, -32, c.rug); box(x, x + 1.9, F + .45, F + .9, -32.15, -32, c.rug); for (const u of [x, x + 1.78]) box(u, u + .12, F + .1, F + .62, -32.7, -32, c.rug); } meja(-10.9, -8.3, -33.5, -33.1, .42);
      meja(-11.6, -8, -31.3, -30.5); for (const x of [-11, -9.8, -8.6]) kursi(x, -31.62, 0); padat(-5.4, -4.5, F, F + .95, DEPAN - .6, DEPAN - .1, c.oak); for (let i = 0; i < 5; i++) cakram(-5.25 + i * .15, F + .95, DEPAN - .35, .035, .22, i % 2 ? c.accent : c.pane);
      for (const x of [-10.9, -10.2]) crowd.push({ x, z: -32.4, y: F, yaw: Math.PI, phase: 's', f: 2 });
    }
    { // Administrasi: sofa siku dan kursi bulat mengelilingi meja kopi, layar rapat, papan jadwal bulanan, meja minum, tanaman
      const [a, b] = [R.administrasi[0] + .15, R.administrasi[1] - .15], z = DEPAN - .1;
      padat(a + .1, b, F + .1, F + .45, z - .75, z, c.rug); box(a + .1, b, F + .45, F + .88, z - .18, z, c.rug); box(a + .1, a + .22, F + .1, F + .62, z - .75, z, c.rug);
      padat(b - .75, b, F + .1, F + .45, -32.6, z - .75, c.rug); box(b - .18, b, F + .45, F + .88, -32.6, z - .18, c.rug); box(b - .75, b, F + .1, F + .62, -32.72, -32.6, c.rug);
      for (const [x, w, m] of [[a + .45, z - .26, c.fabric], [b - .4, z - .26, c.lamp]]) box(x - .2, x + .2, F + .46, F + .82, w - .06, w + .06, m);
      const [x, w] = [-3.05, -31.75]; cakram(x, F + .4, w, .38, .04, c.oak); cakram(x, F, w, .05, .4, c.dark); cakram(x, F, w, .2, .03, c.dark); tutup(x - .28, x + .28, w - .28, w + .28);
      box(x - .16, x + .14, F + .44, F + .455, w - .02, w + .2, c.steel); for (const [u, v] of [[-.22, -.12], [.2, -.14], [.26, .06]]) cakram(x + u, F + .44, w + v, .04, .08, c.board);
      for (const [u, v] of [[-2.95, -32.5], [-3.68, -32.05]]) { cakram(u, F, v, .22, .4, c.fabric); cakram(u, F + .4, v, .23, .05, c.lamp); }
      box(a, a + .05, F + 1, F + 1.68, -32.25, -31.05, c.dark); box(a + .05, a + .055, F + 1.03, F + 1.65, -32.22, -31.08, c.screen);
      box(a, a + .05, F + .95, F + 2.05, -33.5, -32.45, c.board); for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) if ((i * 3 + k) % 4) box(a + .05, a + .06, F + 1.03 + k * .24, F + 1.2 + k * .24, -33.42 + i * .24, -33.24 + i * .24, [c.accent, c.fabric, c.fabric2][(i + k) % 3]);
      padat(-2.6, b, F, F + .82, -33.85, -33.45, c.oak); box(-2.45, -2.15, F + .82, F + 1.18, -33.8, -33.5, c.dark); for (let i = 0; i < 4; i++) cakram(-2 + i * .1, F + .82, -33.62, .035, .09, c.board);
      for (const [u, v, k, h] of [[0, 0, .2, .72], [-.1, .06, .15, .95], [.06, -.06, .14, 1.08]]) add(new THREE.IcosahedronGeometry(k, 1), c.turf, T(b - .22 + u, F + h, -33.05 + v)); cakram(b - .22, F, -33.05, .15, .5, c.fabric); tutup(b - .4, b, -33.25, -32.85);
      for (const [u, v, yaw] of [[-3.25, z - .42, Math.PI], [-2.6, z - .42, Math.PI], [b - .42, -32.05, -Math.PI / 2], [-2.95, -32.5, 0]]) crowd.push({ x: u, z: v, y: F, yaw, phase: 's', f: 2 });
    }
  }
}
