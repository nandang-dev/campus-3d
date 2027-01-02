// Simulasi olahraga di dome (isi dome 'b'). Garis basket, futsal, dan voli dicat permanen; badminton memakai karpet portabel. Yang berganti hanya perlengkapannya.
// Dome dibagi empat bagian: sisi kiri / kanan, masing-masing depan / belakang. Cabang besar memakai satu sisi penuh. Logika permainannya di pertandingan.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BADMINTON, BASKET, FUTSAL, PETAK, TENIS_MEJA, VOLI, badminton, basket, catur, futsal, tenisMeja, voli } from './pertandingan.js';

const CX = -22.2, CZ = -50.2, LANTAI = .066;
const WARNA = { basket: '#fbfbf8', futsal: '#ffd02e', voli: '#1d4fa3' }; // garis permanen di lantai
const TIM = [['#d3202a', '#f4f2ec'], ['#2f6fbf', '#f0c04a'], ['#1f6b52', '#e08a4a'], ['#7a5a9a', '#a8c6d8']], BARIS = [CZ + 7.6, CZ - 7.6]; // BARIS: tengah bagian depan (dekat pintu) dan belakang
const BULU = [[-35.1, -26.5], [-17.9, -9.3]], PUSAT = [-30.7, -13.64]; // sumbu lapangan badminton dan sumbu tiap sisi
const kisi = (jenis, xs, zs) => (sisi, zona) => zs.flatMap(z => xs.map(x => [jenis, PUSAT[sisi] + x, BARIS[zona] + z]));
const MEJA = [-5.2, 0, 5.2], PAPAN = [-6, -2, 2, 6];
/** Pilihan cabang. penuh = memakai satu sisi dome. isi(sisi, zona) = daftar lapangan [jenis, x tengah, z tengah], semuanya memanjang depan-belakang. */
export const CABANG = {
  basket: { nama: 'Basket', penuh: true, isi: s => [['basket', PUSAT[s], CZ]] }, futsal: { nama: 'Futsal', penuh: true, isi: s => [['futsal', [-30.9, -13.5][s], CZ]] }, voli: { nama: 'Voli', penuh: true, isi: s => [['voli', PUSAT[s], CZ]] },
  bulu: { nama: 'Badminton', isi: (s, z) => BULU[s].map(x => ['badminton', x, BARIS[z]]) },
  meja: { nama: 'Tenis meja', isi: kisi('tenis meja', MEJA, [3.7, -3.7]) },
  catur: { nama: 'Catur', isi: kisi('catur', PAPAN, [5, 0, -5]) },
  campur: { nama: 'Tenis meja + catur', isi: (s, z) => [...kisi('tenis meja', MEJA, [3.7])(s, z), ...kisi('catur', PAPAN, [-2.4, -6])(s, z)] },
  kosong: { nama: 'Kosong', isi: () => [] },
};
const BUAT = { basket, futsal, voli, badminton, 'tenis meja': tenisMeja, catur }, lapanganDi = (k, s, z = 0) => CABANG[k].isi(s, z).map(([, x, zc]) => [x, zc]);
/** sport = pilihan untuk [kiri depan, kiri belakang, kanan depan, kanan belakang]. Mengganti satu bagian; cabang besar mengisi sisinya, dan pasangan cabang besar yang diganti jadi kosong. */
export function ubahBagian(sport, i, k) { const baru = [...sport], pasangan = i ^ 1; if (CABANG[k].penuh) baru[pasangan] = k; else if (CABANG[baru[pasangan]].penuh) baru[pasangan] = 'kosong'; baru[i] = k; return baru; }
/** Nama fase alat = cabang + nomor sisi (+ nomor bagian), dipakai juga untuk penghalang di mode jalan. 'sekat' = jaring di tengah dome. */
const BAGIAN = ['00', '01', '10', '11'], ALAT_SIMPAN = ['futsal0', 'futsal1', 'voli0', 'voli1', ...BAGIAN.map(b => 'bulu' + b)];
export const ALAT_FASE = [...ALAT_SIMPAN, ...['meja', 'catur', 'campur'].flatMap(k => BAGIAN.map(b => k + b)), 'sekat'];
/** Nama fase alat yang sedang tersimpan di gudang; kebalikan dari alat yang terpasang. */
export const SIMPAN_FASE = ALAT_SIMPAN.map(f => `simpan-${f}`);
export const perlu = (fase, sport) => {
  if (fase === 'sekat') return sport.some(k => CABANG[k].penuh) && [0, 2].every(i => sport[i] !== 'kosong' || sport[i + 1] !== 'kosong');
  const [, k, sisi, zona] = fase.match(/^(\D+)(\d)(\d?)$/); return sport[sisi * 2 + +(zona || 0)] === k;
};
/** Persediaan gudang: 12 meja tenis meja dan 24 set catur; yang tersisa di gudang = persediaan dikurangi yang dipakai. */
const STOK = { 'tenis meja': 12, catur: 24 };
export const KAMERA_OLAHRAGA = { tribun: ['Tribun', [-38.8, 5.7, -41.5], [-24, .4, -51.5]], ujung: ['Ujung', [-22.2, 6, -35.2], [-22.2, .2, -54]], atas: ['Atas', [-22.2, 36, -24], [-22.2, 0, -51]] };

export function createOlahraga({ scene, blockers }) {
  let seed = 3391; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = a => a[Math.floor(rnd() * a.length)];
  const root = new THREE.Group(); root.visible = false; scene.add(root);
  const M = (color, o) => new THREE.MeshStandardMaterial({ color, roughness: .7, side: THREE.DoubleSide, ...o });
  const jala = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.strokeStyle = '#fff'; g.lineWidth = 5; g.strokeRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; })();
  const mat = { biru: M(WARNA.voli), putih: M('#fbfbf8'), baja: M('#b9bfc0', { metalness: .5, roughness: .35 }), merah: M('#d3202a'), gelap: M('#23262b'), karpet: M('#1f7a52'), kayu: M('#a8743f'), jala: M('#ffffff', { map: jala, transparent: true, opacity: .75, depthWrite: false }), pelindung: M('#ffffff', { map: jala, transparent: true, opacity: .28, depthWrite: false }) };

  /* ---------- Garis permanen dan perlengkapan: satu mesh per bahan per kelompok ---------- */
  const cat = new THREE.Group(); cat.visible = false; scene.add(cat);
  function kumpul(phase, fn, induk = root) {
    const g = new THREE.Group(), bins = new Map(), add = (geo, m) => { const q = geo.index ? geo.toNonIndexed() : geo; (bins.get(m) ?? bins.set(m, []).get(m)).push(q); }; induk.add(g);
    const box = (a, b, p, q, z, w, m) => add(new THREE.BoxGeometry(b - a, q - p, w - z).translate((a + b) / 2, (p + q) / 2, (z + w) / 2), m), block = (...b) => blockers[1].push(Object.assign(b, { phase }));
    /** Lembar jala tegak dari (a, z) ke (b, w); mata = ukuran lubangnya. */
    const net = (a, z, b, w, y0, y1, mata = .12, m = mat.jala) => { const l = Math.hypot(b - a, w - z), geo = new THREE.PlaneGeometry(l, y1 - y0), uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * l / mata, uv.getY(i) * (y1 - y0) / mata); add(geo.rotateY(-Math.atan2(w - z, b - a)).translate((a + b) / 2, (y0 + y1) / 2, (z + w) / 2), m); };
    fn({ box, block, net, add }); for (const [m, list] of bins) { const o = new THREE.Mesh(mergeGeometries(list), m); o.receiveShadow = true; g.add(o); } return g;
  }
  for (const [n, k] of ['futsal', 'voli'].entries()) kumpul(null, ({ box, add }) => { // garis basket digambar expansion.js
    const m = M(WARNA[k]), w = .03, y = .0684 + n * .0005, garis = (a, b, z, e) => box(Math.min(a, b) - w, Math.max(a, b) + w, .062, y, Math.min(z, e) - w, Math.max(z, e) + w, m), busur = (x, z, r, dari, panjang) => add(new THREE.RingGeometry(r - .06, r, 40, 1, dari, panjang).rotateX(-Math.PI / 2).translate(x, y, z), m);
    for (const [x, z] of [0, 1].flatMap(s => lapanganDi(k, s))) {
      const { u: U, v: V } = k === 'futsal' ? FUTSAL : VOLI; garis(x - V, x + V, z, z); for (const s of [-1, 1]) { garis(x + s * V, x + s * V, z - U, z + U); garis(x - V, x + V, z + s * U, z + s * U); }
      if (k === 'futsal') { busur(x, z, 3, 0, Math.PI * 2); for (const s of [-1, 1]) { const e = z + s * U, G = FUTSAL.gawang; busur(x + G, e, 6, s > 0 ? 0 : -Math.PI / 2, Math.PI / 2); busur(x - G, e, 6, s > 0 ? Math.PI / 2 : Math.PI, Math.PI / 2); garis(x - G, x + G, e - s * 5.97, e - s * 5.97); } }
      if (k === 'voli') for (const s of [-1, 1]) { garis(x - V, x + V, z + s * 3, z + s * 3); add(new THREE.CircleGeometry(.09, 16).rotateX(-Math.PI / 2).translate(x + s * (V + .6), y, z), mat.baja); } // tutup lubang tiang
    }
  }, cat);
  const alat = {}, pasang = (fase, fn) => { alat[fase] = kumpul(fase, fn); };
  for (const sisi of [0, 1]) {
    pasang('futsal' + sisi, ({ box, block, net }) => { // dua gawang dan jaring penahan bola di kedua ujung
      const { u: U, gawang: G, tinggi: H } = FUTSAL, [[x, z]] = lapanganDi('futsal', sisi);
      for (const s of [-1, 1]) { const e = z + s * U; for (const o of [-1, 1]) { const p = x + o * (G + .04); box(p - .04, p + .04, LANTAI, H + .08, e - .04, e + .04, o < 0 ? mat.merah : mat.putih); box(p - .02, p + .02, LANTAI, .1, Math.min(e, e + s), Math.max(e, e + s), mat.baja); net(p, e, p, e + s, LANTAI, H); } box(x - G, x + G, H, H + .08, e - .04, e + .04, mat.putih); net(x - G, e + s, x + G, e + s, LANTAI, H); box(x - G, x + G, H - .02, H, Math.min(e, e + s), Math.max(e, e + s), mat.jala); block(x - G - .1, x + G + .1, Math.min(e, e + s), Math.max(e, e + s)); }
      for (const e of [-65.95, -34.45]) net(sisi ? CX : -40, e, sisi ? -4.4 : CX, e, 2.6, 8, .25, mat.pelindung);
    });
    pasang('voli' + sisi, ({ box, block, net }) => {
      const { v: V, net: N } = VOLI, [[x, z]] = lapanganDi('voli', sisi);
      for (const s of [-1, 1]) { const p = x + s * (V + .6); box(p - .05, p + .05, LANTAI, 2.55, z - .05, z + .05, mat.baja); box(p - .11, p + .11, LANTAI, 1.9, z - .11, z + .11, mat.biru); block(p - .15, p + .15, z - .15, z + .15); const a = x + s * V; box(a - .012, a + .012, N - 1, N + .8, z - .012, z + .012, mat.merah); }
      net(x - V - .5, z, x + V + .5, z, N - 1, N, .1); for (const y of [N - 1, N - .06]) box(x - V - .5, x + V + .5, y, y + .06, z - .01, z + .01, mat.putih); block(x - V - .6, x + V + .6, z - .05, z + .05);
    });
    for (const n of [0, 1]) pasang(`bulu${sisi}${n}`, ({ box, block, net }) => { // badminton: karpet gulung bergaris dan tiang berpemberat, semuanya portabel
      const { u: U, v: V, net: N } = BADMINTON, z = BARIS[n], y = LANTAI + .016, garis = (a, b, p, q) => box(Math.min(a, b) - .022, Math.max(a, b) + .022, y, y + .005, Math.min(p, q) - .022, Math.max(p, q) + .022, mat.putih);
      for (const x of BULU[sisi]) {
        box(x - V - .6, x + V + .6, .062, y, z - U - .6, z + U + .6, mat.karpet); for (const s of [-1, 1]) { garis(x + s * V, x + s * V, z - U, z + U); garis(x + s * 2.59, x + s * 2.59, z - U, z + U); for (const d of [U, U - .76, 1.98]) garis(x - V, x + V, z + s * d, z + s * d); garis(x, x, z + s * 1.98, z + s * U); }
        for (const s of [-1, 1]) { const p = x + s * (V + .03); box(p - .025, p + .025, LANTAI, N, z - .025, z + .025, mat.baja); box(p - .15, p + .15, LANTAI, LANTAI + .1, z - .25, z + .25, mat.gelap); } net(x - V, z, x + V, z, N - .76, N - .02, .06); box(x - V, x + V, N - .07, N, z - .01, z + .01, mat.putih); block(x - V - .15, x + V + .15, z - .1, z + .1); }
    });
  }
  function buatMeja({ box, block, net }, list) { const { u: U, v: V, meja: H, net: N } = TENIS_MEJA;
      for (const [x, z] of list) { box(x - V, x + V, H - .025, H, z - U, z + U, mat.biru); for (const s of [-1, 1]) { box(x + s * (V - .01) - .01, x + s * (V - .01) + .01, H, H + .002, z - U, z + U, mat.putih); box(x - V, x + V, H, H + .002, z + s * (U - .01) - .01, z + s * (U - .01) + .01, mat.putih); for (const o of [-1, 1]) box(x + o * .55 - .025, x + o * .55 + .025, LANTAI, H - .025, z + s * .9 - .025, z + s * .9 + .025, mat.gelap); } box(x - .002, x + .002, H, H + .002, z - U, z + U, mat.putih); net(x - V - .15, z, x + V + .15, z, H, H + N, .03); box(x - V - .15, x + V + .15, H + N - .012, H + N, z - .004, z + .004, mat.putih); block(x - V, x + V, z - U, z + U); } }
  function buatCatur({ box, block }, list) { for (const [x, z] of list) { box(x - .45, x + .45, .71, .74, z - .36, z + .36, mat.kayu); for (const a of [-.4, .4]) for (const b of [-.31, .31]) box(x + a - .02, x + a + .02, LANTAI, .71, z + b - .02, z + b + .02, mat.gelap);
      box(x - .225, x + .225, .74, .752, z - .225, z + .225, mat.gelap); for (let f = 0; f < 8; f++) for (let b = 0; b < 8; b++) if ((f + b) % 2) box(x + (f - 4) * PETAK, x + (f - 3) * PETAK, .752, .7535, z + (b - 4) * PETAK, z + (b - 3) * PETAK, mat.putih); box(x + .29, x + .41, .74, .8, z - .09, z + .09, mat.merah); // jam catur
      for (const s of [-1, 1]) { const c = z + s * .66; box(x - .21, x + .21, .44, .48, c - .2, c + .2, mat.biru); box(x - .21, x + .21, .55, .9, c + s * .2 - .015, c + s * .2 + .015, mat.biru); for (const a of [-.18, .18]) for (const b of [-.17, .17]) box(x + a - .012, x + a + .012, LANTAI, .44, c + b - .012, c + b + .012, mat.baja); } block(x - .45, x + .45, z - .85, z + .85); } }
  for (const b of BAGIAN) {
    const [sisi, zona] = [+b[0], +b[1]], cx = PUSAT[sisi], cz = BARIS[zona], ambil = (k, jenis) => CABANG[k].isi(sisi, zona).filter(l => l[0] === jenis).map(l => l.slice(1));
    /** Pembatas pendek 70 cm supaya bola tidak masuk ke meja sebelah. */
    const pembatas = ({ box, block }, zs, tengah) => { const papan = (a, b, z, w) => { box(a, b, LANTAI + .05, .7, z, w, mat.biru); block(a, b, z, w); }; for (const z of zs) for (const x of [-2.6, 2.6]) for (const o of [-1, 1]) papan(cx + x - .015, cx + x + .015, cz + z + o * 1.1 - .9, cz + z + o * 1.1 + .9); for (const x of MEJA) papan(cx + x - 1.1, cx + x + 1.1, cz + tengah - .015, cz + tengah + .015); };
    pasang('meja' + b, t => { buatMeja(t, ambil('meja', 'tenis meja')); pembatas(t, [3.7, -3.7], 0); });
    pasang('catur' + b, t => buatCatur(t, ambil('catur', 'catur')));
    pasang('campur' + b, t => { buatMeja(t, ambil('campur', 'tenis meja')); buatCatur(t, ambil('campur', 'catur')); pembatas(t, [3.7], 0); });
  }
  pasang('sekat', ({ box, block, net }) => { net(CX, CZ - 15, CX, CZ + 15, LANTAI, 5, .25, mat.pelindung); box(CX - .02, CX + .02, 4.98, 5.03, CZ - 15, CZ + 15, mat.baja); block(CX - .05, CX + .05, CZ - 15, CZ + 15); });
  /* Gudang dome: tiap alat punya tempat, kosong selama alatnya dipakai */
  const gudang = new THREE.Group(), simpan = {}; gudang.visible = false; scene.add(gudang);
  for (const f of ALAT_SIMPAN) simpan[f] = kumpul(`simpan-${f}`, ({ box, block, net, add }) => {
    const sisi = +f.match(/\d/)[0], batang = (x, y, z, l, r, m, tegak) => { const g = new THREE.CylinderGeometry(r, r, l, 14); if (!tegak) g.rotateZ(Math.PI / 2); add(g.translate(x, y, z), m); };
    if (f.startsWith('futsal')) for (const k of [0, 1]) { // gawang disusun saling masuk
      const e = -32.5 + (sisi * 2 + k) * .36, x = -41.1, G = FUTSAL.gawang, H = FUTSAL.tinggi; for (const o of [-1, 1]) { const p = x + o * (G + .04); box(p - .04, p + .04, LANTAI, H + .08, e - .04, e + .04, o < 0 ? mat.merah : mat.putih); box(p - .02, p + .02, LANTAI, .1, e, e + 1, mat.baja); net(p, e, p, e + 1, LANTAI, H); } box(x - G, x + G, H, H + .08, e - .04, e + .04, mat.putih); net(x - G, e + 1, x + G, e + 1, LANTAI, H); block(x - G - .1, x + G + .1, e, e + 1);
    } else if (f.startsWith('voli')) { const y = 1.05 + sisi * .5; for (const o of [0, .2]) { batang(-41.3, y + o, -33.72, 2.5, .05, mat.baja); batang(-41.6, y + o, -33.72, 1.7, .1, mat.biru); } box(-39.9, -39.3, y - .05, y + .2, -33.85, -33.55, mat.putih); } // tiang di rak dinding, net terlipat di ujungnya
    else {
      const baris = +f.at(-1), z = baris ? -33.2 : -31, y0 = LANTAI + sisi * .78; // karpet: satu palet beroda untuk dua lapangan, delapan gulungan
      box(-33.3, -31.4, y0 + .04, y0 + .1, z - .62, z + .62, mat.gelap); for (let i = 0; i < 8; i++) batang(-32.35, y0 + .25 + (i >> 2) * .28, z - .45 + i % 4 * .3, 1.8, .14, mat.karpet); block(-33.3, -31.4, z - .62, z + .62);
      for (let i = 0; i < 4; i++) { const x = -42.6 + (baris * 2 + sisi) * 1.1 + i * .24; batang(x, .8, -33.3, 1.5, .025, mat.baja, true); box(x - .1, x + .1, LANTAI, LANTAI + .1, -33.5, -33.1, mat.gelap); block(x - .1, x + .1, -33.5, -33.1); } }
  }, gudang);
  kumpul(null, ({ box, block }) => { for (const x of [-42.6, -40.2]) for (const y of [.97, 1.47]) box(x - .03, x + .03, y, y + .04, -33.9, -33.55, mat.gelap); for (const x of [-33.28, -31.42]) for (const z of [-33.8, -32.58, -31.6, -30.4]) box(x - .03, x + .03, LANTAI, 1.7, z - .03, z + .03, mat.baja); for (const z of [-33.2, -31]) box(-33.3, -31.4, .8, .86, z - .62, z + .62, mat.baja); }, gudang); // rak tetap

  const tumpuk = { 'tenis meja': [], catur: [] }; // per 3 meja dan per 4 papan, supaya jumlah di gudang berkurang saat dipakai
  for (let n = 0; n < 4; n++) tumpuk['tenis meja'].push(kumpul(null, ({ box }) => { for (let i = 0; i < 3; i++) { const z = -31.95 + (n * 3 + i) * .12; box(-39.2, -37.7, .15, 1.52, z, z + .05, mat.biru); box(-39.2, -37.7, 1.5, 1.525, z, z + .05, mat.putih); box(-39, -37.9, LANTAI, .15, z, z + .05, mat.gelap); } }, gudang));
  for (let n = 0; n < 6; n++) tumpuk.catur.push(kumpul(null, ({ box }) => { const y = LANTAI + n * .24; for (let i = 0; i < 4; i++) { box(-29.1, -28.2, y + i * .035, y + i * .035 + .03, -32.6, -31.9, mat.kayu); box(-29 + i * .2, -28.83 + i * .2, y + .145, y + .215, -32.5, -32.05, mat.gelap); } }, gudang));
  blockers[1].push(Object.assign([-39.2, -37.7, -31.95, -30.55], { phase: 's' }), Object.assign([-29.1, -28.2, -32.6, -31.9], { phase: 's' }));

  /** Ring basket menempel di dinding belakang dan di tepi balkon depan; lengannya terlipat ke atas selama sisinya dipakai cabang lain. */
  const ring = [0, 1].flatMap(sisi => [-1, 1].map(s => {
    const x = PUSAT[sisi], back = s > 0 ? -35.8 : -66.1, P0 = 3.4, face = CZ + s * 12.8, rim = CZ + s * BASKET.ring, g = new THREE.Group(); g.position.set(x, P0, back);
    const isi = kumpul(null, ({ box, add }) => { const kotak = (a, b, p, q, z, w, m) => box(a, b, p - P0, q - P0, Math.min(z, w) - back, Math.max(z, w) - back, m); for (const o of [-.45, .45]) kotak(o - .05, o + .05, 3.35, 3.45, face, back, mat.baja); kotak(-.9, .9, 2.9, 3.95, face - .02, face + .02, mat.putih); for (const [a, b, p, q] of [[-.3, .3, 3.05, 3.1], [-.3, .3, 3.45, 3.5], [-.3, -.25, 3.05, 3.5], [.25, .3, 3.05, 3.5]]) kotak(a, b, p, q, face - .03, face + .03, mat.merah);
      add(new THREE.TorusGeometry(.225, .018, 8, 24).rotateX(Math.PI / 2).translate(0, 3.05 - P0, rim - back), mat.merah); add(new THREE.CylinderGeometry(.22, .14, .42, 14, 3, true).translate(0, 2.83 - P0, rim - back), mat.jala); kotak(-.05, .05, 3.03, 3.07, face, rim + s * .22, mat.merah); }, g);
    isi.userData = { sisi, s }; root.add(g); kumpul(null, ({ box }) => { for (const o of [-.45, .45]) if (s < 0) box(x + o - .05, x + o + .05, LANTAI, 3.45, back + .05, back + .15, mat.baja); else box(x + o - .05, x + o + .05, 3.35, 3.5, back - .05, back + 1.2, mat.baja); }); /* yang depan menggantung di bawah pelat balkon */ return isi;
  }));

  /* ---------- Pemain: satu mesh per bagian tubuh ---------- */
  const MAKS = 96, SKIN = ['#c68e63', '#b57c52', '#d6a57c', '#a56d45'], HAIR = ['#15120f', '#241a13', '#2e2119'];
  const geo = {
    torso: new THREE.CylinderGeometry(.18, .15, .56, 12).scale(1.12, 1, .68).translate(0, 1.1, 0), celana: new THREE.CylinderGeometry(.165, .2, .3, 12).scale(1.1, 1, .8).translate(0, .74, 0), kepala: new THREE.SphereGeometry(.115, 14, 12).translate(0, 1.54, 0), rambut: new THREE.SphereGeometry(.13, 14, 10, 0, Math.PI * 2, 0, 1.5).rotateX(-.62).translate(0, 1.555, -.012),
    kakiL: new THREE.CylinderGeometry(.06, .045, .8, 10).translate(0, -.4, 0), lenganL: new THREE.CylinderGeometry(.045, .035, .56, 10).translate(0, -.27, 0), sepatuL: new THREE.BoxGeometry(.1, .08, .25).translate(0, -.81, .05),
    raket: mergeGeometries([new THREE.CylinderGeometry(.01, .01, .42, 6).translate(0, -.75, 0), new THREE.TorusGeometry(.12, .009, 6, 18).scale(.85, 1.1, 1).translate(0, -1.08, 0)].map(g => g.toNonIndexed())),
    bet: new THREE.CylinderGeometry(.08, .08, .015, 14).rotateX(Math.PI / 2).translate(0, -.66, 0),
  }; for (const k of ['kaki', 'lengan', 'sepatu']) geo[k + 'R'] = geo[k + 'L'];
  const P = {}; for (const k in geo) { const o = P[k] = new THREE.InstancedMesh(geo[k], new THREE.MeshStandardMaterial({ roughness: .8 }), MAKS); o.frustumCulled = false; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); root.add(o); }
  const blob = new THREE.InstancedMesh(new THREE.CircleGeometry(.27, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#101418', transparent: true, opacity: .26, depthWrite: false }), MAKS); blob.frustumCulled = false; root.add(blob);
  const base = new THREE.Matrix4(), m4 = new THREE.Matrix4(), rot = new THREE.Matrix4(), q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), vp = new THREE.Vector3(), vs = new THREE.Vector3(1, 1, 1), e = new THREE.Euler(), col = new THREE.Color();
  const nol = new THREE.Matrix4().makeScale(0, 0, 0), sendi = (k, i, x, y, rx, rz = 0) => P[k].setMatrixAt(i, m4.makeTranslation(x, y, 0).multiply(rot.makeRotationFromEuler(e.set(rx, 0, rz))).premultiply(base));
  /** Pemain catur: duduk, tangan di tepi meja, terulur saat melangkah. */
  function gambarDuduk(p, i, x, z) {
    p.hadap = p.u > 0 ? Math.PI : 0; base.compose(vp.set(x, LANTAI - .36, z), q.setFromAxisAngle(UP, p.hadap), vs); for (const k of ['torso', 'celana', 'kepala', 'rambut']) P[k].setMatrixAt(i, base);
    for (const [k, s] of [['L', 1], ['R', -1]]) { P['kaki' + k].setMatrixAt(i, m4.makeTranslation(s * .085, .86, 0).multiply(rot.makeRotationX(-1.5)).scale(vp.set(1, .6, 1)).premultiply(base)); P['sepatu' + k].setMatrixAt(i, nol); } const h = p.ayun > 0 ? Math.sin(p.ayun / .6 * Math.PI) : 0;
    sendi('lenganL', i, .225, 1.35, -.75, -.25); sendi('lenganR', i, -.225, 1.35, -.75 - h * .55, .25 + h * .2); P.raket.setMatrixAt(i, nol); P.bet.setMatrixAt(i, nol); blob.setMatrixAt(i, nol);
  }
  function gambarPemain(p, i, [cx, cz], bola, dt, jenis) {
    const x = cx + p.v, z = cz + p.u, laju = Math.hypot(p.su, p.sv), ke = laju > 1.6 && (p.gaya === 'tendang' || jenis === 'basket') ? Math.atan2(p.sv, p.su) : Math.atan2(bola.v - p.v, bola.u - p.u); p.hadap += Math.atan2(Math.sin(ke - p.hadap), Math.cos(ke - p.hadap)) * Math.min(1, dt * 9); if (p.duduk) return gambarDuduk(p, i, x, z);
    p.fase = (p.fase ?? i) + laju * dt * 2.6; const naik = p.lompat > 0 ? Math.sin(p.lompat / .5 * Math.PI) * .5 : 0, a = Math.sin(p.fase) * Math.min(.9, laju * .22), h = p.ayun > 0 ? Math.sin(Math.min(1, p.ayun / .35) * Math.PI) : 0;
    base.compose(vp.set(x, LANTAI + naik + Math.abs(Math.cos(p.fase)) * .03 * Math.min(1, laju), z), q.setFromAxisAngle(UP, p.hadap), vs); for (const k of ['torso', 'celana', 'kepala', 'rambut']) P[k].setMatrixAt(i, base);
    const tendang = p.gaya === 'tendang' ? h * 1.1 : 0; for (const k of ['kaki', 'sepatu']) { sendi(k + 'L', i, .085, .86, a); sendi(k + 'R', i, -.085, .86, -a - tendang); }
    let l = -a * .8 - .15, r = a * .8 - .15, lz = .12, rz = -.12; if (p.gaya === 'bawah' && h) l = r = -.5 - h * .8; else if (p.gaya === 'atas' && h) l = r = -2.6; else if (p.gaya === 'smes' && (h || naik)) { l = -1.6; r = -3 + h * 1.1; } else if (p.gaya === 'pukul' && h) r = -1.9 + h * 1.2; else if (p.gaya === 'tangkap' && h) { l = r = -1.5; lz = .4; rz = -.4; } else if (p.gaya === 'bet') { l = -.7; r = -.75 - h * .6; rz = -.35 + h * .6; } else if (naik) l = r = -2.7;
    sendi('lenganL', i, .225, 1.35, l, lz); sendi('lenganR', i, -.225, 1.35, r, rz); if (jenis === 'badminton') sendi('raket', i, -.225, 1.35, r - .25, rz); else P.raket.setMatrixAt(i, nol); if (jenis === 'tenis meja') sendi('bet', i, -.225, 1.35, r, rz); else P.bet.setMatrixAt(i, nol); blob.setMatrixAt(i, m4.makeTranslation(x, LANTAI + .03, z));
  }
  const bolaGeo = { 'tenis meja': new THREE.SphereGeometry(.028, 12, 10), catur: new THREE.SphereGeometry(.001, 3, 2), basket: new THREE.SphereGeometry(.12, 18, 14), futsal: new THREE.SphereGeometry(.11, 18, 14), voli: new THREE.SphereGeometry(.12, 18, 14), badminton: mergeGeometries([new THREE.ConeGeometry(.045, .09, 10, 1, true).rotateX(Math.PI).translate(0, .05, 0), new THREE.SphereGeometry(.02, 8, 6)].map(g => g.toNonIndexed())) };
  const bola = Array.from({ length: 24 }, () => { const o = new THREE.Mesh(bolaGeo.futsal, new THREE.MeshStandardMaterial({ color: '#fff', roughness: .5, side: THREE.DoubleSide })); root.add(o); return o; });

  /* ---------- Bidak catur: satu mesh per jenis ---------- */
  const putar = pts => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), 12), kaki = [[0, 0], [.017, 0], [.017, .006], [.009, .014]];
  const BIDAK = { P: putar([...kaki, [.007, .028], [.011, .032], [.011, .04], [0, .046]]), B: putar([...kaki, [.011, .04], [.015, .042], [.015, .054], [0, .054]]), K: mergeGeometries([putar([...kaki, [.01, .024], [0, .026]]), new THREE.BoxGeometry(.012, .03, .026).rotateX(-.35).translate(0, .04, .004)].map(g => g.toNonIndexed())), G: putar([...kaki, [.007, .04], [.012, .046], [.008, .06], [0, .068]]), M: putar([...kaki, [.008, .055], [.014, .072], [.006, .076], [0, .082]]), R: putar([...kaki, [.009, .058], [.014, .074], [.004, .078], [.004, .092], [0, .092]]) };
  const bidak = {}; for (const k in BIDAK) { const o = bidak[k] = new THREE.InstancedMesh(BIDAK[k], new THREE.MeshStandardMaterial({ roughness: .5, side: THREE.DoubleSide }), 48 * (k === 'P' ? 16 : 'MR'.includes(k) ? 2 : 4)); o.frustumCulled = false; root.add(o); }
  function gambarBidak(paksa) {
    const papan = laga.filter(q => q.jenis === 'catur'); if (!paksa && !papan.some(q => q.l.ubah)) return; const n = {}; for (const k in bidak) n[k] = 0;
    for (const { l, c } of papan) for (const b of l.bidak) if (b.hidup) { const o = bidak[b.jenis], i = n[b.jenis]++; o.setMatrixAt(i, m4.makeTranslation(c[0] + b.v, .754 + b.y, c[1] + b.u)); o.setColorAt(i, col.set(b.c ? '#3a2a20' : '#f3ead6')); }
    for (const k in bidak) { const o = bidak[k]; o.count = n[k]; o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true; }
  }

  let sport = Array(4).fill('kosong'), laga = []; // laga: pertandingan yang berjalan { l, c, bagian, jenis, nama }
  let batas = null; const tandai = () => { const ke = {}; for (const q of laga) q.sepi = !!batas && (ke[q.jenis] = (ke[q.jenis] ?? 0) + 1) > (batas[q.jenis] ?? 0); };
  const berbola = () => laga.filter(q => q.jenis !== 'catur');
  const api = { root, cat, gudang, simpan, main: true, get sport() { return sport; }, /** Tampilkan sisa meja dan papan di gudang; main = dome sedang dipakai olahraga. */
    isiGudang(main) { for (const k in tumpuk) { const pakai = main ? laga.filter(q => q.jenis === k).length : 0, per = STOK[k] / tumpuk[k].length; tumpuk[k].forEach((g, i) => { g.visible = i < Math.ceil((STOK[k] - pakai) / per); }); } },
    get jumlah() { return laga.length; }, /** Batasi lapangan yang ada pemainnya, { jenis: jumlah }; null = semua dipakai. */
    batasi(n) { batas = n; tandai(); gambarkan(1 / 60); }, skor: () => berbola().filter(q => !q.sepi).map(({ nama, l }) => [nama, ...l.score]),
    /** Pasang cabang untuk keempat bagian; bagian yang tidak berubah melanjutkan pertandingannya. */
    pilih(baru) {
      const lama = laga, dulu = sport; sport = [...baru];
      laga = sport.flatMap((k, i) => i % 2 && CABANG[k].penuh ? [] : k === dulu[i] ? lama.filter(q => q.bagian === i) : CABANG[k].isi(i >> 1, i % 2).map(([jenis, ...c]) => { const l = BUAT[jenis](rnd); for (let n = 0; n < 90; n++) l.update(1 / 60); return { l, c, bagian: i, jenis }; }));
      const jumlah = {}, ke = {}; for (const q of laga) jumlah[q.jenis] = (jumlah[q.jenis] ?? 0) + 1; for (const q of laga) { const n = ke[q.jenis] = (ke[q.jenis] ?? 0) + 1, nama = q.jenis[0].toUpperCase() + q.jenis.slice(1); q.nama = jumlah[q.jenis] > 1 ? `${nama} ${n}` : nama; }
      tandai(); for (const f in alat) alat[f].visible = perlu(f, sport); api.isiGudang(true);
      let i = 0; laga.forEach((q, n) => { for (const p of q.l.players) { const kulit = p.kulit ??= pick(SKIN), warna = { torso: p.kiper ? '#3fae5a' : TIM[n % TIM.length][p.team], celana: p.team ? '#20262d' : '#f4f2ec', kepala: kulit, rambut: p.rambut ??= pick(HAIR), kakiL: kulit, kakiR: kulit, lenganL: kulit, lenganR: kulit, sepatuL: '#23262b', sepatuR: '#23262b', raket: '#e6e9ea', bet: '#c4262e' }; for (const b in warna) P[b].setColorAt(i, col.set(warna[b])); i++; } });
      for (const b in P) { P[b].count = i; if (P[b].instanceColor) P[b].instanceColor.needsUpdate = true; } blob.count = i; bola.forEach((o, n) => { const q = berbola()[n]; o.visible = !!q; if (!q) return; o.geometry = bolaGeo[q.jenis]; o.material.color.set({ basket: '#d9692b', voli: '#ffd95a' }[q.jenis] ?? '#ffffff'); }); gambarkan(1 / 60); gambarBidak(true);
    },
    update(dt) { for (const g of ring) { const { sisi, s } = g.userData, ke = sport[sisi * 2] === 'basket' ? 0 : s * Math.PI / 2; g.rotation.x += (ke - g.rotation.x) * Math.min(1, dt * 3); } if (!api.main || !laga.length) return; for (const q of laga) q.l.update(dt); gambarkan(dt); gambarBidak(); },
  };
  function gambarkan(dt) {
    let i = 0, n = 0; laga.forEach(({ l, c, jenis, sepi }) => { const b = l.ball; for (const p of l.players) { if (sepi) { for (const k in P) P[k].setMatrixAt(i, nol); blob.setMatrixAt(i++, nol); } else gambarPemain(p, i++, c, b, dt, jenis); } if (jenis === 'catur') return; const o = bola[n++]; o.visible = !sepi; const x = c[0] + b.v, y = LANTAI + b.y, z = c[1] + b.u; if (jenis === 'badminton') { vp.set(o.position.x - x, o.position.y - y, o.position.z - z); if (vp.lengthSq() > 1e-6) o.quaternion.setFromUnitVectors(UP, vp.normalize()); } else { o.rotation.x += (z - o.position.z) * 6; o.rotation.z -= (x - o.position.x) * 6; } o.position.set(x, y, z); });
    for (const b in P) P[b].instanceMatrix.needsUpdate = true; blob.instanceMatrix.needsUpdate = true;
  }
  return api;
}

/** Panel pilihan cabang olahraga. */
export function createOlahragaPanel(root, { onPilih, onMain, onKamera, onJalan, onTutup }) {
  const el = (tag, cls, text) => { const o = document.createElement(tag); if (cls) o.className = cls; if (text !== undefined) o.textContent = text; return o; };
  const tutup = el('button', 'x', '×'), skor = el('div', 'skor'), main = el('button', 'main'), kamera = el('div', 'kamera'), jalan = el('button', '', 'Jalan di dalam'), garis = el('div', 'garis'); tutup.setAttribute('aria-label', 'Tutup simulasi olahraga'); tutup.onclick = onTutup;
  const denah = el('div', 'denah'), pilihan = el('div', 'kamera'), judul = el('p', 'cap'), NAMA = ['Kiri depan', 'Kiri belakang', 'Kanan depan', 'Kanan belakang']; let aktif = 0, kini = null;
  denah.setAttribute('role', 'group'); denah.setAttribute('aria-label', 'Denah dome'); // baris atas = bagian belakang, sama seperti kamera Atas
  const petak = NAMA.map((_, i) => { const b = el('button'); b.style.gridArea = `${i % 2 ? 1 : 2} / ${(i >> 1) + 1}`; b.onclick = () => { aktif = i; dulu = ''; api.show(kini); }; denah.append(b); return b; });
  const tombol = Object.entries(CABANG).map(([k, c]) => { const b = el('button', '', c.nama); b.onclick = () => onPilih(aktif, k); pilihan.append(b); return [k, b]; });
  for (const [k, w] of Object.entries(WARNA)) { const o = el('span', '', k[0].toUpperCase() + k.slice(1)), t = el('i'); t.style.background = w; o.prepend(t); garis.append(o); }
  for (const k in KAMERA_OLAHRAGA) { const b = el('button', '', KAMERA_OLAHRAGA[k][0]); b.onclick = () => onKamera(k); kamera.append(b); }
  main.onclick = onMain; jalan.onclick = onJalan; kamera.append(jalan); root.append(tutup, el('h2', '', 'Simulasi olahraga'), el('p', 'cap', 'Denah dome: pilih bagian'), denah, judul, pilihan, skor, main, el('p', 'cap', 'Garis permanen di lantai'), garis, el('p', 'cap', 'Kamera'), kamera); let dulu = '';
  const api = { show(o) {
    kini = o; const s = o.skor(), kunci = [o.sport, o.main, s].join(); if (kunci === dulu) return; dulu = kunci; const penuh = CABANG[o.sport[aktif]].penuh; if (penuh) aktif &= ~1;
    petak.forEach((b, i) => { const k = o.sport[i], p = CABANG[k].penuh; b.hidden = p && i % 2 === 1; b.style.gridRow = p ? '1 / 3' : i % 2 ? '1' : '2'; b.textContent = CABANG[k].nama; b.setAttribute('aria-label', `${p ? NAMA[i].split(' ')[0] : NAMA[i]}: ${CABANG[k].nama}`); b.setAttribute('aria-pressed', i === aktif); });
    judul.textContent = `Isi ${(penuh ? 'sisi ' + NAMA[aktif].split(' ')[0] : 'bagian ' + NAMA[aktif]).toLowerCase()}`; for (const [k, b] of tombol) b.setAttribute('aria-pressed', k === o.sport[aktif]);
    main.textContent = o.main ? 'Jeda' : 'Putar'; main.hidden = !o.jumlah; skor.hidden = !s.length; skor.replaceChildren(...s.map(([nama, a, b]) => { const d = el('div'); d.append(el('span', '', nama), el('b', '', `${a} - ${b}`)); return d; }));
  } };
  return api;
}
