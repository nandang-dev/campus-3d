// Rencana pengembangan: prodi yang dibuka dan bagian gedung yang aktif di tiap fase.
// lab = perkiraan jam praktik di lab per rombel per minggu; sisanya di kelas dengan laptop sendiri.
export const PRODI = [
  { nama: 'Sistem informasi', bidang: 'Teknik', lab: 4, fase: 1, tahun: 3 }, { nama: 'Manajemen bisnis', bidang: 'Bisnis', lab: 2, fase: 1, tahun: 3 },
  { nama: 'Teknik komputer', bidang: 'Teknik', lab: 10, fase: 2, tahun: 3 }, { nama: 'Pemasaran', bidang: 'Bisnis', lab: 3, fase: 2, tahun: 3 },
  { nama: 'IoT & robotika', bidang: 'Teknik', lab: 15, fase: 3, tahun: 3 }, { nama: 'DKV', bidang: 'Bisnis', lab: 8, fase: 3, tahun: 3 },
  { nama: 'S1 bidang teknik', bidang: 'Teknik', lab: 4, fase: 4, tahun: 4 }, { nama: 'S1 bidang bisnis', bidang: 'Bisnis', lab: 2, fase: 4, tahun: 4 },
  // Contoh prodi universitas, belum diputuskan
  { nama: 'S1 informatika', bidang: 'Teknik', lab: 6, fase: 5, tahun: 4 }, { nama: 'S1 teknik elektro', bidang: 'Teknik', lab: 8, fase: 5, tahun: 4 }, { nama: 'S1 akuntansi', bidang: 'Bisnis', lab: 2, fase: 5, tahun: 4 },
  { nama: 'S1 ilmu komunikasi', bidang: 'Sosial', lab: 3, fase: 5, tahun: 4 }, { nama: 'S1 pendidikan teknologi informasi', bidang: 'Pendidikan', lab: 4, fase: 5, tahun: 4 },
];
/** atur(tahun) = keadaan gedung pada tahun ke-n fase itu; lantai = lantai teratas yang dipakai. */
export const FASE = [
  { nama: 'Bukti konsep', tahun: 3, atur: t => ({ park: t > 1 ? 1 : 0, up: 0, stt: false, lantai: t > 2 ? 3 : 2 }), syarat: 'Dua angkatan berturut-turut terisi minimal 80% dan uang kuliah sudah menutup biaya operasional.' },
  { nama: 'Lengkapi', tahun: 3, atur: () => ({ park: 1, up: 0, stt: false, lantai: 3 }), syarat: 'Fase 2 terisi dan dana lantai 4 tersedia tanpa mengganggu operasional.' },
  { nama: 'Naik kelas', tahun: 3, atur: t => ({ park: t > 1 ? 2 : 1, up: 1, stt: false, lantai: 4 }), syarat: 'Akreditasi baik dan syarat lahan 5.000 m² terpenuhi.' },
  { nama: 'Sekolah tinggi', tahun: 4, atur: () => ({ park: 2, up: 2, stt: true, lantai: 5 }), syarat: 'Keuangan yayasan kuat, lahan depan dan samping berhasil dibeli, dan syarat lahan universitas 10.000 m² terpenuhi.' },
  { nama: 'Universitas', tahun: 4, atur: t => ({ park: 2, up: 2, stt: true, uni: true, masjid2: t > 1, lantai: 5 }) },
];
const GEDUNG = [
  ['Lantai 1: layanan, perpustakaan, kafe, musala', () => true], ['Lantai 2: kelas, lab komputer, ruang dosen', a => a.lantai > 1], ['Lantai 3: kelas, lab IoT, kantor ketua', a => a.lantai > 2],
  ['Parkir tahap 1', a => a.park > 0], ['Lantai 4: lab terpadu, kelas, ruang dosen 2', a => a.up > 0], ['Parkir tahap 2', a => a.park > 1], ['Lantai 5: lab dan kelas tambahan', a => a.up > 1], ['Lahan belakang dan dome', a => a.stt], ['Gedung 2, lahan depan, dan parkir belakang', a => !!a.uni], ['Masjid di atas parkiran', a => !!a.uni], ['Lantai atas masjid', a => !!a.masjid2],
];
/** Daftar gedung pada fase dan tahun tertentu: aktif sekarang, menyusul tahun berapa di fase ini, atau di fase berapa. */
export function buildings(fase, tahun) {
  const now = FASE[fase - 1].atur(tahun);
  return GEDUNG.map(([nama, ada]) => {
    if (ada(now)) return { nama, aktif: true };
    for (let f = fase; f <= FASE.length; f++) for (let t = f === fase ? tahun + 1 : 1; t <= FASE[f - 1].tahun; t++) if (ada(FASE[f - 1].atur(t))) return { nama, aktif: false, kapan: f === fase ? `mulai tahun ke-${t}` : `fase ${f}` };
    return { nama, aktif: false, kapan: '' };
  });
}
/** Prodi dan jumlah angkatannya. Prodi fase sebelumnya sudah penuh; prodi baru bertambah satu angkatan tiap tahun. */
export const programsAt = (fase, tahun) => PRODI.filter(p => p.fase <= fase).map(p => ({ ...p, baru: p.fase === fase, angkatan: p.fase < fase ? p.tahun : Math.min(tahun, p.tahun) }));
