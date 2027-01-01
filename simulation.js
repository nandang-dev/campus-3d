// Simulasi keramaian: berapa orang di tiap fasilitas pada satu hari kuliah yang padat.
// Semua angka di ASUMSI adalah perkiraan; ubah di sini kalau sudah ada data sebenarnya.
export const ASUMSI = {
  rombel: 25,                 // mahasiswa per rombongan belajar
  kuliah: 22.5,               // jam tatap muka per rombel per minggu; bagian labnya per prodi ada di phases.js
  bersama: 5,                 // jam matkul silang teknik-bisnis per minggu, digabung sampai 4 rombel di satu kelas besar
  ruangPerMinggu: 28,         // jam efektif satu ruang per minggu
  motor: .3,                  // bagian mahasiswa yang membawa motor
  dosenPerProdi: 5, mobilDosen: .5,
  zuhur: .6,                  // bagian mahasiswa yang salat zuhur di musala kampus
};
/** Jam kuliah: empat sesi sehari. */
const BLOCKS = [[8, 9.8], [10, 11.8], [13, 14.8], [15, 16.8]];
/** Warga dan tamu di kafe dan food court: [jam, orang]. */
const WARGA = [[6.5, 0], [8, 8], [11, 15], [12, 35], [13, 25], [15, 12], [17, 20], [19, 45], [21, 10], [21.25, 0]];
/** Ke mana mahasiswa yang sedang tidak kuliah: jam biasa, jeda pergantian kelas (datang, pindah ruang, pulang), dan jam istirahat siang. */
const BIASA = { pustaka: .35, makan: .22, teras: .19, musala: .03, studio: .06, organisasi: .03, jalan: .12 }, PINDAH = { jalan: .8, makan: .08, pustaka: .06, teras: .06 }, SIANG = { makan: .35, musala: .3, pustaka: .1, teras: .13, organisasi: .02, jalan: .1 };

const lerp = (list, t) => { const i = list.findIndex(p => p[0] >= t); if (i < 1) return i ? 0 : list[0][1]; const [a, b] = [list[i - 1], list[i]]; return a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]); };
const ramp = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));

/** Jadwal satu hari padat: tiap rombel dua atau tiga sesi, bagian labnya sesuai jam lab prodinya. list = jam lab per minggu tiap rombel. */
export function schedule(list, classes, labs) {
  let sum = .5; const rombel = list.length, need = list.map((jam, r) => { const n = Math.floor(sum), lab = Math.floor(sum += jam / 10) - n; return { r, lab, teori: Math.max(0, (r % 2 ? 2 : 3) - lab), first: null, last: null }; });
  const blocks = BLOCKS.map((_, b) => {
    const rooms = {}, freeLab = [...labs], freeClass = [...classes];
    const order = need.filter(n => n.lab + n.teori && !(b === 0 && n.r % 4 === 3)).sort((p, q) => q.lab + q.teori - p.lab - p.teori || (p.r + b) % rombel - (q.r + b) % rombel);
    for (const n of order) {
      const k = n.lab && freeLab.length ? 'lab' : n.teori && freeClass.length ? 'teori' : null; if (!k) continue;
      rooms[(k === 'lab' ? freeLab : freeClass).shift()] = n.r; n[k]--; n.first ??= b; n.last = b;
    }
    return rooms;
  });
  return { blocks, need, unmet: need.reduce((s, n) => s + n.lab + n.teori, 0) };
}

/** programs: [{ lab, angkatan }]; env: { classes, labs, up, cap: { makan, pustaka, teras, musala }, motor, mobil }. Mengembalikan keadaan pada jam tertentu dan rangkuman sehari. */
export function createDay({ programs, env }) {
  const A = ASUMSI, list = programs.flatMap(p => Array(p.angkatan).fill(p.lab)), rombel = list.length, plan = schedule(list, env.classes, env.labs), dosen = programs.length * A.dosenPerProdi;
  function at(t) {
    let present = 0, luar = 0; // luar = baru datang atau sudah selesai kuliah dan akan pulang
    for (const n of plan.need) if (n.first !== null) { const ada = A.rombel * Math.min(ramp(t, BLOCKS[n.first][0] - .6, BLOCKS[n.first][0]), 1 - ramp(t, BLOCKS[n.last][1] + .2, BLOCKS[n.last][1] + 1.4)); present += ada; if (t < BLOCKS[n.first][0] || t >= BLOCKS[n.last][1]) luar += ada; }
    if (t > 16 && t < 20) present = Math.max(present, rombel * A.rombel * .08); // yang masih belajar atau berorganisasi sampai malam
    const b = BLOCKS.findIndex(([a, e]) => t >= a && t < e), rooms = b < 0 ? {} : plan.blocks[b], used = Object.keys(rooms), session = used.length * A.rombel;
    const siang = t >= 11.8 && t < 13, free = Math.max(0, present - session), pindah = b < 0 && !siang && t < 18, w = siang ? SIANG : pindah ? PINDAH : BIASA, lewat = siang ? 0 : Math.min(free, luar), kerja = t >= 7.5 && t < 16.5, warga = t >= 8 ? lerp(WARGA, t) : 0;
    const orang = Object.fromEntries(['makan', 'pustaka', 'teras', 'musala', 'studio', 'organisasi', 'jalan'].map(k => [k, (free - lewat) * (w[k] ?? 0) + lewat * (PINDAH[k] ?? 0)])); orang.makan += warga;
    if (!env.cap.teras) { orang.jalan += orang.teras; orang.teras = 0; }
    const kelas = used.filter(id => env.classes.includes(id)).length, lab = used.length - kelas, giliran = siang ? Math.ceil(present * A.zuhur / env.cap.musala) : 1;
    const rows = [
      ['kelas', 'Ruang kelas', kelas, env.classes.length, 'ruang'], ['lab', 'Lab', lab, env.labs.length, 'ruang'],
      ['pustaka', 'Perpustakaan', orang.pustaka, env.cap.pustaka, 'kursi'], ['makan', 'Kafe & food court', orang.makan, env.cap.makan, 'kursi'],
      ['teras', 'Teras', orang.teras, env.cap.teras, 'kursi'], ['musala', env.masjid ? 'Masjid & musala' : 'Musala', Math.min(orang.musala, env.cap.musala), env.cap.musala, 'orang'],
      ['toilet', 'Toilet', present * (siang ? .08 : .04) + warga * .03, (25 + 4 * env.up) * (env.gedung ?? 1) + (env.toilet ?? 0), 'bilik'], ['dosen', 'Meja dosen', kerja ? dosen : 0, (15 + 12 * env.up) * (env.gedung ?? 1), 'meja'],
      ['motor', 'Parkir motor', present * A.motor, env.motor, 'petak'], ['mobil', 'Parkir mobil', (kerja ? dosen * A.mobilDosen + 2 : 0) + warga * .1, env.mobil, 'petak'],
    ].filter(r => r[0] !== 'teras' || r[3]).map(([id, label, n, cap, unit]) => {
      const val = Math.round(n), pakai = cap ? val / cap : val ? 9 : 0, r = { id, label, val, cap, unit, level: pakai > 1 ? 2 : pakai > .85 ? 1 : 0 };
      // Kelas dan lab memang dijadwalkan sampai penuh; yang menandakan kurang adalah sesi yang tidak kebagian ruang
      if (id === 'kelas' || id === 'lab') r.level = r.level && 1;
      if (id === 'musala' && giliran > 1) { r.note = `${giliran} giliran`; r.level = giliran > 3 ? 2 : 1; }
      return r;
    });
    const isi = { ...Object.fromEntries([...env.classes, ...env.labs].map(id => [id, id in rooms ? 1 : 0])), makan: orang.makan / env.cap.makan, pustaka: orang.pustaka / env.cap.pustaka, teras: env.cap.teras ? orang.teras / env.cap.teras : 0, musala: orang.musala / env.cap.musala, studio: orang.studio / 12, organisasi: orang.organisasi / 6, dosen: kerja ? Math.max(0, dosen - used.length) / env.cap.dosen : 0, administrasi: kerja ? 1 : 0, lobi: kerja ? .4 : 0, aula: 0, jalan: Math.min(1, orang.jalan / 20 + (warga > 5 ? .1 : 0)), lain: kerja ? .4 : 0 };
    return { t, mahasiswa: Math.round(present), warga: Math.round(warga), rows, isi };
  }
  const hours = Array.from({ length: 15 }, (_, i) => at(7 + i)), puncak = {};
  for (let t = 7; t <= 21; t += .25) for (const r of at(t).rows) if (!puncak[r.id] || r.val / r.cap > puncak[r.id].val / puncak[r.id].cap || r.level > puncak[r.id].level) puncak[r.id] = { ...r, t };
  const labButuh = list.reduce((a, b) => a + b, 0), labAda = env.labs.length * A.ruangPerMinggu + A.ruangPerMinggu / 2; // studio dihitung setengah karena hanya 12 kursi
  let bersama = 0; for (let y = 1; y <= 4; y++) { const n = programs.filter(p => p.angkatan >= y).length; bersama += A.bersama * Math.min(n, 2 * Math.ceil(n / 4)); } // kelas besar memakai dua ruang
  const kelasButuh = Math.round(rombel * (A.kuliah - A.bersama) - labButuh + bersama), kelasAda = env.classes.length * A.ruangPerMinggu;
  return { prodi: programs.length, rombel, mahasiswa: rombel * A.rombel, at, hours, puncak: Object.values(puncak), labButuh, labAda, kelasButuh, kelasAda, unmet: plan.unmet };
}
