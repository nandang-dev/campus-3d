// Simulasi pentas seni tahunan di dome (fase 'z'): panggung, tata cahaya, penampil, dan penonton yang datang sampai pulang.
// Semua gerak dihitung dari satu jam pertunjukan `t` (detik), jadi bisa dijeda atau dilompati ke acara mana pun.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const CX = -22.2, FLOOR = .06;
const MAJU = 4.6; // panggung dimajukan dari dinding belakang; sela di baliknya jadi belakang panggung. Koordinat panggung di bawah ini sebelum dimajukan
const PANGGUNG = { x0: -34, x1: -10.4, z0: -65.9, z1: -58, h: 1.2 };
const BERDIRI = { x0: -33.6, x1: -10.8, z0: -51, z1: -43.4, jarak: .82 };       // ± 1,5 orang per m²
const KURSI = { baris: 5, kolom: 18, w: .54, d: .9, z: -41.9, kiri: [-35, -19.2] };  // dua blok, di antaranya meja suara
const MEJA = { x0: -24.1, x1: -20.3, z0: -41.8, z1: -39.2 };
/** Belakang panggung: batas ruang dari kiri ke kanan, dinding belakang, muka ruang, dan lorong ke tangga panggung. */
const BELAKANG = { x: [-33.6, -27.4, -22.6, -16, -10.8], z0: -65.95, z1: -62.9, lorong: -61.4 };
export const RUANG_PENTAS = [{ id: 'belakang-panggung', floor: 1, phase: 'z', name: 'Belakang panggung', desc: 'Ruang rias, kostum, ruang tunggu penampil, dan tempat alat. Lorongnya langsung ke tangga di kedua sisi panggung, terpisah dari jalur penonton.', rect: [-34, -10.4, -66.1, -61.4], spawn: [-34.9, -62.1], look: [-20, -62.6] }];

/** Susunan acara. jam = waktu mulai, lama = durasi di layar (detik), semangat = gerak penonton 0..1. */
export const RUNDOWN = [
  { id: 'buka', jam: 18.5, lama: 30, nama: 'Pintu dibuka', isi: 'Penonton masuk lewat pintu utama: bagian depan untuk berdiri, kursi di belakang.', semangat: .06, warna: ['#ffe2b0', '#ffd08a'] },
  { id: 'tari', jam: 19, lama: 28, nama: 'Tari tradisional', isi: 'Sembilan penari membuka acara dan berganti tiga formasi.', semangat: .16, warna: ['#ffb347', '#ff6f91'] },
  { id: 'angklung', jam: 19 + 25 / 60, lama: 26, nama: 'Orkes angklung', isi: 'Lima belas pemain angklung dipimpin seorang dirigen.', semangat: .2, warna: ['#ffd66b', '#7ed491'] },
  { id: 'teater', jam: 19 + 50 / 60, lama: 26, nama: 'Teater mahasiswa', isi: 'Lampu diredupkan, sorot mengikuti pemain yang sedang bicara.', semangat: .03, warna: ['#8fb4ff', '#dfe8ff'] },
  { id: 'band', jam: 20.25, lama: 32, nama: 'Band kampus', isi: 'Lima personel, penonton di depan panggung ikut melompat.', semangat: 1, warna: ['#ff3d7f', '#38b6ff'] },
  { id: 'puncak', jam: 20 + 50 / 60, lama: 26, nama: 'Penutup bersama', isi: 'Semua penampil naik panggung, penonton menyalakan lampu ponsel.', semangat: .45, warna: ['#ffcf4d', '#b06bff'] },
  { id: 'pulang', jam: 21.25, lama: 36, nama: 'Penonton pulang', isi: 'Lampu dinyalakan; penonton keluar lewat pintu utama dan dua pintu belakang.', semangat: 0, warna: ['#fff1d8', '#fff1d8'] },
];
{ let t = 0; for (const a of RUNDOWN) { a.mulai = t; t += a.lama; } }
const AKHIR = RUNDOWN.at(-1), TOTAL = AKHIR.mulai + AKHIR.lama, SELESAI = 21.75;

/** Letak kamera [posisi, sasaran]. */
export const KAMERA = {
  penonton: ['Penonton', [CX, 5.3, -35.95], [CX, 3.2, -56]],
  samping: ['Samping', [-37.4, 5.2, -44.6], [-21, 2.6, -55.5]],
  panggung: ['Panggung', [CX + 3, 4.6, -60], [CX - 1, 1.6, -45.5]],
  belakang: ['Belakang panggung', [-21.6, 7.1, -61.75], [-21.6, .7, -64.9]],
  atas: ['Atas', [CX, 36, -24], [CX, 0, -51]],
};

/** Bagian yang diam: panggung, rangka lampu, pengeras suara, pembatas, meja suara, dan kursi. */
export function buildPentas({ box: kotakAsli, c, block: tutup, hang }) {
  belakangPanggung({ box: kotakAsli, c, block: tutup, hang });
  const box = (a, b, p, q, z, w, m) => kotakAsli(a, b, p, q, z + MAJU, w + MAJU, m), block = (f, a, b, z, w) => tutup(f, a, b, z + MAJU, w + MAJU);
  const { x0, x1, z0, z1, h } = PANGGUNG;
  box(x0, x1, 0, h, z0, z1, c.dark); box(x0, x1, h, h + .02, z0, z1, c.floor); box(x0, x1, h - .14, h - .04, z1, z1 + .03, c.lamp); block(1, x0, x1, z0, z1);
  for (const s of [-1, 1]) {                                                       // tangga samping, tirai sayap, pengeras suara
    const e = s < 0 ? x0 : x1, kotak = (a, b, y0, y1, p, q, m) => box(Math.min(e + s * a, e + s * b), Math.max(e + s * a, e + s * b), y0, y1, p, q, m);
    for (let i = 0; i < 5; i++) kotak(i * .3, i * .3 + .3, 0, h - .2 * (i + 1) + .001, -64.6, -63.2, c.oak);
    block(1, Math.min(e, e + s * 1.5), Math.max(e, e + s * 1.5), -64.6, -63.2);
    for (let i = 0; i < 3; i++) kotak(-.5 - i * 1.1, -.35 - i * 1.1, h, 7.4, -65.6 + i * .2, -63.6 + i * .2, c.rug);
    for (let i = 0; i < 6; i++) kotak(.35 + i * .02, 1.35 + i * .02, 7.3 - i * .46, 7.72 - i * .46, -58.3 - i * .05, -57.6 - i * .05, c.dark); // deret gantung
    for (const k of [0, 1]) kotak(-1 - k * 1.5, -2.3 - k * 1.5, 0, .95, z1 + .1, z1 + .9, c.dark);
  }
  box(CX - 6.2, CX + 6.2, 1.7, 7.1, -65.75, -65.55, c.frame);                      // bingkai layar
  // Rangka lampu: empat tiang, dua balok melintang, dua balok samping
  const kaki = [x0 - .9, x1 + .9], tinggi = 8.4;
  for (const x of kaki) for (const z of [-58.4, -62.4]) { for (const [a, b] of [[-.16, -.16], [.16, -.16], [-.16, .16], [.16, .16]]) box(x + a - .025, x + a + .025, 0, tinggi, z + b - .025, z + b + .025, c.steel); for (let y = .4; y < tinggi; y += .8) box(x - .16, x + .16, y, y + .03, z - .16, z + .16, c.steel); block(1, x - .25, x + .25, z - .25, z + .25); }
  for (const z of [-58.4, -62.4]) for (const [y, o] of [[tinggi, -.16], [tinggi, .16], [tinggi + .32, 0]]) box(kaki[0], kaki[1], y - .025, y + .025, z + o - .025, z + o + .025, c.steel);
  for (const x of kaki) box(x - .05, x + .05, tinggi - .05, tinggi + .05, -62.4, -58.4, c.steel);
  for (let x = kaki[0]; x < kaki[1]; x += .9) for (const z of [-58.4, -62.4]) box(x, x + .03, tinggi, tinggi + .32, z - .16, z + .16, c.steel);
  // Pembatas depan panggung: ada lorong petugas 1,4 m di belakangnya
  for (let x = x0; x < x1 - .5; x += 1.18) { box(x, x + 1.1, .95, 1.02, -56.44, -56.38, c.steel); box(x, x + 1.1, .1, .16, -56.44, -56.38, c.steel); for (let k = 0; k <= 5; k++) box(x + k * .21, x + k * .21 + .03, .1, 1, -56.43, -56.39, c.steel); }
  block(1, x0, x1, -56.5, -56.32);
  box(x0, x1, h, 7.4, -65.98, -65.9, c.dark);                                      // dinding hitam yang memisahkan belakang panggung
  penontonDuduk({ box: kotakAsli, c, block: tutup });
}
function penontonDuduk({ box, c, block }) {
  // Meja suara dan cahaya
  const m = MEJA; box(m.x0, m.x1, 0, .3, m.z0, m.z1, c.dark); box(m.x0 + .3, m.x1 - .3, 1.02, 1.1, m.z0 + .2, m.z0 + 1, c.oak); box(m.x0 + .3, m.x1 - .3, .3, 1.02, m.z0 + .2, m.z0 + .26, c.accent);
  for (const o of [.5, 2]) { box(m.x0 + o, m.x0 + o + 1.2, 1.1, 1.2, m.z0 + .3, m.z0 + .9, c.steel); box(m.x0 + o + .3, m.x0 + o + .9, 1.25, 1.6, m.z0 + .24, m.z0 + .27, c.screen); } block(1, m.x0, m.x1, m.z0, m.z1);
  // Kursi: dua blok 5 x 18
  for (const kiri of KURSI.kiri) for (let r = 0; r < KURSI.baris; r++) {
    const z = KURSI.z + r * KURSI.d; block(1, kiri, kiri + KURSI.kolom * KURSI.w, z - .22, z + .24);
    for (let i = 0; i < KURSI.kolom; i++) { const x = kiri + (i + .5) * KURSI.w; box(x - .21, x + .21, .46, .5, z - .2, z + .2, c.fabric2); box(x - .21, x + .21, .56, .92, z + .19, z + .22, c.fabric2); for (const o of [-.19, .19]) { box(x + o - .012, x + o + .012, FLOOR, .9, z + .17, z + .2, c.dark); box(x + o - .012, x + o + .012, FLOOR, .46, z - .18, z - .15, c.dark); } }
  }
}

/** Ruang rias, kostum, ruang tunggu, dan alat di balik panggung; sekatnya setinggi 2,2 m dan terbuka ke lorong. */
function belakangPanggung({ box, c, block, hang }) {
  const { x: X, z0, z1 } = BELAKANG, kain = [c.fabric, c.fabric2, ...c.books, c.board];
  const solid = (a, b, y0, y1, p, q, m) => { box(a, b, y0, y1, p, q, m); block(1, a, b, p, q); };
  for (const x of X) solid(x - .04, x + .04, 0, 2.2, z0, z1, c.wall);
  box(X[0], X[4], 2.2, 2.55, z1 - .06, z1, c.accent); ['Ruang rias', 'Kostum', 'Ruang tunggu', 'Alat'].forEach((nama, i) => hang(nama, (X[i] + X[i + 1]) / 2, 2.38, z1 + .02, .22, 0, 'f1z'));
  { // rias: meja sepanjang dinding, empat cermin berlampu, bangku
    solid(X[0] + .1, X[1] - .1, .74, .8, z0, z0 + .5, c.board); for (let i = 0; i < 4; i++) { const x = X[0] + .85 + i * 1.5; box(x - .5, x + .5, .95, 1.95, z0, z0 + .05, c.pane); box(x - .46, x + .46, .99, 1.91, z0 + .01, z0 + .03, c.steel);
      for (let k = 0; k < 5; k++) for (const s of [-1, 1]) box(x + s * .54 - .035, x + s * .54 + .035, .98 + k * .22, 1.05 + k * .22, z0, z0 + .09, c.lamp); for (let k = 0; k < 4; k++) box(x - .3 + k * .17, x - .22 + k * .17, .8, .88 + k % 2 * .06, z0 + .2, z0 + .28, kain[(i + k) % kain.length]);
      solid(x - .2, x + .2, .42, .48, z0 + .85, z0 + 1.25, c.fabric); for (const a of [-.16, .16]) for (const b of [.89, 1.21]) box(x + a - .015, x + a + .015, FLOOR, .42, z0 + b - .015, z0 + b + .015, c.dark); } }
  for (const [n, z] of [z0 + .5, z0 + 1.75].entries()) { // kostum: dua gantungan beroda
    const [a, b] = [X[1] + .5, X[2] - 1.1]; for (const x of [a, b]) box(x - .02, x + .02, FLOOR, 1.75, z - .02, z + .02, c.steel); box(a, b, 1.72, 1.76, z - .02, z + .02, c.steel); block(1, a, b, z - .22, z + .22);
    for (let i = 0, x = a + .12; x < b - .1; i++, x += .15) box(x, x + .09, 1.68 - (i % 3 ? .95 : 1.3), 1.68, z - .2, z + .2, kain[(i * 3 + n) % kain.length]); }
  box(X[2] - .75, X[2] - .15, .1, 1.95, z0 + .02, z0 + .07, c.steel); box(X[2] - .8, X[2] - .1, .05, 2, z0, z0 + .03, c.oak);
  { // ruang tunggu: sofa panjang, meja minum dan kudapan
    const [a, b] = [X[2] + .5, X[3] - 1.9]; solid(a, b, FLOOR, .44, z0 + .1, z0 + .85, c.rug); box(a, b, .44, .95, z0 + .05, z0 + .25, c.rug); for (const x of [a, b]) box(x - .1, x + .1, FLOOR, .65, z0 + .05, z0 + .85, c.rug);
    solid(X[3] - 1.5, X[3] - .2, .74, .8, z0 + .1, z0 + .75, c.oak); for (const x of [X[3] - 1.4, X[3] - .35]) box(x, x + .06, FLOOR, .74, z0 + .15, z0 + .7, c.dark); for (let i = 0; i < 8; i++) box(X[3] - 1.4 + i % 4 * .12, X[3] - 1.34 + i % 4 * .12, .8, 1.02, z0 + .2 + (i >> 2) * .14, z0 + .26 + (i >> 2) * .14, c.pane); box(X[3] - .8, X[3] - .3, .8, .86, z0 + .2, z0 + .6, c.fabric); box(X[2] + .09, X[2] + .12, 1.2, 1.95, z0 + 1, z0 + 2.1, c.screen); } // layar pantau panggung
  { // alat: peti beroda, kabel, dan meja pengatur acara
    for (const [x, z, w, d, h] of [[X[3] + .3, z0 + .1, 1.3, .7, .9], [X[3] + 1.7, z0 + .1, 1.1, .7, 1.25], [X[3] + 2.95, z0 + .1, 1.3, .7, .75], [X[3] + .25, z0 + 1.1, .9, .7, .6]]) { solid(x, x + w, .14, h, z, z + d, c.dark); for (const y of [.14, h * .6, h - .03]) box(x - .01, x + w + .01, y, y + .03, z - .01, z + d + .01, c.steel); for (const a of [.1, w - .18]) box(x + a, x + a + .08, FLOOR, .14, z + .1, z + d - .1, c.steel); }
    solid(X[4] - 1.7, X[4] - .2, .95, 1, z0 + 2.1, z0 + 2.7, c.oak); for (const x of [X[4] - 1.65, X[4] - .3]) box(x, x + .05, FLOOR, .95, z0 + 2.15, z0 + 2.65, c.dark); for (const x of [X[4] - 1.5, X[4] - .85]) { box(x, x + .55, 1.06, 1.42, z0 + 2.2, z0 + 2.23, c.dark); box(x + .02, x + .53, 1.08, 1.4, z0 + 2.23, z0 + 2.235, c.screen); } }
}

/** Bagian yang bergerak. lights = dua lampu dome yang sudah ada, dipinjam supaya jumlah lampu tidak bertambah. */
export function createPentas({ scene, lights }) {
  let seed = 8161; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = a => a[Math.floor(rnd() * a.length)];
  const root = new THREE.Group(); root.visible = false; scene.add(root);
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), halus = k => { k = clamp(k); return k * k * (3 - 2 * k); };
  const SHIRT = ['#d9534a', '#2f6f9f', '#f0c04a', '#f4f2ec', '#4c8f6a', '#7a5a9a', '#e08a4a', '#38424c', '#a8c6d8'], PANTS = ['#2b3442', '#3b3b3f', '#5a4a3c', '#20262d'], SKIN = ['#c68e63', '#b57c52', '#d6a57c', '#a56d45'], HAIR = ['#15120f', '#241a13', '#2e2119'], VEIL = ['#e9dcc6', '#2f3f58', '#b56a78', '#5f7f6a', '#c9b2d6'];

  /* ---------- Penonton: satu mesh, geraknya dihitung di kartu grafis ---------- */
  const orang = [];
  for (let z = BERDIRI.z0; z <= BERDIRI.z1; z += BERDIRI.jarak) for (let x = BERDIRI.x0; x <= BERDIRI.x1; x += BERDIRI.jarak) orang.push({ x: x + (rnd() - .5) * .3, z: z + (rnd() - .5) * .3, sit: false });
  const berdiri = orang.length;
  for (const kiri of KURSI.kiri) for (let r = 0; r < KURSI.baris; r++) for (let i = 0; i < KURSI.kolom; i++) if (rnd() < .92) orang.push({ x: kiri + (i + .5) * KURSI.w, z: KURSI.z + r * KURSI.d, sit: true, blok: kiri });
  const LAJU = 3.4; // lebih cepat dari langkah biasa, mengikuti waktu acara yang dipadatkan
  const jalur = pts => { const s = [0]; for (let i = 1; i < pts.length; i++) s.push(s[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return { pts, s, lama: s.at(-1) / LAJU }; };
  const titik = ({ pts, s }, d) => { let i = 1; while (i < s.length - 1 && s[i] < d) i++; const k = clamp((d - s[i - 1]) / (s[i] - s[i - 1] || 1)), [a, b] = [pts[i - 1], pts[i]]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, Math.atan2(b[0] - a[0], b[1] - a[1])]; };
  for (const p of orang) {
    const j = (rnd() - .5) * 2.4, pintu = [[-6.2 + j * .9, -28.4], [-6.2 + j * .9, -36.4 + j * .3]], lorong = -6.8 + j * .8;
    if (!p.sit) {
      const sela = -42.75 + j * .08, sisi = p.x < CX ? -1 : 1, tepi = sisi < 0 ? -38 + j * .6 : -6.7 + j * .6, luar = (sisi < 0 ? -40.6 : -3.8) + j * .4;
      p.masuk = jalur([...pintu, [lorong, sela], [p.x, sela], [p.x, p.z]]);                                        // baris depan terisi lebih dulu, jadi tidak ada yang ditembus
      p.keluar = jalur([[p.x, p.z], [p.x, sela], [tepi, sela], [tepi, -64.6], [luar, -65.2], [luar, -67.7]]);
      p.urut = (p.z - BERDIRI.z0) / (BERDIRI.z1 - BERDIRI.z0) * .85 + rnd() * .15;
    } else {
      const sela = p.z - .42, gang = p.blok < CX ? -24.7 + j * .1 : -8.5 + j * .2, belakang = -37.3 + j * .4;
      const rute = p.blok < CX ? [...pintu, [gang, belakang], [gang, sela], [p.x, sela], [p.x, p.z]] : [...pintu, [gang, sela], [p.x, sela], [p.x, p.z]];
      p.masuk = jalur(rute); p.keluar = jalur([...rute].reverse());
      p.urut = clamp(Math.abs(p.x - gang) / 10) * .0 + 1 - clamp(Math.abs(p.x - gang) / 10) * .8 + rnd() * .1;     // kursi terjauh dari gang terisi lebih dulu
    }
    p.datang = clamp(p.urut) * 27; p.tiba = p.datang + p.masuk.lama;
    p.pergi = AKHIR.mulai + 1.5 + (p.sit ? p.urut * .9 : 1 - p.urut) * 15 + rnd() * 1.5; p.hilang = p.pergi + p.keluar.lama;
    p.size = .93 + rnd() * .13; p.keadaan = '';
  }
  const bagian = (g, part) => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); q.setAttribute('aPart', new THREE.Float32BufferAttribute(new Float32Array(q.attributes.position.count).fill(part), 1)); return q; };
  // part: 0 badan, 1/2 kaki, 3/4 lengan, 5 kepala, 6 rambut, 7 ponsel di tangan kanan
  const badan = mergeGeometries([
    bagian(new THREE.CylinderGeometry(.175, .15, .56, 8).scale(1.12, 1, .68).translate(0, 1.1, 0), 0), bagian(new THREE.SphereGeometry(.112, 8, 7).translate(0, 1.54, 0), 5), bagian(new THREE.SphereGeometry(.13, 8, 6, 0, Math.PI * 2, 0, 1.5).rotateX(-.62).translate(0, 1.555, -.012), 6),
    bagian(new THREE.BoxGeometry(.13, .84, .15).translate(.085, .44, 0), 1), bagian(new THREE.BoxGeometry(.13, .84, .15).translate(-.085, .44, 0), 2), bagian(new THREE.BoxGeometry(.075, .56, .085).translate(.225, 1.09, 0), 3), bagian(new THREE.BoxGeometry(.075, .56, .085).translate(-.225, 1.09, 0), 4), bagian(new THREE.BoxGeometry(.08, .13, .03).translate(-.225, .76, 0), 7),
  ]);
  const N = orang.length, attr = (nama, size) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(N * size), size); badan.setAttribute(nama, a); return a; };
  const aState = attr('aState', 3), warna = { iShirt: attr('iShirt', 3), iPants: attr('iPants', 3), iSkin: attr('iSkin', 3), iHair: attr('iHair', 3) }, col = new THREE.Color();
  orang.forEach((p, i) => { aState.setXYZ(i, rnd(), 0, p.sit ? 1 : 0); for (const [k, list] of [['iShirt', SHIRT], ['iPants', PANTS], ['iSkin', SKIN], ['iHair', rnd() < .38 ? VEIL : HAIR]]) { col.set(pick(list)); warna[k].setXYZ(i, col.r, col.g, col.b); } });
  const U = { uT: { value: 0 }, uE: { value: 0 }, uPhone: { value: 0 } }, kulit = new THREE.MeshStandardMaterial({ roughness: .85 });
  kulit.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute float aPart; attribute vec3 aState, iShirt, iPants, iSkin, iHair; uniform float uT, uE, uPhone; varying vec3 vTint; varying float vGlow;
      vec3 putar(vec3 p, float pivot, float a) { float c = cos(a), d = sin(a); p.y -= pivot; return vec3(p.x, p.y * c - p.z * d + pivot, p.y * d + p.z * c); }`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      { float f = aState.x, jalan = aState.y, duduk = aState.z * (1. - jalan), e = uE * (1. - jalan) * (1. - duduk * .7), ayun = sin(uT * 9. + f * 6.28) * .55 * jalan;
        float ketuk = uT * 6.6 + f * 1.3, naik = e * step(fract(f * 7.3), .35 + uE * .5), ponsel = uPhone * step(fract(f * 13.7), .6) * (1. - jalan);
        bool kaki = aPart > .5 && aPart < 2.5, lengan = (aPart > 2.5 && aPart < 4.5) || aPart > 6.5;
        if (kaki) { if (duduk > .5) { transformed.y = .86 - (.86 - transformed.y) * .55; transformed = putar(transformed, .86, -1.5); } else transformed = putar(transformed, .86, aPart < 1.5 ? ayun : -ayun); }
        if (lengan) {
          float kanan = aPart > 3.5 ? 1. : 0., a = mix(kanan > .5 ? ayun : -ayun, -.95, duduk);
          a = mix(a, -2.55 + .3 * sin(ketuk), clamp(naik * 1.4 - .25, 0., 1.)); a = mix(a, -2.7, ponsel * kanan);
          transformed = putar(transformed, 1.35, a);
        }
        if (aPart > 6.5 && ponsel < .5) transformed = vec3(0., 1., 0.);
        transformed.x += sin(uT * 1.9 + f * .9) * .07 * (e + ponsel) * transformed.y; transformed.y += abs(sin(ketuk * .5)) * .2 * naik * uE - duduk * .36 + abs(sin(uT * 9. + f * 6.28)) * .03 * jalan;
        vTint = aPart < .5 || (aPart > 2.5 && aPart < 4.5) ? iShirt : kaki ? iPants : aPart < 5.5 ? iSkin : iHair; vGlow = aPart > 6.5 ? ponsel : 0.; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTint; varying float vGlow;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= vTint;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1., .96, .85) * vGlow * 3.;');
  };
  const massa = new THREE.InstancedMesh(badan, kulit, N); massa.frustumCulled = false; massa.instanceMatrix.setUsage(THREE.DynamicDrawUsage); root.add(massa);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), vp = new THREE.Vector3(), vs = new THREE.Vector3();
  let hadir = 0;
  function gerakkan(t) {
    let ubah = false; hadir = 0;
    orang.forEach((p, i) => {
      const k = t < p.datang || t >= p.hilang ? 'pergi' : t < p.tiba ? 'masuk' : t < p.pergi ? 'diam' : 'keluar', jalan = k === 'masuk' || k === 'keluar'; if (k !== 'pergi') hadir++;
      if (k === p.keadaan && !jalan) return; p.keadaan = k; ubah = true;
      if (k === 'pergi') return massa.setMatrixAt(i, M.makeScale(0, 0, 0));
      const [x, z, yaw] = k === 'diam' ? [p.x, p.z, Math.PI] : k === 'masuk' ? titik(p.masuk, (t - p.datang) * LAJU) : titik(p.keluar, (t - p.pergi) * LAJU);
      massa.setMatrixAt(i, M.compose(vp.set(x, z > -30 || z < -66.4 ? .03 : FLOOR, z), q.setFromAxisAngle(UP, yaw), vs.setScalar(p.size))); aState.setY(i, jalan ? 1 : 0);
    });
    if (ubah) { massa.instanceMatrix.needsUpdate = true; aState.needsUpdate = true; }
  }

  /* ---------- Penampil ---------- */
  const mats = new Map(), mat = (color, o) => { const k = color + JSON.stringify(o ?? ''); if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color, roughness: .7, side: THREE.DoubleSide, ...o })); return mats.get(k); };
  const G = {
    torso: new THREE.CylinderGeometry(.18, .145, .56, 12).scale(1.12, 1, .68).translate(0, 1.1, 0), head: new THREE.SphereGeometry(.115, 14, 12).translate(0, 1.54, 0), hair: new THREE.SphereGeometry(.13, 14, 10, 0, Math.PI * 2, 0, 1.5).rotateX(-.62).translate(0, 1.555, -.012),
    leg: new THREE.BoxGeometry(.13, .84, .15).translate(0, -.42, 0), arm: new THREE.CylinderGeometry(.045, .035, .56, 8).translate(0, -.27, 0), skirt: new THREE.CylinderGeometry(.16, .34, .8, 16, 1, true).translate(0, .46, 0), sash: new THREE.BoxGeometry(.16, .75, .012).translate(0, -.37, 0), crown: new THREE.ConeGeometry(.1, .2, 10).translate(0, 1.76, 0),
  };
  const mesh = (g, m, parent) => { const o = new THREE.Mesh(g, m); parent.add(o); return o; }, kotak = (w, h, d, x, y, z, m, parent) => mesh(new THREE.BoxGeometry(w, h, d).translate(x, y, z), m, parent);
  function pemain(parent, { baju, celana = '#20262d', rambut = pick(HAIR), rok, mahkota, selendang }) {
    const g = new THREE.Group(), skin = mat(pick(SKIN)); parent.add(g); mesh(G.torso, mat(baju), g); mesh(G.head, skin, g); mesh(G.hair, mat(rambut), g); if (rok) mesh(G.skirt, mat(rok), g); if (mahkota) mesh(G.crown, mat('#e9b93a', { metalness: .6, roughness: .35 }), g);
    const sendi = (geo, m, x, y) => { const o = new THREE.Group(); o.position.set(x, y, 0); mesh(geo, m, o); g.add(o); return o; };
    const o = { g, legL: sendi(G.leg, mat(celana), .085, .86), legR: sendi(G.leg, mat(celana), -.085, .86), armL: sendi(G.arm, mat(baju), .225, 1.35), armR: sendi(G.arm, mat(baju), -.225, 1.35), fase: rnd() * 6.28 };
    if (selendang) for (const k of ['armL', 'armR']) { const s = new THREE.Group(); s.position.y = -.54; mesh(G.sash, mat(selendang), s); o[k].add(s); o['s' + k] = s; }
    return o;
  }
  const letak = (p, x, z, yaw = 0, y = 0) => { p.g.position.set(x, PANGGUNG.h + .02 + y, z); p.g.rotation.y = yaw; };
  const lengan = (p, l, r, lz = 0, rz = 0) => { p.armL.rotation.set(l, 0, lz); p.armR.rotation.set(r, 0, rz); };
  const pentas = new THREE.Group(); pentas.position.z = MAJU; root.add(pentas);
  const grup = (induk = pentas) => { const g = new THREE.Group(); induk.add(g); return g; }, PZ = -61;

  const tari = grup(), penari = Array.from({ length: 9 }, (_, i) => pemain(tari, { baju: i % 2 ? '#c8283c' : '#d99a1f', rok: i % 2 ? '#7c1630' : '#8a3a12', mahkota: true, selendang: i % 2 ? '#ffd257' : '#ff5d73' }));
  const FORMASI = [i => [(i - 4) * 1.9, -Math.abs(i - 4) * .75 + 1.5], i => i ? [Math.sin(i * Math.PI / 4) * 3.3, Math.cos(i * Math.PI / 4) * 1.9] : [0, 0], i => [(i - 4) * 1.9, i % 2 ? 1.3 : -1.1]];
  function menari(t, puncak = false) {
    penari.forEach((p, i) => {
      const k = t / 9, n = Math.floor(k) % 3, e = halus((k % 1 - .78) / .22), a = FORMASI[n](i), b = FORMASI[(n + 1) % 3](i), w = t * 1.7;
      if (puncak) letak(p, CX + (i - 4) * 2.1, PZ + 2.1, Math.sin(w) * .25); else letak(p, CX + a[0] + (b[0] - a[0]) * e, PZ + a[1] + (b[1] - a[1]) * e, Math.sin(w * .5) * .5 + e * Math.PI * 2, Math.abs(Math.sin(w)) * .03);
      lengan(p, -.5 + Math.sin(w) * .35, -.5 - Math.sin(w) * .35, 1.25 + Math.sin(w) * .65, -1.25 + Math.sin(w) * .65); p.g.rotation.z = Math.sin(w) * .07;
      for (const [s, arah] of [[p.sarmL, 1], [p.sarmR, -1]]) s.rotation.set(.5 + Math.sin(w * 1.5 + i) * .35, 0, -arah * 1.1 + Math.sin(w * 2 + i) * .25);
    });
  }

  const bambu = mat('#d6ac5a'), angklung = grup(), pengangklung = Array.from({ length: 15 }, (_, i) => {
    const p = pemain(angklung, { baju: '#f4f2ec', celana: '#2b3442', rambut: i % 3 ? pick(HAIR) : pick(VEIL) }), r = Math.floor(i / 5), a = (i % 5 - 2) * .3; letak(p, CX + Math.sin(a) * (4.6 + r * 2), PZ + 3.4 - Math.cos(a) * (1.9 + r * 1.35), -a * .5);
    const g = new THREE.Group(); g.position.set(0, 1.12, .42); p.g.add(g); for (const [x, h] of [[-.16, .5], [0, .4], [.14, .3]]) mesh(new THREE.CylinderGeometry(.028, .028, h, 8).translate(x, h / 2 - .18, 0), bambu, g); kotak(.46, .03, .03, 0, -.2, 0, bambu, g); kotak(.42, .02, .02, 0, .34, 0, bambu, g); for (const x of [-.21, .21]) kotak(.02, .58, .02, x, .08, 0, bambu, g); p.alat = g; lengan(p, -1.15, -1.15, -.3, .3); return p;
  }), dirigen = pemain(angklung, { baju: '#1f6b52' }); letak(dirigen, CX, PZ + 2.5, Math.PI);
  function berangklung(t) {
    pengangklung.forEach((p, i) => { const main = Math.sin(t * 2.6 - (i % 5) * 1.2) > -.1; p.alat.rotation.z = main ? Math.sin(t * 38 + i) * .13 : 0; p.g.rotation.z = Math.sin(t * 1.3 + p.fase) * .03; });
    lengan(dirigen, -1.5 + Math.sin(t * 2.6) * .5, -1.5 + Math.sin(t * 2.6) * .5, .35 + Math.cos(t * 2.6) * .3, -.35 - Math.cos(t * 2.6) * .3);
  }

  const teater = grup(), aktor = [['#8c5a2b', '#3b2a1c'], ['#4c6fa8', '#20262d'], ['#b23a48', '#2b3442'], ['#e9dcc6', '#5a4a3c'], ['#3d5a45', '#20262d']].map(([baju, celana], i) => pemain(teater, { baju, celana, rok: i === 2 ? '#7a2030' : undefined }));
  { const lantai = PANGGUNG.h + .02, p = (w, h, d, x, y, z, color) => kotak(w, h, d, CX + x, lantai + y, PZ + z, mat(color), teater); // rumah, pohon, dan bangku
    p(3.2, 2.2, .1, -6.2, 1.1, -2.6, '#a8743f'); p(.9, 1.7, .04, -6.6, .85, -2.53, '#5a3a20'); p(.8, .7, .04, -5.3, 1.3, -2.53, '#ffd894'); const atap = new THREE.Shape([[-2.1, 0], [2.1, 0], [1.1, 1.2], [-1.1, 1.2]].map(v => new THREE.Vector2(...v))); mesh(new THREE.ShapeGeometry(atap).translate(CX - 6.2, lantai + 2.2, PZ - 2.5), mat('#6a3326'), teater);
    p(.35, 2.4, .2, 6.2, 1.2, -2.4, '#5c4a39'); for (const [x, y, r] of [[6.2, 3, 1.05], [5.4, 2.6, .75], [7, 2.6, .75]]) mesh(new THREE.IcosahedronGeometry(r, 1).scale(1, 1, .35).translate(CX + x, lantai + y, PZ - 2.4), mat('#4d7a35'), teater); p(1.8, .08, .45, 3.4, .45, -.6, '#a8743f'); for (const x of [2.7, 4.1]) p(.1, .42, .4, x, .21, -.6, '#5c4a39'); }
  const PERAN = [[-3.6, .4], [-1.2, 1.1], [1, .5], [3.1, 1.3], [-5.2, -.7]], bicara = t => Math.floor(t / 4.3) % aktor.length;
  function berteater(t) {
    const s = bicara(t), maju = halus(t / 4.3 % 1 * 5) * halus((1 - t / 4.3 % 1) * 5);
    aktor.forEach((p, i) => { const [x, z] = PERAN[i], [u, v] = PERAN[s]; if (i === s) { letak(p, CX + x, PZ + z + maju * .7, Math.sin(t * .9) * .6); lengan(p, -.9 * maju + Math.sin(t * 3) * .35, -1.3 * maju - Math.sin(t * 2.3) * .4, .5 * maju, -.3 * maju); } else { letak(p, CX + x, PZ + z, Math.atan2(u - x, v + .7 - z) * .7); lengan(p, -.1, -.12 - (i % 2) * .5); } });
  }

  const band = grup(), personel = ['#d3202a', '#1f2a44', '#e9b93a', '#4c8f6a', '#7a5a9a'].map((baju, i) => pemain(band, { baju, rambut: i === 3 ? '#b56a78' : undefined })), [vokal, gitar, bas, kibor, drum] = personel;
  { const hitam = mat('#1b1d20'), logam = mat('#c9cdd0', { metalness: .7, roughness: .3 }), emas = mat('#d8a93c', { metalness: .7, roughness: .3 }), lantai = PANGGUNG.h + .02;
    for (const [p, color, l] of [[gitar, '#c9402f', .8], [bas, '#2f6f9f', .95]]) { const g = new THREE.Group(); g.position.set(-.06, 1, .2); g.rotation.z = .35; p.g.add(g); kotak(.4, .28, .06, -.1, 0, 0, mat(color), g); kotak(l, .05, .035, l / 2 + .05, .02, 0, mat('#6e4023'), g); }
    mesh(new THREE.CylinderGeometry(.025, .018, .18, 10).translate(0, -.6, .03), hitam, vokal.armR);
    const k = new THREE.Group(); k.position.set(CX + 5.2, lantai, PZ + .2); k.rotation.y = -.35; band.add(k); kotak(1.35, .1, .36, 0, .98, .42, hitam, k); kotak(1.2, .02, .16, 0, 1.04, .36, mat('#fbfbf8'), k); for (const x of [-.45, .45]) kotak(.05, .95, .3, x, .48, .42, logam, k); k.add(kibor.g); kibor.g.position.set(0, 0, 0);
    const d = new THREE.Group(); d.position.set(CX, lantai, PZ - 2); band.add(d); kotak(3.4, .4, 2.6, 0, .2, 0, hitam, d); const tong = (r, h, x, y, z, m, miring = 0) => mesh(new THREE.CylinderGeometry(r, r, h, 20).rotateX(miring).translate(x, y, z), m, d); const merah = mat('#b3242e', { roughness: .4 });
    tong(.34, .42, 0, .76, .62, merah, Math.PI / 2); tong(.18, .2, -.25, 1.28, .5, merah, .3); tong(.18, .2, .25, 1.28, .5, merah, .3); tong(.22, .3, .62, .9, .1, merah); tong(.18, .14, -.5, 1.05, .2, logam); for (const [x, y] of [[-.85, 1.6], [.85, 1.65], [-.8, 1.2]]) { tong(.25, .012, x, y, .35, emas, .15); tong(.015, y - .4, x, (y + .4) / 2, .35, logam); } d.add(drum.g); drum.g.position.set(0, .08, -.35); drum.legL.rotation.x = drum.legR.rotation.x = -1.4; for (const a of ['armL', 'armR']) mesh(new THREE.CylinderGeometry(.01, .01, .38, 6).rotateX(Math.PI / 2).translate(0, -.55, .18), mat('#e2c08a'), drum[a]);
    for (const x of [-4.6, 4]) for (const o of [0, 1]) kotak(.9, .7, .45, CX + x + o * .95 * Math.sign(x), lantai + .35, PZ - 2.2, hitam, band); }
  function bermusik(t, santai = 1) {
    const b = t * 6.6, lompat = Math.abs(Math.sin(b / 2)) * .12 * santai;
    letak(vokal, CX + Math.sin(t * .55) * 2.6, PZ + 1.9 + Math.sin(t * .9) * .4, Math.sin(t * .55 + 1.3) * .4, lompat); lengan(vokal, Math.sin(t * .8) > .2 ? -2.7 + Math.sin(b) * .2 : -.4, -2.25, .2, .35);
    letak(gitar, CX - 4, PZ + 1, .3 + Math.sin(t) * .2, lompat * .6); lengan(gitar, -.95, -.6 + Math.sin(b * 2) * .2, .55, .25); letak(bas, CX + 2.9, PZ + .7, -.25 + Math.sin(t * .8) * .2, lompat * .4); lengan(bas, -.95, -.6 + Math.sin(b) * .16, .6, .25);
    for (const p of [gitar, bas, vokal]) p.legL.rotation.x = -(p.legR.rotation.x = Math.sin(b / 2) * .14); lengan(kibor, -1.15 + Math.sin(b) * .09, -1.15 - Math.sin(b * 1.5) * .09, -.15, .15); lengan(drum, -1.15 + Math.sin(b * 2) * .35, -1.15 - Math.sin(b * 2) * .35, .25, -.25);
  }

  const bersama = grup(), rombongan = Array.from({ length: 14 }, (_, i) => pemain(bersama, { baju: i % 3 === 0 ? '#f4f2ec' : pick(SHIRT), rambut: i % 4 ? undefined : pick(VEIL) })); // pemain angklung dan teater ikut naik
  function menutup(t) { menari(t, true); bermusik(t, .5); vokal.g.position.z = PZ + 1; vokal.g.position.x = CX; rombongan.forEach((p, i) => { const s = i < 7 ? -1 : 1, k = i % 7; letak(p, CX + s * (5.9 + k % 4 * 1.2), PZ + .5 - Math.floor(k / 4) * 1.5, -s * .3 + Math.sin(t * 1.9) * .1); const a = -2.7 + Math.sin(t * 1.9) * .1, z = Math.sin(t * 1.9) * .35; lengan(p, a, a, z, z); }); }

  /* ---------- Belakang panggung: penampil berikutnya bersiap, perias, dan pengatur acara ---------- */
  const B = BELAKANG, diLantai = (p, x, z, yaw, duduk = 0) => { p.g.position.set(x, FLOOR - (duduk ? .36 : 0), z); p.g.rotation.y = yaw; if (duduk) for (const k of [p.legL, p.legR]) { k.rotation.x = -1.5; k.scale.y = .55; } return p; };
  const siap = Object.fromEntries(Object.entries({
    tari: i => ({ baju: i % 2 ? '#c8283c' : '#d99a1f', rok: i > 2 ? '#7c1630' : undefined, celana: '#7c1630', mahkota: true }), angklung: i => ({ baju: '#f4f2ec', celana: '#2b3442', rambut: i % 2 ? pick(VEIL) : undefined }),
    teater: i => ({ baju: ['#8c5a2b', '#4c6fa8', '#b23a48', '#e9dcc6', '#3d5a45'][i], celana: '#3b2a1c' }), band: i => ({ baju: ['#d3202a', '#1f2a44', '#e9b93a', '#4c8f6a', '#7a5a9a'][i] }),
  }).map(([id, baju]) => { const g = grup(root), list = Array.from({ length: 5 }, (_, i) => pemain(g, baju(i))); list.forEach((p, i) => i < 3 ? diLantai(p, B.x[2] + 1.1 + i * 1.15, B.z0 + .62, 0, 1) : diLantai(p, B.x[2] + 2 + (i - 3) * 1.9, B.z0 + 2.2, i > 3 ? -1.2 : 1.2)); return [id, { g, list }]; }));
  const BERSIAP = { buka: 'tari', tari: 'angklung', angklung: 'teater', teater: 'band', band: 'tari' }, tamuRias = grup(root), dirias = [0, 1, 3].map(i => diLantai(pemain(tamuRias, { baju: ['#d99a1f', '#f4f2ec', '#b23a48'][i % 3] }), B.x[0] + .85 + i * 1.5, B.z0 + 1.02, Math.PI, 1));
  const kru = grup(root), perias = [0, 3].map(i => diLantai(pemain(kru, { baju: '#23262b', rambut: pick(VEIL) }), B.x[0] + 1.42 + i * 1.5 - (i ? 1.15 : 0), B.z0 + 1.1, i ? 1.57 : -1.57)), penata = diLantai(pemain(kru, { baju: '#23262b' }), (B.x[1] + B.x[2]) / 2 - .4, B.z0 + 2.35, Math.PI), pengatur = diLantai(pemain(kru, { baju: '#23262b' }), B.x[4] - 1, B.z1 + .38, Math.PI);
  kotak(.3, .03, .03, 0, 1.68, 0, mat('#c9cdd0'), pengatur.g); kotak(.05, .1, .08, .14, 1.55, 0, mat('#1b1d20'), pengatur.g); // alat dengar
  function bersiap(t, id) {
    for (const k in siap) { const { g, list } = siap[k]; g.visible = BERSIAP[id] === k; if (g.visible) list.forEach((p, i) => i < 3 ? lengan(p, -.85 + Math.sin(t * .9 + i * 2) * .12, -.85 - Math.sin(t * .7 + i) * .12) : lengan(p, -.5 + Math.sin(t * 1.6 + i) * .45, -1.1 + Math.sin(t * 2.1 + i * 2) * .5, .2, -.2)); }
    tamuRias.visible = !!BERSIAP[id]; dirias.forEach(p => lengan(p, -.7, -.7)); perias.forEach((p, i) => lengan(p, -1.25 + Math.sin(t * 3 + i) * .15, -1.35 + Math.sin(t * 4.1 + i * 2) * .2)); lengan(penata, -1.5 + Math.sin(t * 1.4) * .25, -1.4 - Math.sin(t * 1.4) * .25); lengan(pengatur, -1 + Math.sin(t * 1.2) * .1, Math.sin(t * .5) > .3 ? -2.3 : -.9, 0, Math.sin(t * .5) > .3 ? .5 : 0);
  }

  const TAMPIL = { tari: [[tari], menari], angklung: [[angklung], berangklung], teater: [[teater], berteater], band: [[band], bermusik], puncak: [[tari, band, bersama], menutup] }, semua = [tari, angklung, teater, band, bersama];

  /* ---------- Sorot lampu, layar, dan konfeti ---------- */
  const sinar = new THREE.ConeGeometry(1, 1, 24, 1, true).translate(0, -.5, 0); { const p = sinar.attributes.position, w = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) w.fill(p.getY(i) > -.5 ? 1 : 0, i * 3, i * 3 + 3); sinar.setAttribute('color', new THREE.BufferAttribute(w, 3)); }
  const rumah = mat('#1b1d20'), sorot = Array.from({ length: 12 }, (_, i) => {
    const depan = i < 7, n = depan ? 7 : 5, k = depan ? i : i - 7, g = new THREE.Group(); g.position.set(CX + (k - (n - 1) / 2) * (depan ? 3.5 : 4.2), 8.15, depan ? -58.4 : -62.4); g.rotation.order = 'ZXY'; pentas.add(g);
    mesh(new THREE.CylinderGeometry(.13, .17, .36, 12), rumah, g); const m = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }), o = mesh(sinar, m, g); o.scale.set(1.15, 11, 1.15); return { g, m, o, depan, k };
  });
  const canvas = document.createElement('canvas'); canvas.width = 1024; canvas.height = 448; const g2 = canvas.getContext('2d'), gambar = new THREE.CanvasTexture(canvas); gambar.colorSpace = THREE.SRGBColorSpace;
  const layar = mesh(new THREE.PlaneGeometry(12, 5.2), new THREE.MeshBasicMaterial({ map: gambar, toneMapped: false }), pentas); layar.position.set(CX, 4.4, -65.52);
  let lukis = -1;
  function lukisLayar(a, t) {
    const [w, h] = [1024, 448], s = t - a.mulai, [p, r] = a.warna; g2.globalAlpha = 1; const bg = g2.createLinearGradient(0, 0, w, h); bg.addColorStop(0, '#120c22'); bg.addColorStop(1, '#2a1030'); g2.fillStyle = bg; g2.fillRect(0, 0, w, h);
    if (a.id === 'band') for (let i = 0; i < 48; i++) { const b = (.25 + .75 * Math.abs(Math.sin(t * 6.6 + i * 1.7) * Math.sin(t * 2.3 + i * .6))) * 190; g2.fillStyle = i % 2 ? p : r; g2.globalAlpha = .75; g2.fillRect(i * w / 48 + 3, h - b, w / 48 - 6, b); }
    else if (a.id === 'teater') { g2.fillStyle = '#f4efd8'; g2.beginPath(); g2.arc(790, 120, 58, 0, 7); g2.fill(); g2.fillStyle = '#1a2444'; for (let i = 0; i < 6; i++) { g2.beginPath(); g2.ellipse(i * 210, h + 20, 190, 120 + i % 2 * 50, 0, 0, 7); g2.fill(); } }
    else { g2.lineWidth = 5; for (let y = 0; y < 5; y++) for (let x = 0; x < 11; x++) { const cx = x * 104 - 8, cy = y * 112, d = 15 + 4 * Math.sin(t * 1.8 + x * .6 + y); g2.globalAlpha = .28 + .16 * Math.sin(t * 1.4 + x + y * 2); g2.strokeStyle = (x + y) % 2 ? p : r; for (const o of [0, 1, 2, 3]) { const u = Math.PI / 4 + o * Math.PI / 2; g2.beginPath(); g2.ellipse(cx + Math.cos(u) * 30, cy + Math.sin(u) * 30, 27, d, u, 0, 7); g2.stroke(); } } } // motif kawung
    g2.globalAlpha = halus(s / 1.2); g2.textAlign = 'center'; g2.shadowColor = '#000c'; g2.shadowBlur = 24; g2.fillStyle = '#fff'; g2.font = '650 88px Archivo, system-ui, sans-serif'; g2.fillText(a.id === 'buka' ? 'Pentas Seni Tahunan' : a.id === 'pulang' ? 'Sampai jumpa tahun depan' : a.nama, w / 2, 205, 940); g2.fillStyle = p; g2.font = '500 38px Archivo, system-ui, sans-serif'; g2.fillText(a.id === 'buka' ? 'Acara dimulai pukul 19.00' : a.id === 'pulang' ? 'Terima kasih sudah datang' : 'Pentas Seni Tahunan', w / 2, 270); g2.shadowBlur = 0; gambar.needsUpdate = true;
  }
  const KERTAS = 420, kertas = new THREE.InstancedMesh(new THREE.PlaneGeometry(.09, .14), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), KERTAS), remah = Array.from({ length: KERTAS }, (_, i) => { kertas.setColorAt(i, col.set(pick(['#ffcf4d', '#ff4d6d', '#4dc3ff', '#8be28b', '#ffffff']))); return { x: PANGGUNG.x0 + rnd() * (PANGGUNG.x1 - PANGGUNG.x0), z: -60 + rnd() * 12, v: 1 + rnd() * .8, d: rnd() * 9, p: rnd() * 6.28 }; }); kertas.frustumCulled = false; pentas.add(kertas);
  const e3 = new THREE.Euler(); function hujanKertas(s) { remah.forEach((k, i) => { const d = s - 3 - k.d, y = 8.6 - d * k.v; if (d < 0 || y < .08) M.makeScale(0, 0, 0); else M.compose(vp.set(k.x + Math.sin(s * 1.6 + k.p) * .5, y, k.z), q.setFromEuler(e3.set(s * 3 + k.p, s * 2.2, k.p)), vs.setScalar(1)); kertas.setMatrixAt(i, M); }); kertas.instanceMatrix.needsUpdate = true; }

  const api = { root, t: 0, main: false, total: TOTAL, kapasitas: N, berdiri, get hadir() { return hadir; }, get acara() { return RUNDOWN.findLastIndex(a => api.t >= a.mulai); } };
  /** Jam acara yang ditampilkan, 18,5 sampai 21,75. */
  Object.defineProperty(api, 'jam', { get() { const i = api.acara, a = RUNDOWN[i], ke = RUNDOWN[i + 1]?.jam ?? SELESAI; return a.jam + (ke - a.jam) * clamp((api.t - a.mulai) / a.lama); } });
  const c1 = new THREE.Color(), c2 = new THREE.Color(), HANGAT = new THREE.Color('#fff1d8'), SEMANGAT = { kini: 0 };
  api.lompat = i => { api.t = RUNDOWN[i].mulai + .01; SEMANGAT.kini = RUNDOWN[i].semangat; gambarkan(0); };
  /** Beri tahu letak kamera, supaya belakang panggung terang saat dilihat. */
  api.lihat = ({ x, y, z }) => { const d = y < 7.6 && z < B.lorong && z > -66.4 && x > -38 && x < -6; if (d !== !!api.dekat) { api.dekat = d; gambarkan(0); } };
  api.update = dt => { if (!api.main) return; api.t = Math.min(TOTAL, api.t + dt); if (api.t >= TOTAL) api.main = false; gambarkan(dt); };
  function gambarkan(dt) {
    const t = api.t, a = RUNDOWN[api.acara], s = t - a.mulai, terang = a.id === 'buka' ? 1 - halus((s - a.lama + 3) / 3) : a.id === 'pulang' ? halus(s / 3) : 0; // terang: lampu ruangan menyala
    gerakkan(t); SEMANGAT.kini += (a.semangat - SEMANGAT.kini) * Math.min(1, dt * 1.5); U.uT.value = t; U.uE.value = SEMANGAT.kini; U.uPhone.value = a.id === 'puncak' ? 1 : 0;
    const [tampil, gerak] = TAMPIL[a.id] ?? [[]]; for (const g of semua) g.visible = tampil.includes(g); gerak?.(s); bersiap(t, a.id);
    kertas.visible = a.id === 'puncak'; if (kertas.visible) hujanKertas(s); const bingkai = Math.floor(t * 15); if (bingkai !== lukis) { lukis = bingkai; lukisLayar(a, t); }
    c1.set(a.warna[0]); c2.set(a.warna[1]); const cepat = a.id === 'band' ? 1.5 : a.id === 'puncak' ? .8 : .35, [ax, az] = PERAN[bicara(s)];
    sorot.forEach(({ g, m, o, depan, k }, i) => {
      const fokus = a.id === 'teater', ikut = fokus && depan && k === 3; let kuat = (1 - terang) * (a.id === 'band' ? .2 + .16 * Math.sin(t * 6.6 + i * 2.1) : a.id === 'puncak' ? .12 : .2);
      if (fokus) { kuat = ikut ? .36 : 0; const dx = CX + ax - g.position.x, dz = PZ + az + .5 - g.position.z; g.rotation.set(-Math.atan2(dz, 7), 0, Math.atan2(dx, 7)); } else g.rotation.set((depan ? .32 : -.3) + Math.sin(t * cepat + i * .9) * (depan ? .3 : .35), 0, Math.sin(t * cepat * .8 + i * 1.3) * .42);
      o.visible = kuat > .01; o.scale.y = depan && !fokus ? 9.5 : 8.2; m.color.copy(i % 2 ? c2 : c1).multiplyScalar(kuat);
    });
    lights.forEach((l, i) => { // pinjam dua lampu dome: di atas penonton saat ruangan terang, di depan panggung saat tampil
      const denyut = a.id === 'band' ? .75 + .25 * Math.sin(t * 6.6 + i * Math.PI) : 1, sisi = i ? 1 : -1; l.position.set(CX + sisi * (8 * terang + 5 * (1 - terang)), 7.6, -47 * terang - 52 * (1 - terang)); l.color.copy(i ? c2 : c1).lerp(HANGAT, Math.max(terang, .35)); l.intensity = (a.id === 'teater' ? 34 : 95) * denyut * (1 - terang) + 110 * terang;
    });
    if (api.dekat) { const [l] = lights; l.position.set(CX - 3, 5.2, -62.6); l.color.copy(HANGAT); l.intensity = 42; } // sedang dilihat dari belakang panggung: satu lampu dipindah ke sana
  }
  return api;
}

/** Panel susunan acara. */
export function createPentasPanel(root, { onAcara, onMain, onKamera, onJalan }) {
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const pukul = j => { const m = Math.round(j * 60); return `${String(Math.floor(m / 60)).padStart(2, '0')}.${String(m % 60).padStart(2, '0')}`; };
  const kini = el('p', 'cap'), isi = el('p', 'isi'), orang = el('p', 'cap'), daftar = el('div', 'acara'), main = el('button', 'main'), kamera = el('div', 'kamera'), jalan = el('button', '', 'Jalan di dalam');
  const tombol = RUNDOWN.map((a, i) => { const b = el('button'); b.append(el('span', '', pukul(a.jam)), a.nama); b.onclick = () => onAcara(i); daftar.append(b); return b; });
  for (const k in KAMERA) { const b = el('button', '', KAMERA[k][0]); b.onclick = () => onKamera(k); kamera.append(b); }
  main.onclick = onMain; jalan.onclick = onJalan; kamera.append(jalan); root.append(el('h2', '', 'Pentas seni tahunan'), kini, isi, orang, main, kamera, daftar); let dulu = '';
  return { show(p) {
    const i = p.acara, habis = p.t >= p.total, kunci = [i, p.main, pukul(p.jam), p.hadir].join(); if (kunci === dulu) return; dulu = kunci;
    kini.textContent = `Pukul ${pukul(p.jam)}: ${RUNDOWN[i].nama}`; isi.textContent = RUNDOWN[i].isi; orang.textContent = `${p.hadir} dari ${p.kapasitas} penonton di lantai`;
    main.textContent = p.main ? 'Jeda' : habis ? 'Ulangi dari awal' : 'Putar'; tombol.forEach((b, k) => b.setAttribute('aria-pressed', k === i));
  } };
}
