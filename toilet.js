// Toilet umum di samping gudang Gedung 2: dekat food court, ruang UKM, dan taman; tetap bisa dipakai saat gedung dikunci. Bagian dari fase 'U'.
/** Menempel di dinding gudang (z0). x1 = dinding muka, teras = sumbu pilar di depannya, sekat = dinding antara wanita dan pria. */
export const TOILET = { x0: -90.9, x1: -86.9, z0: -28.2, z1: -22.4, teras: -85.55, sekat: -25.1, tinggi: 2.9 };
const BILIK = { wanita: [-28.1, -27.1, -26.1], pria: [-25, -24] }, DALAM = 1.45, LEBAR = .96; // tepi tiap bilik, kedalaman, dan lebarnya
const PINTU = { wanita: [-26.3, -25.35], pria: [-24.85, -23.9] }, URINAL = [-89, -88.25];
export const BILIK_UMUM = BILIK.wanita.length + BILIK.pria.length;

export const TOILET_ROOMS = [
  { id: 'wanita-uni', floor: 1, phase: 'U', name: 'Toilet wanita luar', desc: `${BILIK.wanita.length} bilik dan dua wastafel di samping gudang Gedung 2, untuk food court, ruang UKM, dan taman. Pintunya dari luar, jadi tetap bisa dipakai saat gedung dikunci.`, rect: [TOILET.x0, TOILET.x1, TOILET.z0, TOILET.sekat], spawn: [-87.35, -25.9], look: [-90, -26.9] },
  { id: 'pria-uni', floor: 1, phase: 'U', name: 'Toilet pria luar', desc: `${BILIK.pria.length} bilik, ${URINAL.length} urinal, dan dua wastafel di samping gudang Gedung 2, untuk food court, ruang UKM, dan taman.`, rect: [TOILET.x0, TOILET.x1, TOILET.sekat, TOILET.z1], spawn: [-87.35, -24.3], look: [-90, -23.6] },
];

export function buildToilet({ on, at, raw, box, cyl, pave, block, hang, mat, c, column }) {
  const { x0, x1, z0, z1, teras, sekat, tinggi: H } = TOILET, L = .06, D = 2.2;
  on('U', () => {
    const wall = (a, b, p, q, y0 = 0, y1 = H) => { box(a, b, y0, y1, p, q, c.wall); if (!y0) block(1, a, b, p, q); };
    box(x0, x1, -.1, L, z0, z1, c.tile); pave(x1, teras + .5, z0, z1 + .2, c.path);
    wall(x0, x0 + .12, z0, z1); wall(x0, x1, z1 - .12, z1); wall(x0, x1, sekat - .05, sekat + .05);
    // Muka: dua pintu terbuka, lis ornamen, dan lubang angin di atasnya
    let from = z0; for (const [a, b] of [PINTU.wanita, PINTU.pria]) { wall(x1 - .12, x1, from, a); wall(x1 - .12, x1, a, b, D); from = b; for (const z of [a, b]) box(x1 - .15, x1 + .05, 0, D + .08, z - .05, z + .05, mat.ornament); box(x1 - .15, x1 + .07, D, D + .1, a - .05, b + .05, mat.ornament); } wall(x1 - .12, x1, from, z1);
    for (const z of [-27.3, -23.1]) { box(x1 - .02, x1 + .05, 1.75, 2.45, z - .42, z + .42, mat.ornament); for (let y = 1.84; y < 2.36; y += .1) box(x1 + .03, x1 + .07, y, y + .045, z - .34, z + .34, c.dark); }
    for (const z of [z0 + .15, sekat, z1 - .2]) column(teras, z, 0, H + .05, mat.ornament, .16);
    for (const [teks, [a, b]] of [['Wanita', PINTU.wanita], ['Pria', PINTU.pria]]) hang(teks, x1 + .03, D + .36, (a + b) / 2, .2, Math.PI / 2, 'siteU');

    // Bilik: sekat, pintu, dan kloset duduk
    const dx = x0 + .12 + DALAM; for (const list of Object.values(BILIK)) for (const z of list) {
      for (const s of [z, z + LEBAR + .04]) box(x0 + .12, dx, .15, 2.05, s - .02, s + .02, c.board); box(dx - .03, dx, .15, 2.05, z + .12, z + LEBAR - .08, c.accent); for (const [a, b] of [[z, z + .12], [z + LEBAR - .08, z + LEBAR + .04]]) box(dx - .03, dx, .15, 2.05, a, b, c.board); cyl(dx + .02, 1, 1.04, z + .22, .03, .03, c.steel, 8);
      const m = z + LEBAR / 2; box(x0 + .14, x0 + .34, .4, .85, m - .2, m + .2, c.board); cyl(x0 + .58, L, .42, m, .14, .2, c.board, 16); cyl(x0 + .58, .42, .46, m, .22, .22, c.board, 18); cyl(x0 + .58, .46, .463, m, .14, .14, c.dark, 16);
    }
    block(1, x0, dx, z0, BILIK.wanita.at(-1) + LEBAR + .04); block(1, x0, dx, sekat, BILIK.pria.at(-1) + LEBAR + .04);
    // Wastafel dan cermin: wanita di dinding gudang, pria di dinding sekat; w = dinding
    for (const w of [z0, sekat + .05]) { const [a, b] = [-88.95, -87.6], q = w + .5; box(a, b, .78, .84, w, q, mat.ornament); box(a, b, .6, .78, w, q - .04, c.oak); box(a + .08, b - .08, 1.1, 1.9, w + .01, w + .025, c.steel); block(1, a, b, w, q); for (const x of [a + .36, b - .36]) { cyl(x, .84, .9, w + .27, .17, .2, c.board, 18); cyl(x, .9, .903, w + .27, .15, .15, c.steel, 18); box(x - .015, x + .015, .84, 1.04, w + .05, w + .08, c.steel); box(x - .015, x + .015, 1.02, 1.05, w + .05, w + .2, c.steel); } }
    // Urinal dengan sekat pandang dari pintu
    for (const x of URINAL) { box(x - .17, x + .17, .5, 1.05, z1 - .38, z1 - .12, c.board); box(x - .12, x + .12, .58, .98, z1 - .385, z1 - .375, c.steel); box(x - .03, x + .03, 1.05, 1.2, z1 - .17, z1 - .12, c.steel); } block(1, URINAL[0] - .2, URINAL[1] + .2, z1 - .4, z1 - .12);
    box(-88.64, -88.61, .5, 1.4, z1 - .55, z1 - .12, c.accent); box(-87.84, -87.8, .15, 1.75, z1 - .9, z1 - .12, c.accent); block(1, -87.86, -87.78, z1 - .9, z1 - .12);
  });
  at('c1', 'U', () => raw(() => { for (const z of [-26.6, -23.75]) box(-88.8, -87.8, H - .05, H, z - .07, z + .07, c.lamp); }));
}
