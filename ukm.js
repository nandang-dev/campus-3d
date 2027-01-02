// Halaman kiri Gedung 2: paviliun ruang UKM bergaya klasik di tepi pagar dan taman dengan bangku tersebar di depannya. Bagian dari fase 'U'.
import { TOILET } from './toilet.js';

const RUANG = { x0: -91.5, x1: -86.5, z0: -18, lebar: 4, tinggi: 3.5 }, NAMA = ['Olahraga', 'Robotika', 'Musik', 'Tari & teater', 'Pers & foto', 'Pecinta alam', 'Kerohanian', 'Wirausaha'];
const UJUNG = RUANG.z0 + NAMA.length * RUANG.lebar, MUKA = -85.25; // tepi depan deret ruang, dan sumbu deret pilar
/** Serambi tengah menonjol setengah elips, mengikuti tonjolan balkon gedung utama. */
const SERAMBI = { z: RUANG.z0 + NAMA.length * RUANG.lebar / 2, a: 4, b: 1.35 };
/** Pohon taman (empat) dan dua pohon di rumput depan: [x, z]. */
export const POHON_UKM = [[-82.9, -14.8], [-79.3, -7.6], [-79.5, 5.2], [-83, 10.2], [-88.6, 18.6], [-85.2, 24]];
/** Jalan batu pijak berkelok dari food court ke jalan kaki depan. */
const JEJAK = z => z < 11 ? -81.2 + 1.05 * Math.sin((z + 20) * .34) : -81.2 + 1.05 * Math.sin(31 * .34) + (z - 11) * .1, BATU = Array.from({ length: 54 }, (_, i) => -20.8 + i * .78);
const BEDENG = [[-83.7, -19.3], [-78.6, -13.2], [-78.4, -1.2], [-84, 5.2], [-78.6, 9.8]];
/** Bangku diletakkan acak tetapi tetap: menjauh dari pohon, bedeng, serambi, dan jalan, lalu menghadap kira-kira ke jalan. */
const BANGKU = (() => {
  let s = 77; const acak = () => (s = (s * 16807) % 2147483647) / 2147483647, out = [], jauh = (list, x, z, r) => list.every(([a, b]) => Math.hypot(a - x, b - z) > r);
  for (let n = 0; n < 4000 && out.length < 18; n++) { const z = -18.6 + acak() * 31.6, x = -84 + acak() * 5.9, p = JEJAK(z), d = Math.abs(x - p); if (d < 1.25 || d > 3.4 || !jauh(POHON_UKM, x, z, 1.35) || !jauh(BEDENG, x, z, 1.5) || !jauh(out, x, z, 2.1) || Math.hypot((x - MUKA) / 2.4, (z - SERAMBI.z) / 5) < 1) continue; out.push([x, z, Math.atan2(p - x, (acak() - .5) * 2.4)]); }
  return out;
})();

export const UKM_ROOMS = [
  { id: 'ruang-ukm', floor: 1, phase: 'U', name: 'Ruang UKM', desc: `Paviliun klasik dengan pilar, lengkungan, lis, dan balustrade yang sama dengan gedung utama. Isinya ${NAMA.length} sekretariat unit kegiatan mahasiswa: ${NAMA.join(', ')}. Latihan yang ramai tetap di dome supaya perpustakaan tenang.`, rect: [RUANG.x0, RUANG.x1, RUANG.z0, UJUNG], spawn: [-86.95, 1.15], look: [-90.4, -.9] },
  { id: 'taman-ukm', floor: 1, phase: 'U', name: 'Taman UKM', desc: `Taman di antara ruang UKM dan gedung: ${BANGKU.length} bangku yang tersebar di rumput, pohon, bedeng bunga, dan jalan batu pijak. Tempat santai sambil menunggu kuliah atau giliran dome.`, rect: [RUANG.x1, -77.1, -21, UJUNG + 2], spawn: [-80.6, 13.4], look: [-82.5, 0] },
];

/** Bidang atap genteng (segitiga atau segi empat) dan bubungan di sepanjang garisnya. */
function genteng({ add, THREE, mat }, bidang, garis) {
  for (const f of bidang) { const g = new THREE.BufferGeometry().setFromPoints(f.length === 4 ? [f[0], f[1], f[2], f[0], f[2], f[3]] : f); g.computeVertexNormals(); add(g, mat.roof); }
  for (const [f, g] of garis) { const k = g.clone().sub(f); add(new THREE.CylinderGeometry(.1, .1, k.length(), 8), mat.roof, new THREE.Matrix4().compose(f.clone().add(g).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), k.normalize()), new THREE.Vector3(1, 1, 1))); }
}
/** Atap limas di atas persegi x a..b, z p..q (memanjang searah z): kaki di y = e, puncak di y = t. */
export function limas(ctx, a, b, p, q, e, t) {
  const V = (...v) => new ctx.THREE.Vector3(...v), m = (a + b) / 2, d = (b - a) / 2, s0 = V(m, t, p + d), s1 = V(m, t, q - d), A = V(a, e, p), B = V(b, e, p), C = V(b, e, q), D = V(a, e, q);
  genteng(ctx, [[B, s0, s1, C], [D, s1, s0, A], [A, s0, B], [C, s1, D]], [[s0, s1], [A, s0], [B, s0], [C, s1], [D, s1]]);
}

export function buildUkm({ on, at, raw, box, cyl, add, T, THREE, pave, lampPost, block, hang, crowd, mat, c, loft, column, arch, balustrade }) {
  const { x0, x1, z0, lebar: L, tinggi: H } = RUANG, LANTAI = .05, WARNA = [c.accent, c.fabric, c.fabric2, ...c.books], { z: zs, a: sa, b: sb } = SERAMBI;
  /** Garis tepi atap: persegi dengan serambi setengah elips di muka; o = geseran ke luar. */
  const garis = (o, N = 28) => [[x0 - Math.min(o, .2), UJUNG + o], [x0 - Math.min(o, .2), z0 - o], [MUKA + o, z0 - o], ...Array.from({ length: N + 1 }, (_, i) => { const t = Math.PI * i / N; return [MUKA + o + sb * Math.sin(t), zs - (sa + o) * Math.cos(t)]; }), [MUKA + o, UJUNG + o]];
  on('U', () => {
    // Lantai serambi sepanjang muka paviliun, sambungan ke jalan setapak food court, dan batu pijak taman
    pave(x1, MUKA + .3, z0 - .3, UJUNG + .3, c.path); pave(x1, MUKA + .3, TOILET.z1, z0 - .3, c.path);
    { const s = new THREE.CylinderGeometry(1, 1, .13, 40, 1, false, 0, Math.PI); s.scale(sb + .3, 1, sa + .3); add(s, c.path, T(MUKA + .25, -.035, zs)); }
    for (const [i, z] of BATU.entries()) cyl(JEJAK(z) + (i % 2 ? .07 : -.07), -.05, .045, z, .34 + (i * 7 % 3) * .03, .34 + (i * 7 % 3) * .03, c.path, 9);

    // Muka: deret pilar dan lengkungan yang sama dengan selasar gedung utama
    const pilar = [...[0, 1, 2, 3].map(i => [MUKA, z0 + i * L]), ...[60, 120].map(d => [MUKA + sb * Math.sin(d * Math.PI / 180), zs - sa * Math.cos(d * Math.PI / 180)]), ...[5, 6, 7, 8].map(i => [MUKA, z0 + i * L])];
    for (const [x, z] of pilar) column(x, z, 0, H + .05, mat.ornament, .2); for (let i = 1; i < pilar.length; i++) arch(pilar[i - 1], pilar[i], H + .05, 1.35, 7); for (const z of [z0, UJUNG]) arch([x1, z], [MUKA, z], H + .05, 1.35, 7);

    // Deret ruang: muka kaca berbingkai dengan ambang lengkung, meja rapat, rak, dan papan
    box(x0, x1, -.1, LANTAI, z0, UJUNG, c.floor); box(x0, x0 + .12, 0, H, z0, UJUNG, c.wall); block(1, x0, x0 + .12, z0, UJUNG);
    NAMA.forEach((nama, i) => {
      const a = z0 + i * L, b = a + L, cz = a + L / 2, w = WARNA[i % WARNA.length], pintu = [b - 1.35, b - .3];
      box(x0, x1, 0, H, a - .06, a + .06, c.wall); block(1, x0, x1, a - .06, a + .06);
      box(x1 - .03, x1, LANTAI, 2.6, a + .2, pintu[0], c.pane); block(1, x1 - .06, x1 + .02, a, pintu[0]); block(1, x1 - .06, x1 + .1, b - .2, b); box(x1 - .1, x1, 2.6, H, a, b, c.wall);
      for (const z of [a + .2, (a + pintu[0]) / 2, ...pintu]) box(x1 - .07, x1 + .01, LANTAI, 2.6, z - .03, z + .03, c.frame); box(x1 - .07, x1 + .01, 2.05, 2.11, a, b, c.frame);
      arch([x1 + .04, a + .1], [x1 + .04, b - .1], 2.72, .95, 0, mat.ornament, .1); box(x1 - .02, x1 + .14, 2.72, 2.84, a, b, mat.ornament); // ambang lengkung dan lis di atasnya
      hang(`UKM ${nama}`, x1 + .04, 3.08, cz, .26, Math.PI / 2, 'siteU'); box(x0 + .12, x0 + .14, 1, 1.95, cz - 1.1, cz + .3, c.board); box(x0 + .12, x0 + .15, .9, 1, cz - 1.15, cz + .35, c.oak); box(x0 + .12, x0 + .14, 2.3, 2.7, a + .06, b - .06, w);
      box(-90.1, -88.5, .72, .77, cz - .75, cz + .15, c.oak); for (const x of [-90, -88.6]) for (const z of [cz - .68, cz + .08]) box(x - .025, x + .025, LANTAI, .72, z - .025, z + .025, c.dark); block(1, -90.1, -88.5, cz - .75, cz + .15);
      let n = i; for (const x of [-89.7, -88.9]) for (const s of [-1, 1]) { const z = cz - .3 + s * .8; cyl(x, LANTAI, .47, z, .17, .19, w, 12); crowd.push({ f: 1, x, z, y: .03, yaw: s > 0 ? Math.PI : 0, court: false, extra: n++ % 3 !== 0, phase: 'U' }); }
      const [r0, r1] = [b - .5, b - .08]; block(1, x0 + .14, -89.2, r0, r1); for (const x of [x0 + .16, -89.22]) box(x - .02, x + .02, LANTAI, 2, r0, r1, c.oak); for (let y = .3; y < 2; y += .5) { box(x0 + .14, -89.2, y, y + .03, r0, r1, c.oak); for (let k = 0; k < 4; k++) { const x = x0 + .3 + k * .5; box(x, x + .34, y + .03, y + .2 + (k * 3 + i) % 4 * .05, r0 + .05, r1 - .04, WARNA[(k + i + Math.round(y * 2)) % WARNA.length]); } }
    });
    box(x0, x1, 0, H, UJUNG - .06, UJUNG + .06, c.wall); block(1, x0, x1, UJUNG - .06, UJUNG + .06);
    for (let i = 0; i <= NAMA.length; i++) { const z = z0 + i * L; box(x1 - .02, x1 + .12, 0, H, z - .17, z + .17, mat.ornament); box(x1 - .02, x1 + .17, 0, .3, z - .22, z + .22, mat.ornament); } // pilaster di antara ruang

    // Taman: bangku kayu berkaki besi, bedeng bunga, dan lampu
    BANGKU.forEach(([x, z, yaw], i) => {
      const bagian = (w, h, d, y, m, dx = 0, dz = 0, rx = 0) => add(new THREE.BoxGeometry(w, h, d).rotateX(rx).translate(dx, y, dz), m, T(x, 0, z, yaw));
      for (const o of [-.16, 0, .16]) bagian(1.5, .035, .13, .44, c.oak, 0, o); for (const y of [.62, .78]) bagian(1.5, .12, .03, y, c.oak, 0, -.27 - (y - .62) * .25, -.22);
      for (const e of [-.66, .66]) { bagian(.05, .42, .05, .21, c.dark, e, .17); bagian(.05, .88, .05, .44, c.dark, e, -.26, -.1); bagian(.05, .04, .46, .42, c.dark, e, -.04); bagian(.05, .04, .42, .64, c.dark, e, -.03); }
      block(1, x - .5, x + .5, z - .5, z + .5); for (const [k, o] of [-.36, .36].entries()) crowd.push({ f: 1, x: x + Math.cos(yaw) * o, z: z - Math.sin(yaw) * o, y: 0, yaw, court: false, extra: (i * 2 + k) % 5 > 2, phase: 'U' });
    });
    const BUNGA = [c.fabric, c.books[2], c.board, c.flagRed, c.books[4]];
    for (const [j, [x, z]] of BEDENG.entries()) { cyl(x, 0, .3, z, .78, .78, mat.ornament, 20); cyl(x, .3, .36, z, .84, .84, mat.ornament, 20); cyl(x, .36, .38, z, .7, .7, mat.soil, 20); block(1, x - .75, x + .75, z - .75, z + .75);
      for (let i = 0; i < 22; i++) { const r = .66 * Math.sqrt((i + .5) / 22), t = i * 2.4, a = x + r * Math.cos(t), b = z + r * Math.sin(t), h = .62 - r * .25; add(new THREE.IcosahedronGeometry(.13, 0), c.hedge, T(a, h - .12, b)); add(new THREE.IcosahedronGeometry(.065, 0), BUNGA[(i + j) % BUNGA.length], T(a, h + .02, b)); } }
    for (const [x, z] of [[-79.1, -17.2], [-83.9, -9.4], [-79, 1.9], [-83.6, 14.4]]) lampPost(x, z);
  });
  // Atap: lis bertingkat seperti balkon gedung utama, dengan balustrade keliling
  at('c1', 'U', () => raw(() => {
    loft(garis, [[0, H], [.02, H + .1], [.35, H + .42], [.35, H + .52], [.5, H + .55], [.5, H + .7]], mat.concrete, c.wall); const y = H + .7;
    const tepi = garis(.25); balustrade([...tepi.slice(1), tepi[0]].map(([x, z]) => [x, y, z]), mat.ornament, { gap: .32, post: 2.4 }); NAMA.forEach((_, i) => box(-89.9, -88.7, H - .05, H, z0 + (i + .5) * L - .08, z0 + (i + .5) * L + .08, c.lamp));
    // Atap limas genteng seperti gedung utama, dengan limas kecil di atas serambi tengah
    const V = (...p) => new THREE.Vector3(...p), a = x0 - .05, b = MUKA - .35, p = z0 + .35, q = UJUNG - .35, m = (a + b) / 2, d = (b - a) / 2, t = y + 1.9, e = y + .02, s0 = V(m, t, p + d), s1 = V(m, t, q - d), A = V(a, e, p), B = V(b, e, p), C = V(b, e, q), D = V(a, e, q);
    const w = 2.9, ux = MUKA + sb - .45, tk = e + (t - e) * w / d * .98, u0 = V(m + .1, tk, zs), u1 = V(ux - w * .7, tk, zs), P = V(m + d * .05, e + (t - e) * .02, zs - w), Q = V(ux, e, zs - w * .8), R = V(ux, e, zs + w * .8), S = V(m + d * .05, e + (t - e) * .02, zs + w);
    genteng({ add, THREE, mat }, [[B, s0, s1, C], [D, s1, s0, A], [A, s0, B], [C, s1, D], [P, u0, u1, Q], [R, u1, u0, S], [Q, u1, R]], [[s0, s1], [A, s0], [B, s0], [C, s1], [D, s1], [u0, u1], [Q, u1], [R, u1]]);
  }));
}
