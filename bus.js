// Hari tour: ukuran bus dan Elf, gerbang geser depan, dan lintasan mundur masuk / maju keluar.
import * as THREE from 'three';

/** Kendaraan tour (meter). wb = jarak sumbu, fo = tonjolan depan, radius = putaran sudut depan terluar; semuanya perkiraan aman. */
export const TOUR = {
  besar: { nama: 'Bus besar', length: 12, width: 2.5, height: 3.6, wb: 6.1, fo: 2.6, radius: 12, wheel: .5, stripe: '#2f7d57' },
  sedang: { nama: 'Bus kecil', length: 8.5, width: 2.2, height: 3.1, wb: 4.2, fo: 1.8, radius: 8.8, wheel: .42, stripe: '#d9692b' },
  elf: { nama: 'Elf', length: 7, width: 2.05, height: 2.75, wb: 3.9, fo: 1.2, radius: 7.6, wheel: .38, stripe: '#2d4f73' },
};
/** Rombongan siap pakai untuk tombol Tour; di panel Fase jumlah tiap kendaraan bisa diatur sendiri. */
export const ROMBONGAN = { besar: ['besar'], sedang: ['sedang'], sedang2: ['sedang', 'sedang'], elf: ['elf'], elf3: ['elf', 'elf', 'elf'], campur: ['besar', 'sedang', 'elf'], acara: ['besar', 'besar', 'besar'] };
/** Nama rombongan, misalnya "1 bus besar + 2 Elf". */
export function sebut(list) {
  const isi = Object.entries(TOUR).map(([k, t]) => [list.filter(q => q === k).length, t.nama]).filter(([n]) => n);
  return isi.length === 1 && isi[0][0] === 1 ? isi[0][1] : isi.map(([n, nama]) => `${n} ${nama === 'Elf' ? nama : nama.toLowerCase()}`).join(' + ');
}
/** Jalur masuk di balik gerbang kiri: bukaan x0..x1; x dan nose = posisi kendaraan yang parkir di jalur ini saat jalur samping penuh; lane = lajur jalan yang dituju. */
export const BAY_BUS = { x: -16, nose: 26.7, x0: -18, x1: -12, lane: 30.7 };
/** Jalur samping untuk parkir rombongan: tepi = sisi badan yang merapat ke benteng (sisa ± 25 cm), moncong terdepan, dan batas belakang; sela = jarak antar kendaraan. Bukaan lahan parkir tetap kosong. */
const SISI = { tepi: -17.74, depan: -1.2, belakang: -26.05, sela: .6 };
export const MAKS = 6; // jumlah kendaraan yang disiapkan; di jalur samping paling banyak 4
/** Tempat parkir rombongan di tepi kiri jalan Gedung 2: [moncong terdepan, batas belakang]. Lajur kanannya tetap kosong supaya bus kampus bisa lewat, dan kedua penyeberangan (ujung selasar dan depan dome) tidak tertutup. */
const RUAS = [9.72, -27.72];
/** Dua bus milik universitas, disimpan berdampingan di ujung belakang jalan Gedung 2. jalur = pergeseran ke samping [z awal, z akhir, x awal, x akhir] yang diikuti sumbu belakang; letaknya sebelum digeser TOUR_UNI, seperti jalur tour. Geserannya landai supaya moncong tidak berayun ke jalan kaki di samping dome. */
export const BUS_KAMPUS = [-18.6, -14.2].map((x, i) => ({ kind: 'besar', slot: { x, nose: -55, gerbang: -15.9, jalur: [[-63.7, i ? -45 : -36.6, x, -13.65], [7, 19, -13.65, -15.9]] } }));
/** Tahap universitas: rombongan memakai gerbang dan jalan Gedung 2, yang ukurannya sama dengan jalur kiri, hanya digeser sejauh ini. */
export const TOUR_UNI = -33;
/** Atur tempat parkir rombongan, urut dari yang masuk paling awal. Bila jalur samping tidak cukup, satu kendaraan berhenti di jalur gerbang kiri (depan = true). null = tidak muat. */
export function susun(list, uni = false) { // uni = jalan Gedung 2: lebih panjang, jadi tidak perlu tempat di jalur gerbang
  const urut = l => [...l].sort((a, b) => TOUR[b].length - TOUR[a].length), total = l => l.reduce((n, k) => n + TOUR[k].length, 0) + SISI.sela * Math.max(0, l.length - 1);
  if (uni) {
    if (list.length > MAKS || total(list) > RUAS[0] - RUAS[1]) return null; const slots = []; let nose = RUAS[0];
    for (const k of urut(list).reverse()) { slots.unshift({ kind: k, slot: { x: SISI.tepi + TOUR[k].width / 2, nose, awal: RUAS[0] } }); nose -= TOUR[k].length + SISI.sela; }
    return { slots, depan: false };
  }
  const isi = [...list].sort((a, b) => TOUR[b].length - TOUR[a].length), panjang = l => l.reduce((n, k) => n + TOUR[k].length, 0) + SISI.sela * Math.max(0, l.length - 1), muat = l => panjang(l) <= SISI.depan - SISI.belakang;
  let depan = null; if (!muat(isi)) { const i = isi.map((_, i) => i).reverse().find(i => muat(isi.filter((_, j) => j !== i))); if (i === undefined) return null; [depan] = isi.splice(i, 1); }
  const slots = []; let nose = SISI.depan; for (const k of [...isi].reverse()) { slots.unshift({ kind: k, slot: { x: SISI.tepi + TOUR[k].width / 2, nose } }); nose -= TOUR[k].length + SISI.sela; }
  if (depan) slots.push({ kind: depan, slot: { x: BAY_BUS.x, nose: BAY_BUS.nose } });
  return slots.length > 4 ? null : { slots, depan: !!depan };
}
/** Gerbang geser: lebar daun, posisi tertutup tiap daun, dan tempat menumpuknya di dalam pagar saat terbuka. Urutan: kiri (masuk), tengah (antar jemput), kanan (keluar), lalu pintu pejalan kaki. */
export const GATE_Z = 27.32;
export const GATES = [{ w: 2.88, from: [-17.75, -14.92], to: -11.95 }, { w: 2.1, from: [-8.62, -6.55], to: -4.3 }, { w: 3.7, from: [8.55], to: 4.6 }, { w: 1.55, from: [-1.52, -.02], to: 1.6 }];

/** Lintasan keluar: lurus, lalu belok kiri sampai sejajar jalan. Tiap titik = tengah badan dan arah hadap; masuk = urutan dibalik. */
export function tourPath({ length, width, wb, fo, radius }, slot) {
  const R = Math.sqrt(radius ** 2 - (wb + fo) ** 2) - width / 2, MID = wb + fo - length / 2, STEP = .05, turn = [], pts = [];
  let x = 0, z = 0, h = 0, k = 0;
  while (h < Math.PI / 2 - .002) { // setir diputar bertahap sepanjang ± 2 radius
    const want = Math.PI / 2 - h <= k * k * R + .001 ? .002 : 1 / R; k += Math.max(-STEP / (2 * R), Math.min(STEP / (2 * R), want - k));
    h += k * STEP; x += Math.sin(h) * STEP; z += Math.cos(h) * STEP; turn.push([x, z, h]);
  }
  const start = BAY_BUS.lane - z, X = slot.gerbang ?? BAY_BUS.x, awal = (slot.awal ?? SISI.depan) - wb - fo, jalur = slot.jalur ?? [[awal, awal + 12, slot.x, X]];
  for (let q = slot.nose - wb - fo; q < start; q += STEP) { // bergeser halus antara jalur gerbang dan tempat parkirnya
    let x = slot.x, miring = 0; for (const [a, b, xa, xb] of jalur) { const t = Math.max(0, Math.min(1, (q - a) / (b - a))); if (!t) break; x = xa + (xb - xa) * (1 - Math.cos(Math.PI * t)) / 2; miring = (xb - xa) * Math.PI * Math.sin(Math.PI * t) / (2 * (b - a)); }
    pts.push([x, q, Math.atan(miring)]);
  }
  pts.push(...turn.map(([a, b, c]) => [X + a, start + b, c]));
  return { step: STEP, pts: pts.map(([a, b, c]) => ({ x: a + Math.sin(c) * MID, z: b + Math.cos(c) * MID, hx: Math.sin(c), hz: Math.cos(c) })) };
}

/** Badan kendaraan sebagai [geometri, bahan], moncong ke +x. */
export function tourParts({ length, width, height, wb, fo, wheel, stripe: color }) {
  const m = (color, roughness = .35, metalness = .2) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const body = m('#f4f2ea'), stripe = m(color), glass = m('#1f2a30', .15, .3), tyre = m('#1b1c1d', .9, 0), rim = m('#c9ccce'), lamp = m('#fff3c4'), red = m('#b3261e'), out = [];
  const up = y => .42 + (y - .42) * (height - .42) / 3.2; // ukuran tegak digambar untuk bus setinggi 3,62 m
  const box = (x0, x1, a, b, z0, z1, mat) => { const y0 = up(a), y1 = up(b); out.push([new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), mat]); };
  const L = length / 2, W = width / 2;
  box(-L, L - .1, .42, 3.45, -W + .02, W - .02, body); box(-L + .3, L - .5, 3.45, 3.62, -W + .25, W - .25, body);
  for (const s of [-1, 1]) {
    const a = s * (W - .02), side = (x0, x1, y0, y1, mat, d = .015) => box(x0, x1, y0, y1, Math.min(a, a + s * d), Math.max(a, a + s * d), mat);
    side(-L + .5, L - 1.7, 1.75, 2.95, glass); side(-L, L - .1, 1.05, 1.3, stripe); side(-L, L - .1, 1.38, 1.44, stripe);
    for (let x = -L + 2; x < L - 2; x += 1.55) side(x, x + .06, 1.75, 2.95, body, .02);
    if (s < 0) side(L - 1.5, L - .55, .5, 2.95, glass, .02); // pintu penumpang di kiri bus
    box(L - .1, L + .25, 2.45, 2.85, a - .08, a + .08, tyre); // spion
    for (const x of [L - fo, L - fo - wb]) for (const [r, w, mat] of [[wheel, .3, tyre], [wheel * .52, .33, rim]]) out.push([new THREE.CylinderGeometry(r, r, w, 20).rotateX(Math.PI / 2).translate(x, wheel, s * (W - .16)), mat]);
    box(L - .1, L + .01, .75, 1, a - s * .55, a - s * .15, lamp); box(-L - .01, -L, .8, 1.2, a - s * .4, a - s * .12, red);
  }
  box(L - .1, L, .42, 3.4, -W + .06, W - .06, body); box(L, L + .015, 1.35, 3.1, -W + .15, W - .15, glass); box(-L - .015, -L, 2, 3, -W + .3, W - .3, glass);
  return out;
}
