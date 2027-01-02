// Jadwal dome: pengelola mengatur susunan per sesi, mahasiswa melihat tempat yang kosong dan mengajukan pemakaian dadakan. Semua data di sini contoh.
import { CABANG, KAMERA_OLAHRAGA } from './olahraga.js';

export const HARI = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
/** Susunan hanya berganti antar-sesi, supaya alat tidak dibongkar di sela jam kuliah. */
export const SESI = [['Pagi', 7, 12], ['Siang', 12, 17], ['Malam', 17, 21]];
const BUKA = 7, TUTUP = 21, JAM = Array.from({ length: TUTUP - BUKA }, (_, i) => BUKA + i);
export const SUSUNAN = {
  campur: ['Campuran', ['bulu', 'campur', 'basket', 'basket']], futsal: ['Futsal + raket', ['bulu', 'meja', 'futsal', 'futsal']], voli: ['Voli + raket', ['bulu', 'campur', 'voli', 'voli']],
  raket: ['Raket + catur', ['bulu', 'bulu', 'bulu', 'campur']], besar: ['Basket + futsal', ['basket', 'basket', 'futsal', 'futsal']],
};
const pukul = h => `${String(h).padStart(2, '0')}.00`, besar = s => s[0].toUpperCase() + s.slice(1);
/** Contoh satu minggu: [pagi, siang, malam]. ukm = cabang yang dipakai latihan UKM selama sesi itu. */
const CONTOH = [
  [{ s: 'campur' }, { s: 'campur' }, { s: 'futsal', ukm: 'futsal' }], [{ s: 'campur' }, { s: 'voli' }, { s: 'futsal', ukm: 'futsal' }], [{ s: 'campur' }, { s: 'campur' }, { s: 'voli', ukm: 'voli' }], [{ s: 'raket' }, { s: 'campur' }, { s: 'campur', ukm: 'badminton' }],
  [{ s: 'campur' }, { s: 'futsal' }, { s: 'campur', ukm: 'badminton' }], [{ s: 'campur', acara: 'Seminar kampus' }, { s: 'campur' }, { s: 'campur', ukm: 'basket' }], [{ s: 'besar' }, { s: 'raket' }, { s: 'campur' }],
];
/** Perkiraan keramaian per jam mulai 07.00 dan minat per cabang; hanya untuk mengisi contoh pesanan. */
const RAMAI = [.25, .4, .55, .8, .85, 1, .8, .55, .65, .95, .9, 1, .85, .55], MINAT = { basket: 1, futsal: 1.1, voli: .8, badminton: 1, 'tenis meja': .75, catur: .5 };
const acak = (a, b, c) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5; return v - Math.floor(v); };

/** Jumlah tempat per jenis lapangan untuk susunan [kiri depan, kiri belakang, kanan depan, kanan belakang]. */
export function kapasitas(sport) { const n = {}; sport.forEach((k, i) => { if (i % 2 && CABANG[k].penuh) return; for (const [jenis] of CABANG[k].isi(i >> 1, i % 2)) n[jenis] = (n[jenis] ?? 0) + 1; }); return n; }
export const sesiDari = jam => SESI.findIndex(([, a, b]) => jam >= a && jam < b);

/** Aturan dan data jadwal, tanpa tampilan. */
export function createJadwal() {
  const minggu = CONTOH.map(h => h.map(s => ({ ...s }))), pesanan = []; let urut = 0;
  // pesanan mahasiswa lain, dicatat menurut susunan awal; bila susunannya diganti, yang tidak lagi muat perlu pindah jam
  const umum = minggu.map((sesi, hari) => Object.fromEntries(JAM.map((jam, j) => { const s = sesi[sesiDari(jam)]; return [jam, s.acara ? {} : Object.fromEntries(Object.entries(kapasitas(SUSUNAN[s.s][1])).map(([k, n], i) => [k, s.ukm === k ? n : Math.round(n * Math.min(1, RAMAI[j] * MINAT[k] * (.7 + .5 * acak(hari, jam, i))))]))]; })));
  const acara = [{ id: ++urut, hari: 2, sesi: 1, nama: 'Gladi wisuda', status: 'menunggu' }, { id: ++urut, hari: 4, sesi: 1, nama: 'Lomba antarprodi', status: 'menunggu' }];
  const milik = (hari, jam, jenis) => pesanan.filter(p => p.hari === hari && p.jam === jam && (!jenis || p.jenis === jenis));
  const api = { minggu, pesanan, acara, versi: 0,
    /** Keadaan dome pada satu jam: { buka, acara, nama, sport, daftar: [{ jenis, total, pakai, kosong, ukm }] }. */
    saat(hari, jam) {
      const i = sesiDari(jam), s = minggu[hari][i]; if (!s) return { buka: false, sport: Array(4).fill('kosong'), daftar: [], kosong: 0 }; if (s.acara) return { buka: true, acara: s.acara, sesi: i, daftar: [], kosong: 0 };
      const [nama, sport] = SUSUNAN[s.s], daftar = Object.entries(kapasitas(sport)).map(([jenis, total]) => { const ukm = s.ukm === jenis, pakai = ukm ? total : Math.min(total, (umum[hari][jam][jenis] ?? 0) + milik(hari, jam, jenis).length); return { jenis, total, pakai, kosong: total - pakai, ukm }; });
      return { buka: true, sesi: i, nama, sport, daftar, kosong: daftar.reduce((n, d) => n + d.kosong, 0) };
    },
    /** Jam kosong berikutnya di hari yang sama, atau null. */
    berikut: (hari, jam, jenis) => JAM.find(j => j > jam && !milik(hari, j).length && api.saat(hari, j).daftar.some(d => d.jenis === jenis && d.kosong)) ?? null,
    /** Pengajuan dadakan: langsung disetujui bila masih ada yang kosong. Satu orang satu tempat per jam, supaya tidak diborong. */
    pesan(hari, jam, jenis) { if (milik(hari, jam).length || !api.saat(hari, jam).daftar.some(d => d.jenis === jenis && d.kosong)) return false; pesanan.push({ id: ++urut, hari, jam, jenis }); api.versi++; return true; },
    batal(id) { const i = pesanan.findIndex(p => p.id === id); if (i >= 0) { pesanan.splice(i, 1); api.versi++; } },
    /** Pesanan masih berlaku, atau tergusur karena susunannya berubah. */
    berlaku(p) { const d = api.saat(p.hari, p.jam).daftar.find(q => q.jenis === p.jenis); return !!d && !d.ukm && (umum[p.hari][p.jam][p.jenis] ?? 0) + milik(p.hari, p.jam, p.jenis).indexOf(p) < d.total; },
    /** Berapa pesanan yang tidak muat bila sesi ini memakai susunan tertentu (null = satu dome untuk acara). */
    tergusur(hari, i, s) { const muat = s ? kapasitas(SUSUNAN[s][1]) : {}, [, a, b] = SESI[i], ukm = minggu[hari][i].ukm; let n = 0; for (let j = a; j < b; j++) { const ada = { ...umum[hari][j] }; if (ukm) delete ada[ukm]; for (const p of milik(hari, j)) ada[p.jenis] = (ada[p.jenis] ?? 0) + 1; for (const k in ada) n += Math.max(0, ada[k] - (muat[k] ?? 0)); } return n; },
    /** Pengelola membuka sesi untuk umum dengan susunan s. */
    atur(hari, i, s) { const m = minggu[hari][i]; m.s = s; delete m.acara; for (const a of acara) if (a.hari === hari && a.sesi === i && a.status === 'disetujui') a.status = 'dibatalkan'; api.versi++; },
    ajukanAcara(hari, sesi, nama) { acara.push({ id: ++urut, hari, sesi, nama, status: 'menunggu', saya: true }); api.versi++; },
    /** Jawaban pengelola; ditolak sistem bila sesinya sudah dipakai acara lain. */
    putuskan(id, ya) { const a = acara.find(q => q.id === id), m = minggu[a.hari][a.sesi]; if (ya && m.acara) return false; a.status = ya ? 'disetujui' : 'ditolak'; if (ya) m.acara = a.nama; api.versi++; return true; },
  };
  return api;
}

/** Panel jadwal. Jam dan hari yang dipilih menentukan isi dome di model. */
export function createJadwalPanel(root, jadwal, { onWaktu, onPutar, onKamera, onJalan, onTutup }) {
  const el = (tag, cls, text) => { const o = document.createElement(tag); if (cls) o.className = cls; if (text !== undefined) o.textContent = text; return o; }, tombol = (text, fn, cls) => { const b = el('button', cls, text); b.onclick = fn; return b; };
  const tekan = (b, on) => b.setAttribute('aria-pressed', on); let peran = 'mahasiswa', hari = 0, jam = BUKA, main = false, dulu = '', pesan = '';
  const ulang = () => { dulu = ''; api.show({ hari, jam, main }); }, tutup = tombol('×', onTutup, 'x'); tutup.setAttribute('aria-label', 'Tutup jadwal dome');
  const dPeran = el('div', 'kamera'), tPeran = ['mahasiswa', 'pengelola'].map(k => { const b = tombol(besar(k), () => { peran = k; pesan = ''; ulang(); }); dPeran.append(b); return [k, b]; });
  const dHari = el('div', 'hari'), tHari = HARI.map((n, i) => { const b = tombol(n.slice(0, 3), () => { pesan = ''; onWaktu(i, jam); }); b.setAttribute('aria-label', n); dHari.append(b); return b; });
  const dJam = el('div', 'jam'), tJam = JAM.map(j => { const b = tombol('', () => { pesan = ''; onWaktu(hari, j); }), t = el('b', '', pukul(j)), s = el('span'); b.append(t, s); dJam.append(b); return [j, b, s]; });
  const judul = el('h3'), ket = el('p'), isi = el('div'), kabar = el('p', 'kabar'), putar = tombol('', onPutar, 'main'), kamera = el('div', 'kamera'); kabar.setAttribute('role', 'status');
  const form = el('form'), label = el('label', 'cap', 'Ajukan acara satu dome'), nama = el('input'), kirim = el('button', '', 'Kirim ke pengelola'); nama.id = 'nama-acara'; label.htmlFor = nama.id; nama.maxLength = 40; nama.placeholder = 'Nama acara'; nama.required = true; kirim.type = 'submit'; form.append(label, nama, kirim);
  form.onsubmit = e => { e.preventDefault(); const n = nama.value.trim(), s = sesiDari(jam); if (!n || s < 0) return; jadwal.ajukanAcara(hari, s, n); nama.value = ''; pesan = 'Terkirim. Menunggu jawaban pengelola.'; ulang(); };
  for (const k in KAMERA_OLAHRAGA) kamera.append(tombol(KAMERA_OLAHRAGA[k][0], () => onKamera(k))); kamera.append(tombol('Jalan di dalam', onJalan));
  root.append(tutup, el('h2', '', 'Jadwal dome'), dPeran, dHari, el('p', 'cap', 'Tempat kosong per jam'), dJam, judul, ket, kabar, isi, form, putar, kamera);
  const baris = (atas, bawah, ...aksi) => { const d = el('div', 'baris'), t = el('div'); t.append(el('b', '', atas), el('span', '', bawah)); d.append(t, ...aksi); return d; };

  function mahasiswa(k) {
    const punya = jadwal.pesanan.find(p => p.hari === hari && p.jam === jam), out = [];
    for (const d of k.daftar) {
      let aksi = []; if (d.kosong && !punya) aksi = [tombol('Ajukan', () => { pesan = jadwal.pesan(hari, jam, d.jenis) ? `Disetujui: ${d.jenis}, ${HARI[hari]} ${pukul(jam)}.` : 'Baru saja terisi.'; ulang(); })];
      else if (!d.kosong) { const j = jadwal.berikut(hari, jam, d.jenis); if (j) aksi = [tombol(`Lihat ${pukul(j)}`, () => { pesan = ''; onWaktu(hari, j); })]; }
      out.push(baris(besar(d.jenis), d.ukm ? 'Latihan UKM' : d.kosong ? `${d.kosong} dari ${d.total} kosong` : 'Penuh', ...aksi));
    }
    if (punya && k.daftar.length) out.push(el('p', '', 'Kamu sudah punya tempat di jam ini. Satu orang satu tempat per jam.'));
    const acara = jadwal.acara.filter(a => a.saya); if (jadwal.pesanan.length || acara.length) out.push(el('p', 'cap', 'Pengajuan saya'));
    for (const p of jadwal.pesanan) out.push(baris(besar(p.jenis), `${HARI[p.hari]} ${pukul(p.jam)}, ${jadwal.berlaku(p) ? 'disetujui' : 'perlu pindah jam'}`, tombol('Batal', () => { jadwal.batal(p.id); pesan = ''; ulang(); })));
    for (const a of acara) out.push(baris(a.nama, `${HARI[a.hari]} ${SESI[a.sesi][0].toLowerCase()}, ${a.status}`)); return out;
  }
  function pengelola(k) {
    const out = [], i = k.sesi; if (k.buka) {
      const [n, a, b] = SESI[i], d = el('div', 'kamera'); out.push(el('p', 'cap', `Susunan sesi ${n.toLowerCase()} (${pukul(a)} sampai ${pukul(b)})`), d);
      for (const s in SUSUNAN) { const t = tombol(SUSUNAN[s][0], () => { const g = jadwal.tergusur(hari, i, s); jadwal.atur(hari, i, s); pesan = g ? `Susunan diganti. ${g} pesanan perlu pindah jam.` : 'Susunan diganti. Semua pesanan tetap muat.'; ulang(); }); tekan(t, !k.acara && jadwal.minggu[hari][i].s === s); d.append(t); }
    }
    out.push(el('p', 'cap', 'Pengajuan acara')); const tunggu = jadwal.acara.filter(a => a.status === 'menunggu'); if (!tunggu.length) out.push(el('p', '', 'Tidak ada yang menunggu.'));
    for (const a of tunggu) { const g = jadwal.tergusur(a.hari, a.sesi, null), jawab = ya => () => { pesan = jadwal.putuskan(a.id, ya) ? `${a.nama} ${a.status}.` : `Sesi itu sudah dipakai ${jadwal.minggu[a.hari][a.sesi].acara}.`; if (a.status === 'disetujui') onWaktu(a.hari, SESI[a.sesi][1]); ulang(); }; out.push(baris(a.nama, `${HARI[a.hari]} ${SESI[a.sesi][0].toLowerCase()}, ${g} pesanan perlu pindah`, tombol('Setujui', jawab(true)), tombol('Tolak', jawab(false)))); }
    return out;
  }
  const api = { /** w = { hari, jam (bulat), main } */ show(w) {
    ({ hari, jam, main } = w); const kunci = [hari, jam, main, peran, pesan, jadwal.versi].join(); if (kunci === dulu) return; dulu = kunci; const k = jadwal.saat(hari, jam);
    for (const [n, b] of tPeran) tekan(b, n === peran); tHari.forEach((b, i) => tekan(b, i === hari));
    for (const [j, b, s] of tJam) { const q = jadwal.saat(hari, j); s.textContent = q.acara ? 'acara' : q.kosong || 'penuh'; b.dataset.isi = q.acara ? 'acara' : q.kosong ? 'kosong' : 'penuh'; b.setAttribute('aria-label', `${pukul(j)}, ${q.acara ?? (q.kosong ? `${q.kosong} tempat kosong` : 'penuh')}`); tekan(b, j === jam); }
    judul.textContent = `${HARI[hari]} ${pukul(jam)}`; ket.textContent = !k.buka ? 'Dome tutup. Buka pukul 07.00 sampai 21.00.' : k.acara ? `Satu dome dipakai untuk ${k.acara}.` : `Buka untuk umum, susunan ${k.nama}.`; kabar.textContent = pesan; kabar.hidden = !pesan;
    isi.replaceChildren(...(peran === 'pengelola' ? pengelola(k) : mahasiswa(k))); form.hidden = peran === 'pengelola' || !k.buka || !!k.acara; putar.textContent = main ? 'Berhenti' : 'Putar satu hari';
  } };
  return api;
}
