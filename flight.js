// Tangga lengkung luar sebagai jalur yang bisa dinaiki. Dipakai bersama oleh mode jalan dan mahasiswa.
// d = jarak (meter) dari kaki tangga sepanjang garis tengah; o = geseran ke kanan dari arah naik.
/** line: titik garis tengah berurutan { x, z, w, u }, w = setengah lebar, u = 0..1 bagian anak tangga. */
export function createFlight(line, steps, top) {
  let len = 0;
  line.forEach((p, i) => { if (i) len += Math.hypot(p.x - line[i - 1].x, p.z - line[i - 1].z); p.d = len; });
  const last = line.length - 2;
  const segment = i => { const a = line[i], b = line[i + 1], l = b.d - a.d; return { a, b, l, ux: (b.x - a.x) / l, uz: (b.z - a.z) / l }; };
  const find = d => { let i = 0; while (i < last && line[i + 1].d < d) i++; return segment(i); };
  /** Titik dunia pada (d, o); di luar kedua ujung diteruskan lurus. */
  function point(d, o = 0) {
    const { a, b, l, ux, uz } = find(d), k = Math.max(0, Math.min(1, (d - a.d) / l));
    return { x: a.x + ux * (d - a.d) - uz * o, z: a.z + uz * (d - a.d) + ux * o, ux, uz, w: a.w + (b.w - a.w) * k };
  }
  /** Kebalikan point(); near membatasi pencarian di sekitar d tertentu. */
  function project(x, z, near = null) {
    let best = null, gap = Infinity;
    for (let i = 0; i <= last; i++) {
      const { a, b, l, ux, uz } = segment(i); if (near !== null && (b.d < near - 1 || a.d > near + 1)) continue;
      const s = (x - a.x) * ux + (z - a.z) * uz, t = Math.max(i ? 0 : -Infinity, Math.min(i < last ? l : Infinity, s)), e = Math.hypot(x - a.x - ux * t, z - a.z - uz * t);
      if (e < gap) { gap = e; best = { d: a.d + t, o: (z - a.z) * ux - (x - a.x) * uz }; }
    }
    return best;
  }
  function height(d) { // tinggi pijakan
    if (d <= 0) return 0; if (d >= len) return top;
    const { a, b, l } = find(d), u = a.u + (b.u - a.u) * (d - a.d) / l; return Math.min(steps, Math.floor(u * steps) + 1) * top / steps;
  }
  return { len, steps, top, point, project, height };
}
