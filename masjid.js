// Masjid di atas parkiran tahap 1 dan 2: pelat bertiang setinggi lantai 2, parkirannya tetap dipakai di bawahnya.
// Tahap 2 menambah lantai atas berbentuk U. Fase 'c' = masjid satu lantai, 'f' = dua lantai.
// Bangunannya kotak sejajar pelat; bagian dalamnya ruang kosong tanpa tembok. Lemari mihrab, saf, dan sekat dihitung dari QIBLA di compass.js, jadi kalau arah kiblat di lokasi sebenarnya berbeda, cukup angka itu yang diganti. Fase: 'T' = masjid dibangun, 'W' / 'X' = bagian parkir tahap 1 / 2 yang hilang selama masjid ada (atap motor dan petak di tempat tangga).
import { QIBLA, heading } from './compass.js';

const D = 4.3, H = 4.4, X = 9.2, Z = 11.5, C = [-31.7, -9];      // tinggi pelat, tinggi dinding, setengah lebar dan setengah panjang bangunan, titik tengah
const [ux, uz] = heading(QIBLA), YAW = Math.atan2(ux, uz);
/** Titik di bangunan, sejajar pelat. */
const L = (x, z) => [C[0] + x, C[1] + z];
/** Titik menurut kiblat (a = ke kiri imam, b = ke arah kiblat) menjadi [x, z] di model. */
const P = (a, b) => [C[0] + uz * a + ux * b, C[1] - ux * a + uz * b];
/** Rentang a pada garis saf b, di dalam kotak |x| <= x1 dan z0 <= z <= z1. */
const rentang = (b, x1, z0, z1) => [[uz, b * ux, -x1, x1], [-ux, b * uz, z0, z1]].reduce(([p, q], [k, c0, lo, hi]) => {
  if (Math.abs(k) < 1e-6) return c0 >= lo && c0 <= hi ? [p, q] : [0, -1];
  const [m, n] = [(lo - c0) / k, (hi - c0) / k].sort((u, v) => u - v); return [Math.max(p, m), Math.min(q, n)];
}, [-99, 99]);
/** Pelat persegi utuh [x0, x1, z0, z1] menutupi kedua tahap parkir; lubangnya hanya untuk dua tangga. */
const DECK = [-44.9, -18.35, -27.5, 7.5], T_ = .2;
const RIM = [[DECK[0], DECK[3]], [DECK[1], DECK[3]], [DECK[1], DECK[2]], [DECK[0], DECK[2]]];
/** Tangga [x0, x1, z kaki, z puncak]: yang depan dari selasar, yang belakang langsung dari jalan kaki di depan dome. */
const STAIRS = [[-44.45, -42.35, 1.9, -5.6], [-21.05, -18.95, -27.3, -20.1]], STEPS = 25;
/** Pagar lubang tangga, terbuka hanya di puncaknya. */
const WELLS = [[[-44.55, 1.9], [-42.25, 1.9], [-42.25, -5.6]], [[-21.15, -27.36], [-21.15, -20.1]]];
/** Tiang berbaris lurus; baris dan kolom terluar rata dengan tepi pelat, jadi tiap sudut pelat tepat di atas tiang. */
const COLUMNS = [DECK[0] + T_, -34.5, -27.7, DECK[1] - T_].flatMap(x => [DECK[3] - T_, -.6, -8.4, -16.2, -21.3, DECK[2] + T_].map(z => [x, z]));
/** Pilar keliling bawah, memakai model pilar dan lengkungan gedung utama. Angkanya letak pilar di tiap sisi; jaraknya mengikuti garis petak parkir. */
const SISI = {
  depan: [-44.7, -42.15, -39.6, -37.05, -34.5, -32.25, -29.95, -27.7, -25.4, -23.1, -20.8, -18.55],
  belakang: [-44.7, -42.5, -40.1, -37.7, -34.5, -32.1, -30.1, -27.7, -25.5, -23.4, -21.3, -18.55],
  samping: [-.6, -3.2, -5.8, -8.4, -11, -13.6, -16.2, -18.75, -21.3],
};
/** Bukaan kendaraan di sisi kanan hanya satu, di depan dan lebar, untuk mobil dan motor. Jangan tambah bukaan kecil di tengah: motor yang keluar dari balik kerawang tidak terlihat mobil di jalur samping. */
const KIRI = [...SISI.samping, -24.3, -27.3], KANAN = [7.3, 1.9, ...KIRI], BUKA_KANAN = [7.3]; // gerbang kanan dan kiri sama: dari pilar sudut sampai z 1,9
/** Ukiran bintang delapan yang sambung-menyambung; s = ukuran satu motif di kanvas. */
const ukir = (g, s, garis, tebal) => {
  const bintang = (x, y, R, q = .7654) => { g.beginPath(); for (let i = 0; i <= 16; i++) { const a = i * Math.PI / 8, k = i % 2 ? R * q : R; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * k, y + Math.sin(a) * k); } g.closePath(); g.stroke(); };
  g.strokeStyle = garis; g.lineJoin = 'miter'; g.lineWidth = s * tebal; const m = s / 2;
  bintang(m, m, s * .5); g.lineWidth = s * tebal * .75; bintang(m, m, s * .27); bintang(m, m, s * .12, .55);
  for (let i = 0; i < 8; i++) { const a = (i + .5) * Math.PI / 4; g.beginPath(); g.moveTo(m + Math.cos(a) * s * .205, m + Math.sin(a) * s * .205); g.lineTo(m + Math.cos(a) * s * .385, m + Math.sin(a) * s * .385); g.stroke(); }
  for (const x of [0, s]) for (const y of [0, s]) { bintang(x, y, s * .15); const a = Math.atan2(m - y, m - x); g.beginPath(); g.moveTo(x + Math.cos(a) * s * .15, y + Math.sin(a) * s * .15); g.lineTo(x + Math.cos(a) * s * .215, y + Math.sin(a) * s * .215); g.stroke(); }
};
const WC = { x0: -44.7, x1: -36.3, z0: -27.3, z1: -23.9, mid: -40.5, doors: [[-43.6, -42.4], [-39.2, -38]], bilik: 4 };
/** KIBLAT = muka deretan lemari mihrab: semaju mungkin ke arah kiblat, asal deretannya cukup lebar dan di baliknya masih ada tempat simpan. */
const CERUK = 1, LEMARI = .6, UJUNG = Math.abs(ux) * X + Math.abs(uz) * Z;
const KIBLAT = (() => { let b = UJUNG - 2.3; for (; b > 0; b -= .05) { const [p, q] = rentang(b, X, -Z, Z); if (q - p >= 11.5) break; } return b; })();
/** Deretan lemari [a0, a1] di dalam dinding, dan letak ceruk imam: di tengah ruang, kecuali lemarinya jadi timpang. */
const [LM0, LM1] = [KIBLAT, KIBLAT + LEMARI].map(b => rentang(b, X - .16, -Z + .16, Z - .16)).reduce(([p, q], [m, n]) => [Math.max(p, m), Math.min(q, n)]);
const IMAM = Math.round(Math.max(LM0 + 4, Math.min(LM1 - 4, 0)) / .6) * .6 || 0;
/** Lemari per modul [a0, a1, pintu]; satu modul di sisi sudut ruang dibiarkan jadi pintu ke tempat simpan. */
const MODUL = (() => {
  const sudut = (ux < 0 ? -X : X) * uz - (uz < 0 ? -Z : Z) * ux, kiri = sudut > IMAM || LM0 > IMAM - 3.2;
  return [[LM0, IMAM - 1.3, false], [IMAM + 1.3, LM1, true]].flatMap(([p, q, k]) => { const n = Math.max(1, Math.round((q - p) / .95)), d = (q - p) / n; return Array.from({ length: n }, (_, i) => [p + i * d, p + (i + 1) * d, k === kiri && (k ? i === 1 : i === n - 2)]); });
})();
const DOORS = { back: [-5.6, 0, 5.6], samping: [-7.6, 1.4] }, WINDOWS = { depan: [-6.6, -3.3, 0, 3.3, 6.6], samping: [-4.6, -1.6, 4.4, 7.4] }; // sisi kiri dan kanan kembar
const SAF = Array.from({ length: 24 }, (_, k) => KIBLAT - 1.15 - k * 1.2).filter(b => b > -UJUNG), POSTS = [-7, -2.8, 2.8, 7];
/** Empat menara [x, z] menyatu dengan sudut bangunan; M_ = setengah lebar badannya. */
const MENARA = [-X + .3, X - .3].flatMap(x => [-Z + .3, Z - .3].map(z => [x, z])), M_ = .6;
/** Tempat tiap jemaah [a, b]: saf berjarak 1,2 m, lebar 60 cm per orang; depan pintu dan lorong belakang dikosongkan. */
const pintuSamping = [-X, X].flatMap(x => DOORS.samping.map(z => L(x, z)));
const SPOTS = SAF.flatMap(b => { const [p, q] = rentang(b, X - .45, -Z + 1.6, Z - .45), out = []; for (let n = Math.ceil(p / .6); n * .6 <= q; n++) out.push([n * .6, b]); return out; }).filter(([a, b]) => { const [x, z] = P(a, b); return pintuSamping.every(([u, w]) => Math.hypot(x - u, z - w) > 1.3) && MENARA.every(([p, q]) => Math.abs(x - C[0] - p) > M_ + .3 || Math.abs(z - C[1] - q) > M_ + .3); });
/** Sekat saf wanita: di belakang sekitar tiga perempat jemaah, bercelah di tengah dan berhenti sebelum lorong pintu belakang. */
const DIVIDER = SAF.find(b => SPOTS.filter(p => p[1] >= b - .01).length > SPOTS.length * .76) - .6;
const SEKAT = (([a, b], m = (a + b) / 2) => [[a + .15, m - .7], [m + .7, b - .15]])(rentang(DIVIDER, X, -Z + 2.3, Z));
/* ---------- Tahap 2: lantai atas ---------- */
/** Balkon berbentuk U setinggi lantai 3 gedung; tengahnya kosong di bawah kubah. VX, VZ, VD = tepi kosongnya: kiri-kanan, belakang, dan ujung depan kedua sayap. */
const H2 = 8, LT = 4.3, VX = 4.6, VZ = -3.6, VD = 4.6;
/** Dua tangga kembar di dalam, mulai tepat di samping pintu depan kiri dan kanan: x tepi dalam, z kaki, z puncak. */
const NAIK = { x: 7.85, z0: .3, z1: -6.5 };
const TIANG = [[-VX, VZ], [0, VZ], [VX, VZ], ...[-VX, VX].flatMap(x => [[x, (VZ + VD) / 2], [x, VD]])];
/** Apakah titik di lantai atas bisa dipakai salat; m = jarak dari tepi. */
const diAtas = (x, z, m) => { const u = Math.abs(x); return u < X - .12 - m && z > -Z + .12 + m && z < VD - .3 - m && (u > VX + .3 + m || z < VZ - .3 - m) && !(u > NAIK.x - .1 - m && z < NAIK.z0 + .1 + m && z > NAIK.z1 - 1.1) && !(u > X - .9 - m && z < -Z + .9 + m); };
const lokal = (a, b) => { const [x, z] = P(a, b); return [x - C[0], z - C[1]]; };
const ATAS = SAF.flatMap(b => Array.from({ length: 61 }, (_, i) => [(i - 30) * .6, b])).filter(([a, b]) => diAtas(...lokal(a, b), .3));
/** Lantai bawah di tahap 2: tangga dan tiang balkon mengambil beberapa tempat. */
const bebas = ([a, b]) => { const [x, z] = lokal(a, b); return !(Math.abs(x) > NAIK.x - .4 && z < NAIK.z0 + .4 && z > NAIK.z1 - .4) && !(Math.abs(x) > 6.9 && z > NAIK.z0 - .2 && z < 3.2) && // jalan dari pintu ke tangga wanita
  TIANG.every(([u, w]) => Math.hypot(x - u, z - w) > .5); };
export const MASJID = { kapasitas: SPOTS.length, kapasitas2: SPOTS.filter(bebas).length + ATAS.length, toilet: WC.bilik * 2, mobil: 3, motor: -1, area: RIM };

/** Posisi di tangga masjid: { lo: lantai bawahnya, s: 0 = kaki, 1 = puncak }, null = di luar tangga. Tangga ke lantai atas hanya ada di tahap 2. */
export function masjidStep(x, z, floor, dua) {
  const cari = (lo, x0, x1, a, b) => { if (floor !== lo && floor !== lo + 1 || x <= x0 || x >= x1) return null; const s = (z - a) / (b - a); return s >= 0 && s <= 1 ? { lo, s } : null; };
  for (const [x0, x1, a, b] of STAIRS) { const t = cari(1, x0, x1, a, b); if (t) return t; }
  if (dua) for (const s of [-1, 1]) { const [p, q] = [C[0] + s * NAIK.x, C[0] + s * X].sort((a, b) => a - b), t = cari(2, p, q, C[1] + NAIK.z0, C[1] + NAIK.z1); if (t) return t; }
  return null;
}
/** Garis yang tidak bisa ditembus di lantai masjid: pagar tepi, dinding, dan sekat. */
const wall = (from, to, gaps, at) => { const out = []; let p = from; for (const [a, b] of gaps) { out.push([at(p), at(a)]); p = b; } out.push([at(p), at(to)]); return out; };
const gapOf = c => [c - 1, c + 1];
const KAKI = MENARA.flatMap(([x, z]) => { const a = x - Math.sign(x) * M_, b = z - Math.sign(z) * M_; return [[L(a, Math.sign(z) * Z), L(a, b)], [L(a, b), L(Math.sign(x) * X, b)]]; });
const DASAR = [
  ...RIM.map((p, i) => [p, RIM[(i + 1) % 4]]), ...WELLS.flatMap(w => w.slice(1).map((p, i) => [w[i], p])),
  [L(-X, Z), L(X, Z)], ...wall(-X, X, DOORS.back.map(gapOf), x => L(x, -Z)), ...[-X, X].flatMap(x => wall(-Z, Z, DOORS.samping.map(gapOf), z => L(x, z))),
  ...MODUL.filter(m => !m[2]).flatMap(([p, q]) => [[P(p, KIBLAT), P(q, KIBLAT)], [P(p, KIBLAT + LEMARI), P(q, KIBLAT + LEMARI)], [P(p, KIBLAT), P(p, KIBLAT + LEMARI)], [P(q, KIBLAT), P(q, KIBLAT + LEMARI)]]),
  ...[-1, 1].flatMap(q => [[P(IMAM + q, KIBLAT), P(IMAM + q, KIBLAT + .43)], [P(IMAM + q, KIBLAT + .43), P(IMAM + q * .6, KIBLAT + 1.25)], [P(IMAM + q * 1.3, KIBLAT), P(IMAM + q * 1.3, KIBLAT + 1.6)]]), [P(IMAM - .6, KIBLAT + 1.25), P(IMAM + .6, KIBLAT + 1.25)], [P(IMAM - 1.3, KIBLAT + 1.6), P(IMAM + 1.3, KIBLAT + 1.6)],
  ...[[WC.x0, WC.x0, WC.z0, WC.z1], [WC.mid, WC.mid, WC.z0, WC.z1], [WC.x1, WC.x1, WC.z0, WC.z1]].map(([a, b, p, q]) => [[a, p], [b, q]]),
  ...wall(WC.x0, WC.x1, WC.doors, x => [x, WC.z1]), [[WC.x0, WC.z0 + 1.4], [WC.x1, WC.z0 + 1.4]], [[-44.3, -23], [-44.3, -17.4]], ...KAKI,
  ...POSTS.map(x => [L(x, -Z - 1.35), L(x + .01, -Z - 1.35)]), // tiang serambi
];
const SUSUR = [-1, 1].map(s => [L(s * NAIK.x, NAIK.z0), L(s * NAIK.x, NAIK.z1)]); // pegangan di sisi dalam tangga
export const MASJID_LINES = { satu: [...DASAR, ...SEKAT.map(([a, b]) => [P(a, DIVIDER), P(b, DIVIDER)])], dua: [...DASAR, ...SUSUR] };
/** Lantai atas: daerah yang bisa dijalani dan garis pembatasnya. */
const U_ = [[-X, -Z], [X, -Z], [X, VD], [VX, VD], [VX, VZ], [-VX, VZ], [-VX, VD], [-X, VD]].map(q => L(...q));
export const MASJID_ATAS = { poly: U_, lines: [...U_.map((p, i) => [p, U_[(i + 1) % U_.length]]), ...KAKI.slice(0), ...SUSUR, ...[-1, 1].map(s => [L(s * NAIK.x, NAIK.z0), L(s * X, NAIK.z0)])] };
export const MASJID_ROOMS = [
  { id: 'wudu-masjid', floor: 2, phase: 'T', name: 'Wudu dan toilet masjid', desc: 'Toilet pria dan wanita terpisah, empat bilik masing-masing, dengan keran wudu di dalamnya. Ada juga deretan keran wudu terbuka di sebelahnya.', rect: [WC.x0, WC.x1, WC.z0, WC.z1], spawn: [-41.5, -22.3], look: [-41.5, -26] },
  { id: 'masjid', floor: 2, phase: 'c', name: 'Masjid', desc: `Masjid di atas parkiran, di antara kedua gedung dan dekat jalan raya supaya warga juga mudah datang. Bangunannya kotak sejajar gedung dan bagian dalamnya ruang kosong tanpa tembok. Mihrabnya dari lemari custom yang bisa digeser, jadi saf dan area imam tinggal mengikuti arah kiblat di lokasi. Perabot masjid disimpan di lemari dan di baliknya. Di dalamnya muat ${SPOTS.length} orang, dengan saf wanita di belakang sekat rendah; serambinya dipakai saat Jumat. Naiknya lewat dua tangga: di depan dari selasar tengah, di belakang langsung dari jalan kaki di depan dome. Yang memakai kursi roda salat di musala lantai 1, yang punya ramp.`, rect: [C[0] - X, C[0] + X, C[1] - Z, C[1] + Z], spawn: P(0, -3.9), look: P(0, 6) },
  { id: 'masjid', floor: 2, phase: 'f', name: 'Masjid lantai bawah', desc: `Ruang salat utama untuk ${SPOTS.filter(bebas).length} orang. Setelah lantai atas jadi, saf wanita pindah ke atas dan sekatnya tidak diperlukan lagi. Mihrab, lemari, dan saf tetap bisa digeser mengikuti arah kiblat.`, rect: [C[0] - X, C[0] + X, C[1] - Z, C[1] + Z], spawn: P(0, -3.9), look: P(0, 6) },
  { id: 'masjid-atas', floor: 3, phase: 'f', name: 'Masjid lantai atas', desc: `Balkon berbentuk U untuk ${ATAS.length} jemaah wanita, menghadap ruang kosong di bawah kubah supaya imam tetap terlihat. Naiknya lewat dua tangga sendiri, tepat di samping pintu depan kiri dan kanan.`, luas: 2 * X * (Z + VZ) + 2 * (X - VX) * (VD - VZ), rect: [C[0] - X, C[0] + X, C[1] - Z, C[1] + Z], spawn: L(0, -8.4), look: L(0, 6) },
];

export function buildMasjid({ at, raw, box, cyl, add, T, THREE, mat, c, road, block, hang, balustrade, motor, paints, crowd, M, texture, column, scallop }) {
  const on = (l, fn, p = 'T') => at(l, p, () => raw(fn)), PI = Math.PI;
  /** Balok dan bentuk di dalam masjid; y dihitung dari lantai masjid. Yang berawalan k mengikuti arah kiblat, sisanya sejajar bangunan. */
  const balok = (at2, yaw) => (a0, a1, y0, y1, b0, b1, m) => { const [x, z] = at2((a0 + a1) / 2, (b0 + b1) / 2); add(new THREE.BoxGeometry(a1 - a0, y1 - y0, b1 - b0), m, T(x, D + (y0 + y1) / 2, z, yaw)); };
  const taruh = (at2, yaw) => (geo, m, a, y, b, ry = 0) => { const [x, z] = at2(a, b); add(geo, m, T(x, D + y, z, yaw + ry)); };
  const rbox = balok(L, 0), put = taruh(L, 0), kbox = balok(P, YAW), kput = taruh(P, YAW);
  const post = (a, b, y0, y1, r0, r1, m, n = 16) => put(new THREE.CylinderGeometry(r1, r0, y1 - y0, n), m, a, (y0 + y1) / 2, b);
  const gold = c.books[2];

  /* ---------- Di parkiran: tiang, tangga, dan petak yang berubah ---------- */
  on('site', () => {
    const tepi = ([x, z]) => x < DECK[0] + 1 || x > DECK[1] - 1 || z < DECK[2] + 1 || z > DECK[3] - 1;
    for (const [x, z] of COLUMNS) if (!tepi([x, z])) column(x, z, 0, D - .6, c.wall, T_); // pilar tepi digambar bersama lengkungannya
    for (const [x0, x1, a, b] of STAIRS) {
      const d = (b - a) / STEPS; for (let i = 0; i < STEPS; i++) { const [p, q] = [a + i * d, b].sort((m, n) => m - n), y = D / STEPS; box(x0, x1, i * y, (i + 1) * y, p, q, c.tile); const e = a + i * d; box(x0 + .1, x1 - .1, (i + 1) * y, (i + 1) * y + .006, Math.min(e, e + Math.sign(d) * .05), Math.max(e, e + Math.sign(d) * .05), c.accent); }
      for (const x of [x0 + .06, x1 - .06]) { balustrade([[x, D / STEPS, a], [x, D, b]], c.wall, { gap: .36, post: 2.5 }); block(1, x - .06, x + .06, Math.min(a, b), Math.max(a, b)); }
    }
    for (let i = 0; i < 9; i++) { const z = 1.45 - i * .82; box(-42.25, -40.3, .024, .034, z - .39, z + .39, road.paver); if (i % 4 !== 2) motor(-41.28, z, i % 2 ? 0 : PI, paints[(i * 3 + 1) % 5]); } // tiga petak mobil di samping tangga jadi petak motor
    for (const x of [-38, -23.8]) for (const z of [4, -3, -10, -17, -24.5]) box(x - .08, x + .08, D - .68, D - .63, z - 1, z + 1, c.lamp);
    for (const [x, z, ry] of [[-43.4, 2.02, 0], [-20, -27.45, PI]]) hang('Naik ke masjid', x, 2.75, z, .3, ry, 'siteT');
    for (const x of [-44.2, -42.6]) cyl(x, 2.9, D - .6, 1.98, .03, .03, c.frame, 8); for (const x of [-20.8, -19.2]) cyl(x, 2.9, D - .6, -27.41, .03, .03, c.frame, 8); for (const x of [-23.7, -37.7]) cyl(x, 2.55, D - .6, -21.27, .03, .03, c.frame, 8); // gantungan papan, pengganti atap motor
  });

  /* ---------- Keliling bawah: pilar, lengkungan bergerigi, dan kerawang bintang ---------- */
  const TOP = D - .6, kerawang = M({ map: texture(512, .8, (g, n) => ukir(g, n, '#1f6b52', .05)), alphaTest: .4, roughness: .6 }), pita = M({ map: texture(256, .42, (g, n) => { g.fillStyle = '#1f6b52'; g.fillRect(0, 0, n, n); ukir(g, n, '#e0b95a', .055); }), roughness: .6 });
  /** Satu ruas antara dua pilar; s = sisi: sumbu 'x' (depan/belakang) atau 'z' (samping), at0 = letak sisinya, luar = arah keluar. */
  const ruas = (axis, at0, luar, p, q, buka) => {
    const pt = t => axis === 'x' ? [t, at0] : [at0, t], [a, b] = [Math.min(p, q), Math.max(p, q)], L = b - a; scallop(pt(a), pt(b), TOP, L > 4 ? 1.15 : L > 1.2 ? 1.25 : .7, L > 4 ? 13 : L > 1.2 ? 7 : 3, c.wall); if (buka) return;
    const o = at0 + luar * .085, kotak = (y0, y1, t, m) => axis === 'x' ? box(a, b, y0, y1, o - t, o + t, m) : box(o - t, o + t, y0, y1, a, b, m);
    kotak(0, .45, .08, c.wall); kotak(.45, .52, .11, c.accent); for (const d of [-.02, .02]) { const g = new THREE.PlaneGeometry(L, TOP - .6); add(g, kerawang, axis === 'x' ? T((a + b) / 2, (TOP + .44) / 2, o + d) : T(o + d, (TOP + .44) / 2, (a + b) / 2, PI / 2)); }
    axis === 'x' ? block(1, a, b, o - .03, o + .03) : block(1, o - .03, o + .03, a, b); // di tengah ketebalan lengkungan, supaya geriginya terlihat dari luar dan moncong mobil tidak menembus
  };
  const baris = (axis, at0, luar, list, buka = []) => list.slice(1).forEach((q, i) => ruas(axis, at0, luar, list[i], q, buka.includes(list[i])));
  const [kiri, kanan, belakang, depan] = [DECK[0] + T_, DECK[1] - T_, DECK[2] + T_, DECK[3] - T_];
  on('site', () => {
    const pilar = new Map(); for (const [list, f] of [[SISI.depan, t => [t, depan]], [SISI.belakang, t => [t, belakang]], [KANAN, t => [kanan, t]], [[...KIRI, 7.3, 1.9], t => [kiri, t]]]) for (const t of list) pilar.set(f(t).join(), f(t));
    for (const [x, z] of pilar.values()) column(x, z, 0, TOP, c.wall, T_);
    baris('x', depan, 1, SISI.depan.slice(1)); baris('x', belakang, -1, SISI.belakang, [-21.3]); // ruas terakhir terbuka: pintu tangga dari jalan kaki dome
    baris('z', kanan, 1, KANAN, BUKA_KANAN); baris('z', kiri, -1, [1.9, ...KIRI]);
    for (const l of [D - .55, D - .1]) for (const [i, [x, z]] of RIM.entries()) { const [u, w] = RIM[(i + 1) % 4], e = .03; box(Math.min(x, u) - e, Math.max(x, u) + e, l, l + .05, Math.min(z, w) - e, Math.max(z, w) + e, c.wall); }
    for (const [x, z, ry, L] of [[(DECK[0] + DECK[1]) / 2, DECK[3] + .012, 0, DECK[1] - DECK[0]], [(DECK[0] + DECK[1]) / 2, DECK[2] - .012, PI, DECK[1] - DECK[0]], [DECK[1] + .012, (DECK[2] + DECK[3]) / 2, PI / 2, DECK[3] - DECK[2]], [DECK[0] - .012, (DECK[2] + DECK[3]) / 2, -PI / 2, DECK[3] - DECK[2]]]) add(new THREE.PlaneGeometry(L, .4), pita, T(x, D - .3, z, ry)); // pita ukiran di tepi lantai
  });
  at('site', 'Z', () => raw(() => { ruas('z', kiri, -1, 1.9, 7.3, true); baris('x', depan, 1, SISI.depan.slice(0, 2), [SISI.depan[0]]); })); // pintu dari selasar, lurus ke tangga masjid
  at('site', 'Y', () => raw(() => { baris('x', depan, 1, SISI.depan.slice(0, 2)); column(kiri, 4.6, 0, TOP, c.wall, T_); baris('z', kiri, -1, [7.3, 4.6, 1.9]); }));

  // Dinding berlengkung: shape digambar tegak lalu diputar ke tiap sisi
  const arch = (q, w, y0, spring) => { const r = w / 2; return s => { s.moveTo(q + r, y0); s.lineTo(q + r, spring); s.absarc(q, spring, r, 0, PI, false); s.lineTo(q - r, y0); s.closePath(); return s; }; };
  const side = (a, b, ry, w, doors, windows, y0 = 0, tinggi = H, naik = 0) => {
    const s = new THREE.Shape([[-w, y0], [w, y0], [w, tinggi], [-w, tinggi]].map(q => new THREE.Vector2(...q))), lay = (g, m) => put(g, m, a, naik, b, ry);
    for (const q of doors) s.holes.push(arch(q, 2, .01, 2)(new THREE.Path())); for (const q of windows) s.holes.push(arch(q, 1.5, .7, 2.3)(new THREE.Path()));
    lay(new THREE.ExtrudeGeometry(s, { depth: .24, bevelEnabled: false, curveSegments: 14 }).translate(0, 0, -.12), c.wall);
    for (const q of windows) { lay(new THREE.ShapeGeometry(arch(q, 1.5, .7, 2.3)(new THREE.Shape()), 14), c.pane); for (const d of [-.05, .05]) lay(new THREE.ShapeGeometry(arch(q, 1.5, .7, 2.3)(new THREE.Shape()), 14).translate(0, 0, d), kerawang); lay(new THREE.BoxGeometry(1.8, .1, .36).translate(q, .66, 0), c.wall); }
    for (const [q, r, y] of [...doors.map(q => [q, 1.08, 2]), ...windows.map(q => [q, .83, 2.3])]) lay(new THREE.TorusGeometry(r, .07, 8, 22, PI).translate(q, y, 0).scale(1, 1, 2.2), c.accent);
  };

  /* ---------- Pelat, serambi, dan ruang salat ---------- */
  on('f2', () => {
    const slab = new THREE.Shape(RIM.map(([x, z]) => new THREE.Vector2(x, -z))); for (const [x0, x1, a, b] of STAIRS) slab.holes.push(new THREE.Path([[x0 - .05, -a], [x1 + .05, -a], [x1 + .05, -b], [x0 - .05, -b]].map(q => new THREE.Vector2(...q))));
    for (const [y, d, m] of [[D - .6, .58, c.wall], [D - .02, .02, c.tile]]) add(new THREE.ExtrudeGeometry(slab, { depth: d, bevelEnabled: false }).rotateX(-PI / 2), m, T(0, y, 0));
    const inset = ([x, z]) => [x + (x < C[0] ? .14 : -.14), D, z + (z < C[1] ? .14 : -.14)];
    balustrade([...RIM, RIM[0]].map(inset), c.wall, { gap: .36 }); for (const w of WELLS) balustrade(w.map(([x, z]) => [x, D, z]), c.wall, { gap: .36 });
    side(0, Z, 0, X, [], WINDOWS.depan); side(0, -Z, 0, X, DOORS.back, []); side(-X, 0, -PI / 2, Z, DOORS.samping, WINDOWS.samping); side(X, 0, -PI / 2, Z, DOORS.samping, WINDOWS.samping);
    for (const [x, z] of MENARA) { rbox(x - M_, x + M_, 0, H + .25, z - M_, z + M_, c.wall); rbox(x - M_ - .06, x + M_ + .06, 0, .3, z - M_ - .06, z + M_ + .06, c.accent); } // kaki menara
    for (const q of [-1, 1]) { const tepi = n => [q * (n + .1), q * (n + .18)].sort((m, k) => m - k); rbox(-X - .16, X + .16, H - .35, H - .22, ...tepi(Z), c.accent); rbox(...tepi(X), H - .35, H - .22, -Z, Z, c.accent); }
    // Karpet menutup seluruh ruang, garis safnya mengikuti kiblat
    rbox(-X + .12, X - .12, 0, .02, -Z + .12, Z - .12, c.rug);
    for (const b of SAF) { const [p, q] = rentang(b + .52, X - .2, -Z + 1.5, Z - .2); if (q > p) kbox(p, q, .02, .026, b + .52, b + .57, c.lamp); }
    // Lemari custom: perabot lepas, tidak menempel ke dinding maupun plafon
    const TL = 2.5, K = KIBLAT, belakangL = K + LEMARI;
    for (const [p, q, pintu] of MODUL) {
      const m = (p + q) / 2, w = (q - p) / 2; kbox(p, q, TL, TL + .1, K - .05, belakangL + .03, c.accent);
      if (pintu) { kbox(p, q, 2.12, TL, K + .02, belakangL, c.oak); const [x, z] = P(m, K - .02); hang('Simpan perabot', x, D + 2.3, z, .16, YAW + PI, 'f2T'); continue; }
      kbox(p, q, .1, TL, K + .02, belakangL, c.oak); kbox(p, q, 0, .1, K + .08, belakangL, c.dark);
      for (const s of [-1, 1]) { const [u, v] = [m + s * .02, m + s * (w - .03)].sort((a, b) => a - b); kbox(u, v, .16, .98, K - .005, K + .03, c.desk ?? c.oak); kbox(u, v, 1.04, TL - .06, K - .005, K + .03, c.desk ?? c.oak); kput(new THREE.PlaneGeometry(v - u - .1, TL - 1.2), pita, (u + v) / 2, 1.76, K - .01, PI); for (const y of [.8, 1.25]) kbox(m + s * .05 - .012, m + s * .05 + .012, y, y + .14, K - .04, K - .005, gold); }
    }
    // Bingkai mihrab di tengah deretan lemari
    const TM = 3.45, muka = new THREE.Shape([[-1.3, 0], [1.3, 0], [1.3, TM], [-1.3, TM]].map(q => new THREE.Vector2(...q))); muka.holes.push(arch(0, CERUK * 2, .01, 2)(new THREE.Path()));
    kput(new THREE.ExtrudeGeometry(muka, { depth: .12, bevelEnabled: false, curveSegments: 16 }), c.oak, IMAM, 0, K - .04); kbox(IMAM - 1.38, IMAM + 1.38, TM, TM + .1, K - .1, K + 1.66, c.accent); kput(new THREE.PlaneGeometry(2.5, .3), pita, IMAM, TM - .17, K - .05, PI);
    // Ceruk imam: panel lengkung berukir, atasnya setengah kubah, bingkainya keemasan
    const ceruk = K + .43, lurus = [K + .08, ceruk]; kput(new THREE.CylinderGeometry(CERUK, CERUK, 2, 28, 1, true, -PI / 2, PI), pita, IMAM, 1, ceruk); kput(new THREE.SphereGeometry(CERUK, 28, 12, 0, PI, 0, PI / 2), c.accent, IMAM, 2, ceruk); kput(new THREE.TorusGeometry(CERUK, .035, 8, 28, PI).rotateX(PI / 2), gold, IMAM, 2, ceruk);
    kput(new THREE.CylinderGeometry(CERUK, CERUK, lurus[1] - lurus[0], 20, 1, true, -PI / 2, PI).rotateX(-PI / 2), c.accent, IMAM, 2, (lurus[0] + lurus[1]) / 2); for (const q of [-1, 1]) kbox(IMAM + Math.min(q, q * 1.04), IMAM + Math.max(q, q * 1.04), 0, 2, ...lurus, c.oak);
    kput(new THREE.TorusGeometry(1.06, .07, 8, 26, PI), gold, IMAM, 2, K - .07); for (const a of [-1.06, 1.06]) kput(new THREE.CylinderGeometry(.07, .07, 2, 10), gold, IMAM + a, 1, K - .07);
    for (const q of [-1, 1]) kbox(IMAM + Math.min(q * 1.24, q * 1.3), IMAM + Math.max(q * 1.24, q * 1.3), 0, TM, K + .08, K + 1.6, c.oak); kbox(IMAM - 1.3, IMAM + 1.3, 0, TM, K + 1.54, K + 1.6, c.oak);
    { const [x, z] = P(IMAM, K + .38); crowd.push({ f: 2, x, z, y: D + .03, yaw: YAW, stand: true, phase: 'T', wanita: false }); } // imam
    for (let i = 0; i < 3; i++) kbox(IMAM - 2.4, IMAM - 1.45, 0, .25 * (i + 1), K - .75 + i * .22, K - .06, c.oak); for (const a of [-2.4, -1.5]) kbox(IMAM + a, IMAM + a + .05, 0, 1.5, K - .4, K - .06, c.oak); // mimbar kayu di kanan imam
    // Tempat simpan di balik lemari: perabot merapat ke dinding luar di sudut arah kiblat; yang tidak muat di sudut itu tidak digambar
    { const sx = ux < 0 ? -1 : 1, sz = uz < 0 ? -1 : 1, lokal = (x, z) => [x * uz - z * ux, x * ux + z * uz];
      const muat = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x0, z1], [x1, z1]].every(q => { const [a, b] = lokal(...q); return b > belakangL + .15 && (Math.abs(a - IMAM) > 1.4 || b > K + 1.7); });
      const isi = (x0, x1, z0, z1, gambar) => { const [p, q] = [sx * (X - x0), sx * (X - x1)].sort((a, b) => a - b), [u, v] = [sz * (Z - z0), sz * (Z - z1)].sort((a, b) => a - b); if (muat(p, q, u, v)) gambar(p, q, u, v); };
      isi(1.1, 2.9, .14, .66, (p, q, u, v) => { for (let i = 0; i < 6; i++) rbox(p, q, .05 + i * .12, .13 + i * .12, u, v, i % 2 ? c.fabric : c.dark); });                                      // kursi lipat bertumpuk
      isi(3.1, 5.1, .14, .74, (p, q, u, v) => { for (const [y, w] of [[.13, .14], [.13, .42], [.37, .28]]) put(new THREE.CylinderGeometry(.13, .13, q - p, 14).rotateZ(PI / 2), c.accent, (p + q) / 2, y, sz > 0 ? v - w : u + w); }); // gulungan karpet
      isi(.14, .7, 1.1, 1.7, (p, q, u, v) => { rbox(p, q, 0, 1.5, u, v, c.dark); for (let i = 0; i < 4; i++) rbox(p - .01, q + .01, .2 + i * .3, .4 + i * .3, u + .06, v - .06, c.steel); });              // perangkat suara
      isi(.14, .6, 1.9, 3.7, (p, q, u, v) => { for (const y of [.1, .7, 1.3]) { rbox(p, q, y, y + .05, u, v, c.oak); for (let i = 0; i < 3; i++) rbox(p + .05, q - .05, y + .05, y + .4, u + .1 + i * .58, u + .55 + i * .58, [c.board, c.fabric, c.accent][i]); } for (const z of [u, v - .05]) rbox(p, q, 0, 1.8, z, z + .05, c.oak); }); // rak kotak perlengkapan
    }
    const jemaah = (f, phase, wanita) => ([a, b], i) => { const [x, z] = P(a, b); crowd.push({ f, x, z, y: (f > 2 ? D + LT : D) + .02, yaw: YAW, stand: true, phase, wanita, extra: i % 11 !== 4 }); };
    SPOTS.forEach((q, i) => { const w = q[1] < DIVIDER, b = bebas(q); jemaah(2, b && !w ? 'T' : 'c', w)(q, i); if (b && w) jemaah(2, 'f', false)(q, i); }); ATAS.forEach(jemaah(3, 'f', true)); // tahap 2: wanita pindah ke atas
    // Rak sepatu di samping pintu
    for (const a of [-2.8, 2.8]) { rbox(a - .9, a + .9, 0, .9, -Z - .5, -Z - .15, c.oak); for (const y of [.25, .55]) for (let i = 0; i < 6; i++) rbox(a - .8 + i * .28, a - .62 + i * .28, y, y + .09, -Z - .52, -Z - .3, [c.dark, c.fabric, c.board][i % 3]); }
    // Serambi pintu utama
    for (const a of POSTS) { post(a, -Z - 1.35, 0, 3.3, .14, .12, c.wall); post(a, -Z - 1.35, 0, .2, .2, .2, c.accent); }
    hang('Masjid', C[0], D + 3.72, C[1] - Z - 1.68, .5, PI, 'c2T'); hang('Masjid', C[0], D + 3.68, C[1] + Z + .2, .5, 0, 'f2T');
    // Keran wudu terbuka di serambi kiri
    box(-44.5, -44.35, D, D + 1.2, -23, -17.4, c.board); box(-44.35, -43.75, D, D + .03, -23, -17.4, c.path); box(-44.05, -43.95, D + .03, D + .035, -23, -17.4, c.dark);
    for (let i = 0; i < 7; i++) { const z = -22.6 + i * .8; box(-44.36, -44.18, D + .85, D + .9, z - .02, z + .02, c.steel); box(-44.21, -44.18, D + .76, D + .86, z - .02, z + .02, c.steel); }
    // Toilet pria dan wanita
    const { x0, x1, z0, z1, mid, doors, bilik } = WC, h = 2.7, w = (a, b, p, q, y = 0, top = h) => box(a, b, D + y, D + top, p, q, c.wall);
    w(x0, x1, z0, z0 + .12); w(x0, x0 + .12, z0, z1); w(x1 - .12, x1, z0, z1); w(mid - .06, mid + .06, z0, z1); for (const [[a], [b]] of wall(x0, x1, doors, x => [x, z1])) w(a, b, z1 - .12, z1); for (const [a, b] of doors) w(a, b, z1 - .12, z1, 2.1);
    for (const s of [x0 + .12, mid + .06]) for (let i = 0; i < bilik; i++) { const a = s + i * 1.01, zf = z0 + 1.4; if (i) box(a - .02, a + .02, D, D + 2, z0 + .12, zf, c.board); box(a + .08, a + .92, D + .1, D + 2, zf - .04, zf, c.accent); box(a + .3, a + .62, D, D + .42, z0 + .2, z0 + .8, c.board); box(a + .24, a + .68, D + .42, D + .8, z0 + .14, z0 + .32, c.board); }
    for (const [x, s] of [[x0 + .12, 1], [x1 - .12, -1]]) for (const z of [-25.4, -24.85, -24.3]) box(Math.min(x, x + s * .18), Math.max(x, x + s * .18), D + .85, D + .9, z - .02, z + .02, c.steel);
    hang('Wudu & toilet pria', -43, D + 2.4, z1 + .03, .2, 0, 'f2T'); hang('Wudu & toilet wanita', -38.6, D + 2.4, z1 + .03, .2, 0, 'f2T');
  });

  /* ---------- Atap, kubah, dan menara: ikut plafon lantai 2 supaya denahnya bisa dilihat ---------- */
  on('f2', () => {
    for (const [a0, a1] of SEKAT) { kbox(a0, a1, .1, 1.25, DIVIDER - .03, DIVIDER + .03, c.oak); kbox(a0, a1, 1.25, 1.3, DIVIDER - .06, DIVIDER + .06, c.accent); for (let a = a0 + .2; a < a1; a += 1.5) kbox(a, a + .06, .02, .1, DIVIDER - .22, DIVIDER + .22, c.dark); } // sekat berkaki, bisa digeser
  }, 'c');

  /* ---------- Tahap 2: tangga, balkon, dan dinding atas ---------- */
  on('f2', () => {
    const d = (NAIK.z1 - NAIK.z0) / STEPS, h = LT / STEPS, atasPelat = LT - .36;
    for (const s of [-1, 1]) {
      const [p, q] = [s * NAIK.x, s * (X - .1)].sort((a, b) => a - b);
      for (let i = 0; i < STEPS; i++) { const e = NAIK.z0 + i * d; rbox(p, q, i * h, (i + 1) * h, NAIK.z1, e, c.tile); rbox(p + .05, q - .05, (i + 1) * h, (i + 1) * h + .006, e - .05, e, c.accent); }
      const [x, z] = L(s * (NAIK.x + .07), 0); balustrade([[x, D + h, z + NAIK.z0], [x, D + LT, z + NAIK.z1]], c.wall, { gap: .36, post: 2.5 });
      hang('Naik ke saf wanita', L(s * (X - .15), 0)[0], D + 3.62, L(0, 1.4)[1], .2, -s * PI / 2, 'f2f');
    }
    for (const [x, z] of TIANG) column(...L(x, z), D, D + atasPelat, c.wall, .2);
    const ruas2 = (p, q) => scallop(L(...p), L(...q), D + atasPelat, 1, 11, c.wall), zm = (VZ + VD) / 2; ruas2([-VX, VZ], [0, VZ]); ruas2([0, VZ], [VX, VZ]);
    for (const x of [-VX, VX]) { ruas2([x, VZ], [x, zm]); ruas2([x, zm], [x, VD]); ruas2([x, VD], [Math.sign(x) * X, VD]); }
  }, 'f');
  on('f3', () => {
    const titik = l => l.map(([x, z]) => new THREE.Vector2(x, -z)), e = .06, u = new THREE.Shape(titik([[-X + e, -Z + e], [X - e, -Z + e], [X - e, VD], [VX, VD], [VX, VZ], [-VX, VZ], [-VX, VD], [-X + e, VD]]));
    for (const s of [-1, 1]) u.holes.push(new THREE.Path(titik([[s * NAIK.x, NAIK.z0], [s * (X - .1), NAIK.z0], [s * (X - .1), NAIK.z1], [s * NAIK.x, NAIK.z1]])));
    for (const [y, t, k] of [[LT - .36, .34, c.wall], [LT - .02, .02, c.rug]]) put(new THREE.ExtrudeGeometry(u, { depth: t, bevelEnabled: false }).rotateX(-PI / 2), k, 0, y, 0);
    for (const [w, x, z, ry] of [[VX * 2, 0, VZ + .012, 0], [VD - VZ, -VX + .012, (VZ + VD) / 2, PI / 2], [VD - VZ, VX - .012, (VZ + VD) / 2, -PI / 2], [X - VX, -(X + VX) / 2, VD + .012, 0], [X - VX, (X + VX) / 2, VD + .012, 0]]) put(new THREE.PlaneGeometry(w, .34), pita, x, LT - .19, z, ry); // pita ukiran di tepi balkon
    const pagar = l => balustrade(l.map(([x, z]) => { const [a, b] = L(x, z); return [a, D + LT, b]; }), c.wall, { gap: .36 }), r = .14, t = X - .2;
    pagar([[-t, VD - r], [-VX - r, VD - r], [-VX - r, VZ - r], [VX + r, VZ - r], [VX + r, VD - r], [t, VD - r]]); for (const s of [-1, 1]) pagar([[s * t, NAIK.z0 + .1], [s * (NAIK.x - .07), NAIK.z0 + .1], [s * (NAIK.x - .07), NAIK.z1]]);
    // Garis saf, dipotong di tepi balkon
    for (const b of SAF) { let p = null; for (let a = -19; a <= 19; a += .1) { const ada = diAtas(...lokal(a, b + .54), .02); if (ada && p === null) p = a; if (!ada && p !== null) { if (a - p > .6) kbox(p, a - .1, LT, LT + .006, b + .52, b + .57, c.lamp); p = null; } } }
    for (const [x, z] of [[-6.3, -9.5], [0, -9.5], [6.3, -9.5], [-6.3, -5.5], [0, -5.5], [6.3, -5.5], [-6.2, 2.2], [6.2, 2.2]]) rbox(x - .7, x + .7, LT - .41, LT - .36, z - .07, z + .07, c.lamp);
    // Dinding atas: jendelanya segaris dengan jendela dan pintu di bawahnya
    const t2 = H2 - LT, y0 = H - LT, sm = [...DOORS.samping, ...WINDOWS.samping]; side(0, Z, 0, X, [], WINDOWS.depan, y0, t2, LT); side(0, -Z, 0, X, [], WINDOWS.depan, y0, t2, LT); for (const x of [-X, X]) side(x, 0, -PI / 2, Z, [], sm, y0, t2, LT);
    for (const [x, z] of MENARA) rbox(x - M_, x + M_, H + .25, H2 + .25, z - M_, z + M_, c.wall);
    for (const q of [-1, 1]) { const tepi = n => [q * (n + .1), q * (n + .18)].sort((m, k) => m - k); rbox(-X - .16, X + .16, H2 - .35, H2 - .22, ...tepi(Z), c.accent); rbox(...tepi(X), H2 - .35, H2 - .22, -Z, Z, c.accent); }
  }, 'f');

  on('c2', () => { // atap serambi dan toilet
    rbox(-7.4, 7.4, 3.3, 3.45, -Z - 1.65, -Z, c.wall); rbox(-7.4, 7.4, 3.45, 3.55, -Z - 1.65, -Z - 1.5, c.accent);
    box(WC.x0 - .15, WC.x1 + .15, D + 2.7, D + 2.84, WC.z0 - .1, WC.z1 + .5, c.accent);
  });
  /** Atap datar, kubah, dan menara di atas dinding setinggi H; dh = selisihnya dari masjid satu lantai. */
  const atap = (H, dh) => {
    const r = 5.6, s = new THREE.Shape([[-X - .5, -Z - .5], [X + .5, -Z - .5], [X + .5, Z + .5], [-X - .5, Z + .5]].map(q => new THREE.Vector2(...q))); s.holes.push(new THREE.Path().absarc(0, 0, r, 0, PI * 2, true));
    put(new THREE.ExtrudeGeometry(s, { depth: .25, bevelEnabled: false, curveSegments: 40 }).rotateX(-PI / 2), c.wall, 0, H, 0);
    for (const q of [-1, 1]) { const tepi = n => [q * (n + .5), q * (n + .3)].sort((m, k) => m - k); rbox(-X - .5, X + .5, H + .25, H + .7, ...tepi(Z), c.wall); rbox(...tepi(X), H + .25, H + .7, -Z - .5, Z + .5, c.wall); }
    put(new THREE.CylinderGeometry(r + .1, r + .1, 1.1, 40, 1, true), c.wall, 0, H + .8, 0); put(new THREE.TorusGeometry(r + .12, .1, 8, 44).rotateX(PI / 2), gold, 0, H + 1.35, 0);
    for (let i = 0; i < 16; i++) { const a = i * PI / 8; put(new THREE.BoxGeometry(.5, .6, .06).translate(0, 0, r + .12).rotateY(a), c.lamp, 0, H + .82, 0); }
    const dome = (R, k) => new THREE.LatheGeometry(Array.from({ length: 22 }, (_, i) => { const t = i / 21; return new THREE.Vector2(Math.max(.001, R * Math.cos(t * PI / 2) * (1 + .1 * Math.sin(t * PI))), R * k * (Math.sin(t * PI / 2) * .9 + .1 * t ** 6)); }), 40);
    put(dome(r, 1.05), c.accent, 0, H + 1.35, 0);
    const top = H + 1.35 + r * 1.05; post(0, 0, top - .05, top + 1.3, .05, .03, gold, 10); for (const [y, q] of [[.15, .2], [.5, .14], [.78, .1]]) put(new THREE.SphereGeometry(q, 14, 10), gold, 0, top + y, 0); put(new THREE.TorusGeometry(.24, .045, 8, 24, PI * 1.5).rotateZ(PI * .75), gold, 0, top + 1.5, 0);
    /* keempat sudut atap ditempati menara */
    for (const [a, b] of [[0, 0], [-6, 7.4], [6, 1.5], [-6, -7.4], [6, -7.4]]) { const y = (a ? dh ? 3.5 : 3 : 3.4) + dh; post(a, b, y, a ? H : H + 1.3, .015, .015, c.dark, 6); put(new THREE.TorusGeometry(a ? .35 : .9, .035, 8, 28).rotateX(PI / 2), gold, a, y, b); for (let i = 0; i < (a ? 5 : 10); i++) { const t = i * 2 * PI / (a ? 5 : 10), q = a ? .35 : .9; put(new THREE.SphereGeometry(.07, 10, 8), c.lamp, a + Math.sin(t) * q, y + .1, b + Math.cos(t) * q); } }
    for (const [x, z] of [[3.6, 10.1], [7.6, 8.6]]) rbox(x - .8, x + .8, H - .06, H - .01, z - .08, z + .08, c.lamp);
    // Empat menara kembar, lebih tinggi dari kubah
    for (const [x, z] of MENARA) {
      const up = 11.4 + dh, m = (y0, y1, a, b, q, n = 8) => post(x, z, y0, y1, a, b, q, n);
      rbox(x - .66, x + .66, H + .7, H + .85, z - .66, z + .66, c.accent); rbox(x - M_, x + M_, H + .2, H + .7, z - M_, z + M_, c.wall); m(H + .85, up, .62, .52, c.wall); for (const y of [7 + dh, 9.2 + dh]) m(y, y + .12, .65, .65, c.accent);
      m(up, up + .2, .6, .98, c.wall); m(up + .2, up + .32, .98, .98, c.accent); for (let i = 0; i < 12; i++) { const t = i * PI / 6; post(x + Math.sin(t) * .9, z + Math.cos(t) * .9, up + .32, up + .95, .03, .03, c.wall, 6); } put(new THREE.TorusGeometry(.9, .045, 8, 24).rotateX(PI / 2), c.wall, x, up + .97, z);
      for (let i = 0; i < 8; i++) { const t = i * PI / 4; post(x + Math.sin(t) * .44, z + Math.cos(t) * .44, up + .32, up + 2.4, .055, .055, c.wall, 8); } m(up + .32, up + 2.2, .18, .18, c.lamp); m(up + 2.4, up + 2.58, .66, .66, c.accent, 16); put(dome(.6, 1.3), c.accent, x, up + 2.58, z); m(up + 3.3, up + 4.05, .04, .02, gold); put(new THREE.SphereGeometry(.1, 12, 8), gold, x, up + 3.6, z);
    }
  };
  on('c2', () => atap(H, 0), 'c'); on('c3', () => atap(H2, H2 - H), 'f');
}
