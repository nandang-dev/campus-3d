// Isi versi "Impian": interior tiap lantai, taman depan, dan lampu.
// Semua geometri di sini masuk fase 'd' (dream), jadi hanya tampil di mode Impian.
import * as THREE from 'three';
import { MASJID_ROOMS, buildMasjid } from './masjid.js';
import { GATE, PARK, PARKING_ROOMS, buildParking } from './parking.js';
import { FLOOR4_ROOMS, FLOOR5_ROOMS, UPPER_WALL_SIGNS, UPPER_DOOR_SIGNS, buildUpper } from './floor4.js';
import { QIBLA, heading } from './compass.js';
import { createRobots } from './robots.js';
import { PLOT, EXPANSION_ROOMS, buildExpansion } from './expansion.js';
import { UNI_ROOMS, buildUniversity } from './university.js';

/** Ketinggian lantai jadi & plafon per lantai (meter). */
export const LEVEL = { 1: { y: .45, top: 3.5 }, 2: { y: 4.3, top: 7.5 }, 3: { y: 8.6, top: 11.7 }, w: { y: 8.84, top: 11.68 }, 4: { y: 12.9, top: 16 }, 5: { y: 17.2, top: 20.3 }, 6: { y: 21.5, top: 24.6 } }; // w = sayap belakang lantai 3, sedikit lebih tinggi; nomor atap = 4 + options.up

/** rect: [x0, x1, z0, z1]; spawn/look: titik berdiri & arah pandang saat masuk. */
export const ROOMS = [
  { id: 'lobi', floor: 1, name: 'Lobi', desc: 'Konter layanan mahasiswa ala resepsionis hotel: dua loket berdiri untuk urusan cepat, dua meja duduk untuk konsultasi. Area tunggu di seberangnya.', rect: [-3.4, 3.4, 4.4, 13.2], spawn: [0, 12.6], look: [0, 0] },
  { id: 'pustaka', floor: 1, name: 'Perpustakaan', desc: 'Satu pintu masuk dan keluar dengan gerbang deteksi buku, diawasi meja pustakawan tempat daftar, pinjam, dan kembali. Tas disimpan di loker lobi. Delapan CCTV memantau semua lorong rak dan area fokus. Ada meja bersama untuk membaca dan tutor sebaya, bar panjang ala kafe menghadap taman, menyambung ke koleksi buku dan pustaka digital.', rect: [-11.4, -3.4, 4.4, 11.5], spawn: [-4.1, 7], look: [-11, 8] },
  { id: 'koleksi', floor: 1, name: 'Koleksi & pustaka digital', desc: 'Bagian perpustakaan: rak buku dan sepuluh komputer dalam satu deret di dinding koridor. Masuk lewat pintu kaca perpustakaan.', rect: [-11.4, -1.5, -1.7, 4.4], spawn: [-3, 1], look: [-11, 1] },
  { id: 'fokus', floor: 1, name: 'Area fokus', desc: 'Bagian paling tenang di perpustakaan: 40 meja bersekat, jauh dari lobi dan kafe. Masuk lewat pintu kaca perpustakaan.', rect: [-11.4, -1.5, -9.6, -1.7], spawn: [-2.6, -7.99], look: [-9, -7.4] },
  { id: 'aula', floor: 1, name: 'Aula mini', desc: 'Seminar, demo karya, dan acara komunitas. 25 kursi lipat dengan meja lengan, bisa disingkirkan kalau butuh lantai kosong.', rect: [1.5, 11.4, -0.6, 4.4], spawn: [2.2, 1], look: [11, 2] },
  { id: 'kafe', floor: 1, name: 'Kafe kampus', desc: 'Tempat ngopi mahasiswa, terbuka juga untuk warga sekitar. 22 tempat duduk: dua meja panjang untuk 6 dan 12 orang, ditambah empat kursi tinggi di bar. Dapurnya di balik rak gelas: masuk ke belakang bar dari sisi dinding aula, lalu dekati rak di sebelah mesin kopi.', rect: [3.4, 9.2, 4.4, 11.5], spawn: [4.1, 7], look: [9, 7.6] },
  { id: 'kafe-luar', floor: 1, name: 'Kafe outdoor', desc: 'Kafe di halaman, rata tanpa anak tangga: dari mobil langsung masuk lewat sisi kiri. Enam meja, 21 tempat duduk, dua di antaranya untuk kursi roda. Tersambung ke kafe lewat pintu dan tiga anak tangga.', rect: [3.6, 11.9, 11.7, 17], spawn: [4.5, 16.4], look: [9, 15] },
  { id: 'dapur', floor: 1, name: 'Dapur kafe', desc: 'Dapur satu garis di belakang bar: cuci, siapkan, masak, simpan dingin. Masuknya lewat pintu rahasia di balik rak gelas.', rect: [9.2, 11.4, 4.4, 11.5], spawn: [9.95, 6.85], look: [10.8, 9.5] },
  { id: 'foodcourt', floor: 1, name: 'Food court', desc: 'Sepuluh gerobak bertenda ala angkringan untuk warga sekitar, buka 08.00-21.00. Tidak ada kios bertembok: tiap tutup, tenda dilipat dan dagangan dibawa pulang. Bisa disewa harian, mingguan, bulanan, atau per acara. Ada 48 kursi di meja panjang dan 24 di bangku gerobak.', rect: [-4.4, 12.9, -22.2, -13.4], spawn: [5.6, -14.3], look: [5.6, -20] },
  { id: 'organisasi', floor: 1, name: 'Organisasi & P3K', desc: 'Sekretariat organisasi mahasiswa, dengan pojok P3K.', rect: [1.5, 11.4, -9.6, -5.2], spawn: [2.2, -8.2], look: [11, -7] },
  { id: 'musala', floor: 1, name: 'Musala', desc: 'Ruang ibadah tenang di sayap belakang, dekat sawah.', rect: [-11.85, -7.2, -20.7, -11.8], spawn: [-7.9, -14.5], look: [-11.5, -18] },
  { id: 'wudu', floor: 1, name: 'Tempat wudu', desc: 'Deretan keran di dinding musala, terbuka ke selasar belakang.', rect: [-11.85, -7.2, -11.75, -9.7], spawn: [-7.5, -10.3], look: [-10.5, -11.7] },
  { id: 'toilet-1', floor: 1, name: 'Toilet wanita', desc: 'Lima bilik dan lima wastafel. Pintunya di lorong bawah tangga.', rect: [1.5, 7.87, -3, -0.6], spawn: [7.15, -2.3], look: [2, -1.6] },
  { id: 'pria-1', floor: 1, name: 'Toilet pria', desc: 'Tiga bilik, tiga urinal, dan wastafel. Pintunya di lorong bawah tangga.', rect: [7.87, 11.4, -3, -0.6], spawn: [8.6, -2.3], look: [11, -2.2] },
  { id: 'server', floor: 1, name: 'Ruang server', desc: 'Ruang kecil terkunci di belakang tangga, masuk lewat ruang organisasi.', rect: [9.5, 11.4, -5.2, -3], spawn: [10.4, -4.7], look: [10.4, -3] },
  { id: 'gudang-1', floor: 1, name: 'Gudang', desc: 'Khusus barang milik kampus: alat perawatan, kursi cadangan, dan perlengkapan food court saat libur panjang. Rolling door menghadap jalur parkir supaya mobil barang bisa merapat; pedagang tidak boleh menitip dagangan di sini.', rect: [3.6, 7.7, -32.15, -28.7], spawn: [5.1, -29.5], look: [5.9, -31.6] },
  { id: 'kelas-a', floor: 2, name: 'Kelas A', desc: 'Kelas 25 kursi lipat dengan meja lengan, disusun melengkung menghadap papan. Di sisi balkon depan.', rect: [-9.8, -1.5, 4.4, 9.4], spawn: [-2.2, 6.2], look: [-9, 7] },
  { id: 'kelas-b', floor: 2, name: 'Kelas B', desc: 'Kelas 25 kursi lipat dengan meja lengan, disusun melengkung menghadap papan. Di sisi balkon depan.', rect: [1.5, 9.8, 4.4, 9.4], spawn: [2.2, 6.2], look: [9, 7] },
  { id: 'kelas-c', floor: 2, name: 'Kelas C', desc: 'Kelas 24 kursi lipat dengan meja lengan, tiga baris melengkung dengan lorong tengah. Ada jendela samping.', rect: [-9.8, -1.5, -0.6, 4.4], spawn: [-2.2, .15], look: [-7, .9] },
  { id: 'kelas-d', floor: 2, name: 'Kelas D', desc: 'Kelas 24 kursi lipat dengan meja lengan, tiga baris melengkung dengan lorong tengah. Ada jendela samping.', rect: [1.5, 9.8, -0.6, 4.4], spawn: [2.2, 1], look: [7, 1.5] },
  { id: 'lab-komputer-1', floor: 2, name: 'Lab komputer 1', desc: 'Praktik pemrograman, data, dan AI: 25 komputer dalam lima baris menghadap papan. Sekat lipat ke Lab komputer 2 bisa dibuka, jadi satu aula belajar komputer dengan 50 komputer.', rect: [-9.8, -1.5, -5.2, -0.6], spawn: [-2.6, -1.35], look: [-9, -4.6] },
  { id: 'lab-komputer-2', floor: 2, name: 'Lab komputer 2', desc: 'Pasangan Lab komputer 1, juga 25 komputer dengan pintu sendiri. Dengan sekat tertutup, dua kelompok bisa praktik bersamaan; dengan sekat terbuka, jadi aula untuk pelatihan atau ujian bersama.', rect: [-9.8, -1.5, -9.6, -5.2], spawn: [-2.6, -8.2], look: [-9, -5.8] },
  { id: 'studio', floor: 2, name: 'Studio kreatif', desc: 'Desain, produksi konten, dan rekaman video kuliah. Pintunya dari koridor belakang.', rect: [1.5, 9.8, -9.6, -5.2], spawn: [2.2, -8.2], look: [9, -7] },
  { id: 'dosen', floor: 2, name: 'Ruang dosen', desc: 'Lima belas meja kerja, cukup untuk 3 prodi: sepuluh di dua meja panjang berhadapan yang dipisah sekat pendek, lima menempel dinding. Tiap meja punya laci dorong, dan ada 16 loker di dinding dekat pintu. Sofa untuk dosen tamu ada di depan loker, dekat pintu masuk. Bimbingan mahasiswa di luar: tiga meja di balkon belakang dan empat di teras depannya. Pantry kopi dan teh ada di ujung teras. Dicapai lewat balkon belakang atau tangga putar.', rect: [-11.85, -7.2, -20.7, -11.8], spawn: [-7.9, -14.5], look: [-11.5, -18] },
  { id: 'toilet-2', floor: 2, name: 'Toilet wanita', desc: 'Lima bilik dan empat wastafel, pintunya dari koridor.', rect: [1.5, 7, -3, -0.6], spawn: [2, -1.8], look: [7, -1.4] },
  { id: 'pria-2', floor: 2, name: 'Toilet pria', desc: 'Dua bilik, tiga urinal, dan wastafel. Pintunya dari balkon kanan.', rect: [7, 9.8, -3, -0.6], spawn: [9.3, -1.8], look: [7, -1.7] },
  { id: 'gudang-2', floor: 2, name: 'Gudang alat', desc: 'Kamera, lampu, dan alat peraga, masuk lewat Studio kreatif.', rect: [7.9, 9.8, -5.2, -3], spawn: [8.7, -4.6], look: [8.7, -3] },
  { id: 'kelas-e', floor: 3, name: 'Kelas E', desc: 'Kelas 25 kursi lipat dengan meja lengan, disusun melengkung menghadap papan. Di sisi balkon depan.', rect: [-9.8, -1.5, 4.4, 9.4], spawn: [-2.2, 6.2], look: [-9, 7] },
  { id: 'kelas-f', floor: 3, name: 'Kelas F', desc: 'Kelas 25 kursi lipat dengan meja lengan, disusun melengkung menghadap papan. Di sisi balkon depan.', rect: [1.5, 9.8, 4.4, 9.4], spawn: [2.2, 6.2], look: [9, 7] },
  { id: 'kelas-g', floor: 3, name: 'Kelas G', desc: 'Kelas 24 kursi lipat dengan meja lengan, tiga baris melengkung dengan lorong tengah. Ada jendela samping.', rect: [-9.8, -1.5, -0.6, 4.4], spawn: [-2.2, .15], look: [-7, .9] },
  { id: 'kelas-h', floor: 3, name: 'Kelas H', desc: 'Kelas 24 kursi lipat dengan meja lengan, tiga baris melengkung dengan lorong tengah. Ada jendela samping. Malam hari bisa dipakai tim inkubator usaha.', rect: [1.5, 9.8, -0.6, 4.4], spawn: [2.2, 1], look: [9, 2] },
  { id: 'lab-iot', floor: 3, name: 'Lab IoT & robotika', desc: 'Merakit dan memprogram robot, sensor, dan alat IoT. Lima meja bundar untuk kerja kelompok, masing-masing 5 orang. Printer 3D dan lengan robot di meja mesin belakang, komponen dan alat di rak sepanjang dinding.', rect: [-9.8, -1.5, -9.6, -0.6], spawn: [-2.4, -1.35], look: [-7, -6] },
  { id: 'administrasi', floor: 3, name: 'Ketua & administrasi', desc: 'Ruang ketua sekolah tinggi, bersebelahan dengan staf akademik dan keuangan.', rect: [1.5, 9.8, -9.6, -5.2], spawn: [2.2, -8.2], look: [9, -7] },
  { id: 'mentoring', floor: 3, name: 'Ruang rapat & mentoring', desc: 'Rapat, bimbingan, dan diskusi kelompok menghadap taman. Di depannya ada teras tenang: sofa untuk tamu yang menunggu dan tiga meja bundar. Monitor besar di ujung meja.', rect: [-11.85, -6.2, -20.6, -12.4], spawn: [-6.9, -16.5], look: [-9.4, -20.5] },
  { id: 'toilet-3', floor: 3, name: 'Toilet bersama', desc: 'Satu ruang untuk semua dengan bilik tertutup penuh: dua pria, dua wanita, dan empat wastafel bersama.', rect: [1.5, 7.8, -3, -0.6], spawn: [2.1, -1.5], look: [7, -1.6] },
  { id: 'toilet-ketua', floor: 3, name: 'Toilet ketua', desc: 'Khusus ketua, masuk dari ruang ketua lewat gudang arsip.', rect: [7.8, 9.8, -3, -0.6], spawn: [8.8, -2.5], look: [8.7, -0.6] },
  ...EXPANSION_ROOMS, ...UNI_ROOMS, ...MASJID_ROOMS, ...PARKING_ROOMS, ...FLOOR4_ROOMS, ...FLOOR5_ROOMS,
  { id: 'gudang-3', floor: 3, name: 'Gudang arsip', desc: 'Arsip akademik dan keuangan, masuk lewat ruang ketua.', rect: [7.9, 9.8, -5.2, -3], spawn: [8.7, -4.6], look: [8.7, -3] },
];

/** Tangga dalam (meter): x0 kaki, x1 awal bordes, x2 dinding ujung; zA..mid jalur naik, mid..zB jalur balik. */
export const STAIR = { x0: 2.7, x1: 6.6, x2: 7.7, zA: -3.05, mid: -4.1, zB: -5.15, first: { 1: 14, 2: 11, 3: 11, 4: 11 }, run2: { 1: 2.24, 2: 3.9, 3: 3.9, 4: 3.9 } }; // first: jumlah anak tangga jalur A dari 22; run2: panjang jalur B

const BACK = Math.PI, RIGHT = Math.PI / 2;
/** Papan nama besar yang menempel di dinding luar: [id, x, y, z, arah hadap (rad), tinggi papan]. */
const WALL_SIGNS = [
  ['pustaka', -5.2, 2.95, 11.565, 0, .5], ['kafe', 5.2, 2.95, 11.565, 0, .5],
  ['server', 10.4, 3, -5.29, BACK, .2], ['wudu', -9.5, 2.75, -11.7, 0, .3], ['pria-1', 8.6, 2.52, -4.12, BACK, .2], ['toilet-1', 7.15, 2.52, -4.12, BACK, .2], ['organisasi', 6.4, 2.95, -9.665, BACK, .5], ['musala', -10.4, 2.6, -21.215, BACK, .5], ['musala', -7.135, 2.95, -17.5, RIGHT, .5],
  ['kelas-a', -5.6, 6.7, 9.465, 0, .5], ['kelas-b', 5.6, 6.7, 9.465, 0, .5], ['lab-komputer-2', -5.6, 6.7, -9.665, BACK, .5], ['studio', 5.6, 6.7, -9.665, BACK, .5],
  ['dosen', -10.25, 6.2, -21.045, BACK, .46], ['dosen', -7.135, 6.7, -17.5, RIGHT, .5],
  ['kelas-e', -5.6, 11, 9.465, 0, .5], ['kelas-f', 5.6, 11, 9.465, 0, .5], ['lab-iot', -5.6, 11, -9.665, BACK, .5], ['administrasi', 5.6, 11, -9.665, BACK, .5],
  ['mentoring', -9, 11.1, -20.665, BACK, .5], ['mentoring', -6.12, 11.41, -16.5, RIGHT, .36],
];
// Papan di atas pintu: sisi kanan koridor
for (const [f, room] of [[1, 'organisasi'], [2, 'studio'], [3, 'administrasi']]) { const y = LEVEL[f].y + 2.58; WALL_SIGNS.push([room, 1.415, y, -8.25, -RIGHT, .2]); }
WALL_SIGNS.push(['gudang-2', 8.7, 6.95, -5.29, BACK, .2], ['gudang-3', 8.7, 11.25, -5.29, BACK, .2], ['toilet-ketua', 8.7, 11.2, -3.09, BACK, .2]);
WALL_SIGNS.push(...UPPER_WALL_SIGNS);
/** Papan di samping pintu, setinggi mata: [id, lantai (kunci LEVEL), x pintu, z pintu, arah hadap]. */
const DOOR_SIGNS = [
  ['lobi', 1, 0, 13.265, 0], ['pustaka', 1, -3.335, 7, RIGHT, -1], ['kafe', 1, 3.335, 7, -RIGHT], ['aula', 1, 1.415, 1, -RIGHT], ['musala', 1, -7.135, -14.5, RIGHT],
  ['kelas-a', 2, -1.415, 6.2, RIGHT], ['kelas-b', 2, 1.415, 6.2, -RIGHT], ['kelas-c', 2, -1.415, .15, RIGHT], ['kelas-d', 2, 1.415, .15, -RIGHT], ['lab-komputer-1', 2, -1.415, -1.35, RIGHT, -1], ['lab-komputer-2', 2, -1.415, -8.2, RIGHT], ['toilet-2', 2, 1.415, -1.8, -RIGHT], ['pria-2', 2, 9.885, -1.8, RIGHT], ['dosen', 2, -7.135, -14.5, RIGHT],
  ['kelas-e', 3, -1.415, 6.2, RIGHT], ['kelas-f', 3, 1.415, 6.2, -RIGHT], ['kelas-g', 3, -1.415, .15, RIGHT], ['kelas-h', 3, 1.415, .15, -RIGHT], ['lab-iot', 3, -1.415, -1.35, RIGHT, -1], ['toilet-3', 3, 1.415, -1.8, -RIGHT], ['lab-iot', 3, -1.415, -8.2, RIGHT], ...UPPER_DOOR_SIGNS,
];

/** Ramp kursi roda 1:10 di kiri tangga depan (meter): x0 di bordes teras lobi, x1 di halaman. `edge`/`front` = batas bordes. */
export const RAMP = { x0: -4.65, x1: -9.15, z0: 11.75, z1: 12.85, h: .45, edge: -3.4, front: 14.45 };
/** Bordes pintu kafe (z0..z1) dan tiga anak tangga (z1..z2) ke kafe outdoor. */
export const CAFE_STEP = { x0: 5.85, x1: 7.15, z0: 11.5, z1: 12.2, z2: 13.1 };
/** Pintu rahasia dari bar kafe ke dapur: bukaan z0..z1 di sekat x = wall, tersamar sebagai rak gelas di x. */
export const SECRET = { x: 8.95, wall: 9.2, z0: 6.3, z1: 7.4 };
/** Tangga putar baja di luar sudut belakang, jalur utama ke food court: diameter injakan 3,2 m, lebar bersih ± 1,3 m supaya dua orang bisa papasan. r = batas pijakan orang, rail = pegangan, tread = tepi injakan, fin = sirip luar, door = setengah bukaan (rad). */
export const SPIRAL = { x: 10.5, z: -15.55, r: 1.5, rail: 1.55, tread: 1.6, fin: 1.72, door: .4 };

/* Batas tanah dari citra satelit (meter, bisa meleset ± 1-2 m). ALLEY = tepi gang samping; di samping gedung gang menempel ke dinding (foto Street View). */
export const ALLEY = [[12.05, -11.9], [13.3, -19.7], [16.3, -25.1], [18.6, -32], [20.1, -40.4], [18.8, -44.1], [16.1, -51.5], [14.4, -54.8], [9, -66], [2, -80]];
/** Sawah belakang + jalur samping selebar ± 6 m (jalur samping belum termasuk tanah yang dijual). */
export const LOT = [...ALLEY.slice(0, 8), [1.8, -58.7], [0, -44.4], [1.8, -37.6], [3.5, -33.6], [2.8, -27.8], [-18.2, -27.8], [-18.2, 11], [-12.2, 11], [-12.2, -11]];

/** Garis benteng & pagar depan; juga batas daerah yang bisa dijalani di lantai dasar. */
/** Letak gapura belakang food court setelah ada lahan dome, dan jarak geser dua gerobak di sebelahnya supaya celahnya pindah ke sana. */
export const GAPURA_DOME = 1.95, GESER_LAPAK = 1.8;
export const YARD = [[12.05, 27.72], [12.05, -11.9], ...LOT.slice(1, 14), [-18.2, 27.72]];

/** Isi yang bisa ditampilkan atau dihilangkan pengguna. */
export const options = { teras: true, stt: false, uni: false, masjid: false, masjid2: false, dome: 'b', sport: ['bulu', 'campur', 'basket', 'basket'], park: 0, up: 0, bus: [], folds: {} }; // stt = lahan diperluas; uni = lahan universitas dan Gedung 2 (butuh stt dan park 2); masjid = masjid di atas parkiran (butuh park 2); dome = fase isi dome: 'b' olahraga, 'e' acara, 'r' robotika; park = tahap perluasan parkir 0..2; up = jumlah lantai tambahan 0..2; bus = daftar kendaraan tour yang datang, kunci TOUR; folds = sekat yang sedang dibuka, per id FOLDS

export const FLOOR_TITLE = { 1: 'Lantai 1: ruang publik', 2: 'Lantai 2: kelas, lab komputer & studio', 3: 'Lantai 3: kelas & lab IoT', 4: 'Lantai 4: lab, kelas & riset', 5: 'Lantai 5: lab, kelas & riset' };

/** Sekat lipat antar ruang: shut / open = fase saat tertutup / terbuka; side = sisi gedung (-1 kiri, 1 kanan). */
export const AISLE = 5.65; // lorong tengah kelas gabungan, segaris dengan pintu kaca ke teras depan
export const FOLDS = [
  { id: 'lab', floor: 2, side: -1, z: -5.2, rooms: ['lab-komputer-1', 'lab-komputer-2'], shut: 'w', open: 'y' },
  ...[[2, -1, 'kelas-a', 'kelas-c'], [2, 1, 'kelas-b', 'kelas-d'], [3, -1, 'kelas-e', 'kelas-g'], [3, 1, 'kelas-f', 'kelas-h'], [4, 1, 'kelas-j', 'kelas-k'], [5, 1, 'kelas-m', 'kelas-n']]
    .map(([floor, side, ...rooms], i) => ({ id: rooms.join(), floor, side, z: 4.4, rooms, shut: 'ABCDEF'[i], open: 'GHIJKL'[i] })),
];
for (const { id, rooms } of FOLDS) if (id !== 'lab') rooms.forEach((r, i) => { const room = ROOMS.find(q => q.id === r); const side = Math.sign(room.spawn[0]); room.spawn = i ? [side * 1.9, .15] : [side * AISLE, 9]; room.desc += ` Sekat lipat ke ${ROOMS.find(q => q.id === rooms[1 - i]).name} bisa dibuka, jadi satu kelas besar untuk 100 orang.${i ? '' : ' Pintu kaca di belakang langsung ke teras depan.'}`; });

/** Kotak penghalang per lantai untuk mode jalan: [x0, x1, z0, z1]. */
export const blockers = { 1: [], 2: [], 3: [], 4: [], 5: [], roof: [[9.5, 11, -12.9, -9.1]] };
blockers.w = blockers[3];

/** Pagar lantai 3 (koordinat denah asli): sayap belakang, lalu sisi kanan dan belakang. Dipakai juga sebagai penghalang di mode jalan. */
export const rails3 = wing => [wing(1).slice(0, 17), [[12.1, 10.1], [12.1, -10.1], [10.36, -10.1]], [[9.07, -10.1], [0, -10.1], [-.7, -10.8]]];

export function buildCampus({ at, raw, box, cyl, add, T, M, mat, texture, speckle, rnd, tree, blades, bar, flatPoly, capture, loft, wingOutline, balustrade, column, arch, flight }) {
  const planks = (base) => (g, s) => {
    g.fillStyle = base; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 8; i++) { g.fillStyle = `rgba(60,30,10,${rnd() * .16})`; g.fillRect(0, i * s / 8, s, s / 8); g.fillStyle = 'rgba(50,28,12,.35)'; g.fillRect(0, i * s / 8, s, 2); g.fillRect(rnd() * s, i * s / 8, 2, s / 8); }
  };
  const c = {
    wall: M({ color: '#f1ece0' }), frame: M({ color: '#2f3b36', roughness: .5 }), accent: M({ color: '#1f6b52', roughness: .7 }),
    floor: M({ map: texture(512, 1.6, planks('#b98a5a')), roughness: .6 }),
    tile: M({ map: texture(256, 1.2, (g, s) => { g.fillStyle = '#d9d4c8'; g.fillRect(0, 0, s, s); speckle(g, s, 400, .08); g.strokeStyle = '#b9b3a5'; g.lineWidth = 3; g.strokeRect(0, 0, s, s); }), roughness: .5 }),
    pane: M({ color: '#cfe6e4', roughness: .08, metalness: .1, transparent: true, opacity: .2, depthWrite: false }),
    oak: M({ color: '#a8743f', roughness: .6 }), dark: M({ color: '#2a2d2f', roughness: .6 }), steel: M({ color: '#b9bfc0', roughness: .35, metalness: .5 }),
    fabric: M({ color: '#c9683f' }), fabric2: M({ color: '#3f7d74' }), rug: M({ color: '#2e6d5c' }),
    screen: M({ color: '#10151c', emissive: '#4d9fd0', emissiveIntensity: .55 }), board: M({ color: '#fbfbf8', roughness: .35 }),
    lamp: M({ color: '#fff3d6', emissive: '#ffd894', emissiveIntensity: .6 }),
    lawn: M({ color: '#6fa544' }), hedge: M({ color: '#3f7434' }), path: M({ color: '#d8c7a6' }),
    books: ['#a63d32', '#2f5d7c', '#d2a13b', '#3d7a55', '#6b4a7a'].map(color => M({ color })),
    flagRed: M({ color: '#d3202a' }), flagWhite: M({ color: '#ffffff' }),
  };

  /* ---------- Dinding ---------- */
  const DOOR = .65;
  /** axis 'x': dinding membentang sepanjang x pada z = pos. axis 'z': sebaliknya. */
  function wall(f, axis, pos, from, to, { doors = [], glass = false, windows = false, m = c.wall } = {}) {
    const { y, top } = LEVEL[f];
    const put = (a, b, y0, y1, w, mm) => axis === 'x' ? box(a, b, y0, y1, pos - w / 2, pos + w / 2, mm) : box(pos - w / 2, pos + w / 2, y0, y1, a, b, mm);
    const seg = (a, b) => {
      if (b - a < .05) return;
      blockers[f].push(axis === 'x' ? [a, b, pos - .07, pos + .07] : [pos - .07, pos + .07, a, b]);
      if (windows) { put(a, b, y, y + .95, .14, m); put(a, b, y + 2.45, top, .14, m); put(a, b, y + .95, y + 2.45, .03, c.pane); for (let u = a; u <= b + .01; u += (b - a) / 3) put(u - .04, u + .04, y + .95, y + 2.45, .16, c.frame); return; }
      if (!glass) return put(a, b, y, top, .14, m);
      put(a, b, y, top, .03, c.pane); put(a, b, y, y + .1, .1, c.frame); put(a, b, top - .1, top, .1, c.frame);
      const n = Math.max(1, Math.round((b - a) / 1.5));
      for (let i = 0; i <= n; i++) { const u = a + .03 + (b - a - .06) * i / n; put(u - .03, u + .03, y, top, .1, c.frame); }
    };
    let cur = from;
    for (const d of doors) {
      seg(cur, d - DOOR);
      put(d - DOOR, d + DOOR, y + 2.3, top, glass ? .03 : .14, glass ? c.pane : m);
      put(d - DOOR, d + DOOR, y + 2.25, y + 2.33, .16, c.frame);
      cur = d + DOOR;
    }
    seg(cur, to);
  }

  /* ---------- Perabot ---------- */
  const block = (f, x0, x1, z0, z1) => blockers[f].push([x0, x1, z0, z1]);
  function table(f, x, z, w, d, m = c.oak, h = .74) {
    const y = LEVEL[f].y;
    box(x - w / 2, x + w / 2, y + h - .05, y + h, z - d / 2, z + d / 2, m);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const px = x + sx * (w / 2 - .06), pz = z + sz * (d / 2 - .06); box(px - .025, px + .025, y, y + h - .05, pz - .025, pz + .025, c.dark); }
    block(f, x - w / 2, x + w / 2, z - d / 2, z + d / 2);
  }
  c.blade = M({ color: '#dfe6e8', transparent: true, opacity: .45, depthWrite: false });
  const bots = createRobots({ add, T, c });
  /** dir: arah hadap kursi, 0:+x 1:-x 2:+z 3:-z. */
  const seats = [], freeSlots = [], crowd = []; // dipakai life.js: kursi yang bisa diduduki dan petak motor kosong
  function chair(f, x, z, dir, m = c.fabric2) {
    seats.push([typeof f === 'number' ? f : 3, x, z, dir, LEVEL[f].y]);
    const y = LEVEL[f].y, s = .21, k = .04;
    box(x - s, x + s, y + .42, y + .47, z - s, z + s, m);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(x + sx * .18 - .015, x + sx * .18 + .015, y, y + .42, z + sz * .18 - .015, z + sz * .18 + .015, c.dark);
    const b = [[x - s, x - s + k, z - s, z + s], [x + s - k, x + s, z - s, z + s], [x - s, x + s, z - s, z - s + k], [x - s, x + s, z + s - k, z + s]][dir];
    box(b[0], b[1], y + .47, y + .88, b[2], b[3], m);
  }
  function stool(f, x, z, dir) { // kursi bar: dudukan .7 m, kaki orang di pijakan .28 m
    const y = LEVEL[f].y; seats.push([f, x, z, dir, y + .28]);
    cyl(x, y + .7, y + .75, z, .18, .18, c.fabric, 16); cyl(x, y + .02, y + .7, z, .025, .025, c.dark, 8); cyl(x, y, y + .03, z, .2, .2, c.dark, 16); cyl(x, y + .25, y + .28, z, .15, .15, c.steel, 14);
  }
  function monitor(f, x, z, dir) { // layar menghadap dir (0:+x, 1:-x)
    const y = LEVEL[f].y + .74, s = dir ? -1 : 1;
    box(x - .03, x + .03, y, y + .15, z - .03, z + .03, c.dark);
    box(x - .02, x + .02, y + .12, y + .48, z - .3, z + .3, c.dark);
    box(Math.min(x + s * .02, x + s * .03), Math.max(x + s * .02, x + s * .03), y + .14, y + .46, z - .28, z + .28, c.screen);
  }
  function sofa(f, x, z, w, back, m = c.fabric) { // memanjang sepanjang z, sandaran di sisi back (-1/+1)
    const y = LEVEL[f].y;
    box(x - .4, x + .4, y + .08, y + .42, z - w / 2, z + w / 2, m);
    box(x + back * .3 - .1, x + back * .3 + .1, y + .42, y + .82, z - w / 2, z + w / 2, m);
    for (const s of [-1, 1]) box(x - .4, x + .4, y + .08, y + .6, z + s * w / 2 - .08, z + s * w / 2 + .08, m);
    block(f, x - .4, x + .4, z - w / 2, z + w / 2);
  }
  function plant(f, x, z, h = 1.3) {
    const y = LEVEL[f].y;
    cyl(x, y, y + .4, z, .16, .22, c.wall, 12);
    for (let i = 0; i < 9; i++) { const g = new THREE.SphereGeometry(.2, 6, 5); g.scale(.5, 1.7, .5); g.rotateZ((rnd() - .5) * 1.3); add(g, mat.leaf, T(x + (rnd() - .5) * .3, y + .4 + h * (.25 + rnd() * .55), z + (rnd() - .5) * .3, rnd() * 6)); }
    block(f, x - .2, x + .2, z - .2, z + .2);
  }
  function shelf(f, x, z0, z1, face, items = true, rows = 5) { // rak setinggi 2.1 m (5 tingkat), sisi buku menghadap face (-1/+1)
    const y = LEVEL[f].y, d = .32, h = rows * .4 + .1;
    box(x - face * d / 2 - .02, x - face * d / 2 + .02, y, y + h, z0, z1, c.oak);
    for (const z of [z0, z1]) box(x - d / 2, x + d / 2, y, y + h, z - .02, z + .02, c.oak);
    for (let r = 0; r <= rows; r++) {
      const sy = y + .05 + r * .4; box(x - d / 2, x + d / 2, sy, sy + .03, z0, z1, c.oak);
      if (r < rows && !items) for (let z = z0 + .2; z < z1 - .1; z += .24) cyl(x, sy + .03, sy + .13 + (r % 2) * .1, z, .05, .06, r % 2 ? c.accent : c.board, 10);
      else if (r < rows) for (let z = z0 + .05; z < z1 - .2;) { const w = .05 + rnd() * .13; if (rnd() > .12) box(x - .1, x + .13 * face + (face > 0 ? 0 : .23), sy + .03, sy + .2 + rnd() * .12, z, z + w - .008, c.books[Math.floor(rnd() * 5)]); z += w; }
    }
    block(f, x - d / 2, x + d / 2, z0, z1);
  }
  function pendant(f, x, z) {
    const { top } = LEVEL[f];
    cyl(x, top - .5, top, z, .01, .01, c.dark, 5); cyl(x, top - .68, top - .5, z, .2, .1, c.lamp, 14);
  }
  const panelLight = (f, x, z) => { const { top } = LEVEL[f]; box(x - .6, x + .6, top - .05, top - .01, z - .16, z + .16, c.lamp); };
  function wallScreen(f, x, z, w, face, m = c.board) { // papan/layar di dinding x, menghadap face
    const y = LEVEL[f].y;
    box(x - .04, x + .04, y + .85, y + 2.15, z - w / 2 - .05, z + w / 2 + .05, c.frame);
    box(Math.min(x, x + face * .06), Math.max(x, x + face * .06), y + .9, y + 2.1, z - w / 2, z + w / 2, m);
  }
  function boardZ(f, z, x, w, face, m = c.board) { // papan di dinding z, menghadap face
    const y = LEVEL[f].y;
    box(x - w / 2 - .05, x + w / 2 + .05, y + .85, y + 2.15, z - .04, z + .04, c.frame);
    box(x - w / 2, x + w / 2, y + .9, y + 2.1, Math.min(z, z + face * .06), Math.max(z, z + face * .06), m);
  }
  function stairs(f) { // dari lantai f ke f + 1
    const { x0, x1, x2, zA, mid, zB, first, run2 } = STAIR, y0 = LEVEL[f].y, y2 = LEVEL[f + 1].y, nA = first[f], dh = (y2 - y0) / 22, yM = y0 + nA * dh;
    const flight = (y, n, a0, a1, z0, z1, up) => { const dx = (a1 - a0) / n; for (let i = 0; i < n; i++) {
      const k = up ? i : n - 1 - i, a = a0 + k * dx, t = y + (i + 1) * dh;
      box(a, a + dx + .02, Math.max(y0, t - .32), t, z0, z1, c.tile);
      box(a + dx / 2 - .015, a + dx / 2 + .015, t, t + .9, mid - .015, mid + .015, c.steel); box(a, a + dx, t + .88, t + .95, mid - .03, mid + .03, c.oak);
    } };
    flight(y0, nA, x0, x1, mid + .04, zA, true); flight(yM, 22 - nA, x1 - run2[f], x1, zB, mid - .04, false);
    box(x1, f === 1 ? 9.38 : f === 2 ? 9.73 : x2 + .05, yM - .25, yM, -5.13, -3.07, c.tile); // bordes menerus sampai dinding ujung (lt 1: ruang server, lt 2: dinding luar) supaya tidak ada celah
    if (x1 - run2[f] > x0 + .1) { const e = x1 - run2[f]; box(x0, e, y2 - .22, y2 + .02, zB, mid - .04, c.tile); box(x0, e, y2 + .88, y2 + .95, mid - .03, mid + .03, c.oak); for (let x = x0 + .1; x < e; x += .3) box(x - .015, x + .015, y2, y2 + .9, mid - .015, mid + .015, c.steel); }
  }
  function toilets(f) { // wanita dari koridor, pria dari balkon kanan; pipa segaris dengan toilet lantai 1
    const { y } = LEVEL[f], sink = x => cyl(x, y + .78, y + .88, -.9, .1, .2, c.board, 14);
    const stalls = (x0, n) => { for (let i = 0; i < n; i++) { const x = x0 + i * .92;
      box(x - .03, x + .03, y + .15, y + 2.05, -2.93, -1.85, c.wall); box(x + .1, x + .8, y + .15, y + 2.05, -1.88, -1.84, c.fabric2);
      cyl(x + .46, y, y + .4, -2.45, .17, .2, c.board, 12); box(x + .24, x + .68, y + .4, y + .8, -2.93, -2.72, c.board);
    } const e = x0 + n * .92; box(e - .03, e + .03, y + .15, y + 2.05, -2.93, -1.85, c.wall); block(f, x0, e, -3, -1.84); };
    wall(f, 'z', 7, -3, -.6);
    stalls(2.36, 5); box(3.3, 6.7, y + .72, y + .78, -1.15, -.67, c.dark); box(3.4, 6.6, y + 1.15, y + 1.95, -.68, -.66, c.steel); block(f, 3.3, 6.7, -1.1, -.6); for (const x of [3.8, 4.6, 5.4, 6.2]) sink(x);
    stalls(7.07, 2); for (const x of [7.4, 8, 8.6]) { box(x - .16, x + .16, y + .45, y + 1.1, -.92, -.68, c.board); box(x + .28, x + .31, y + .4, y + 1.3, -1.05, -.68, c.wall); } block(f, 7.07, 8.91, -.95, -.6);
    box(9.05, 9.6, y + .72, y + .78, -1.1, -.67, c.dark); box(9.1, 9.55, y + 1.15, y + 1.95, -.68, -.66, c.steel); block(f, 9.05, 9.6, -1.05, -.6); sink(9.32);
    for (const x of [3.6, 5.8, 8.4]) panelLight(f, x, -1.5);
  }
  function toiletShared(f) { // lantai 3 & 4: satu pintu, bilik tertutup penuh dan ditandai per pintu; ujung kanan toilet ketua (lt 3) atau dosen (lt 4)
    const y = LEVEL[f].y, wc = (x, z, s) => { cyl(x, y, y + .4, z, .17, .2, c.board, 12); box(x - .22, x + .22, y + .4, y + .8, Math.min(z + s * .27, z + s * .48), Math.max(z + s * .27, z + s * .48), c.board); }, sink = x => cyl(x, y + .78, y + .88, -.9, .1, .2, c.board, 14);
    wall(f, 'z', 7.8, -3, -.6);
    for (let i = 0; i < 4; i++) { const x = 2.85 + i * 1.2; box(x - .04, x + .04, y, y + 2.5, -2.93, -1.8, c.wall); box(x + .04, x + 1.16, y + 2.15, y + 2.5, -1.84, -1.78, c.wall); box(x + .16, x + 1.04, y + .03, y + 2.15, -1.84, -1.78, i < 2 ? c.fabric2 : c.fabric); for (const [a, b] of [[x + .04, x + .16], [x + 1.04, x + 1.16]]) box(a, b, y, y + 2.15, -1.84, -1.78, c.wall); box(x + .92, x + .96, y + 1, y + 1.12, -1.78, -1.74, c.steel); wc(x + .6, -2.42, -1); }
    box(7.61, 7.73, y, y + 2.5, -2.93, -1.78, c.wall); block(f, 2.81, 7.8, -3, -1.76);
    box(3.6, 7.2, y + .72, y + .78, -1.15, -.67, c.dark); box(3.7, 7.1, y + 1.15, y + 1.95, -.68, -.66, c.steel); block(f, 3.6, 7.2, -1.1, -.6); for (const x of [4.1, 5, 5.9, 6.8]) sink(x);
    wc(8.35, -1.15, 1); block(f, 8.1, 8.6, -1.4, -.6); box(9.1, 9.7, y + .72, y + .78, -1.15, -.67, c.dark); box(9.15, 9.65, y + 1.15, y + 1.95, -.68, -.66, c.steel); block(f, 9.1, 9.73, -1.1, -.6); sink(9.4);
    for (const x of [3.6, 6.2, 8.8]) panelLight(f, x, -1.4);
  }
  /** Deret n meja bersekat mulai dari x0; z = dinding/sekat belakang meja, s = 1 duduk di sisi +z, -1 di sisi -z. */
  function carrels(f, x0, z, n, s = 1) {
    const { y } = LEVEL[f], span = (a, b) => s > 0 ? [z + a, z + b] : [z - b, z - a];
    for (let i = 0; i <= n; i++) { const x = x0 + i * .92; box(x - .02, x + .02, y, y + 1.45, ...span(0, .83), c.accent); block(f, x - .02, x + .02, ...span(0, .83)); if (i === n) break;
      const m = x + .46; table(f, m, z + s * .3, .88, .6); chair(f, m, z + s * .93, s > 0 ? 3 : 2); box(m - .3, m + .3, y + 1.27, y + 1.3, ...span(0, .15), c.oak); box(m - .25, m + .25, y + 1.24, y + 1.27, ...span(.03, .09), c.lamp); }
  }
  const inside = (l, fn) => at(l, 'd', () => raw(fn));

  /* ---------- Kelas & meja kerja ---------- */
  const chairMesh = M({ color: '#3b4146', roughness: .9 }), chairPad = M({ color: '#1d2023', roughness: .8 });
  /** Kursi lipat dengan meja lengan: rangka krom, sandaran jaring, meja kecil di depan dada. yaw 0 = menghadap +z. */
  function tabletChair(f, x, z, yaw) {
    const y = LEVEL[f].y, M4 = T(x, y, z, yaw);
    const put = (w, h, d, a, b, e, m, tilt = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (tilt) g.rotateX(tilt); g.translate(a, b, e); add(g, m, M4); };
    put(.46, .06, .44, 0, .44, 0, chairPad); put(.44, .42, .03, 0, .76, -.25, chairMesh, -.14); put(.46, .04, .05, 0, .97, -.28, chairPad, -.14);
    for (const a of [-.27, .27]) { put(.03, .7, .03, a, .33, .1, c.steel, -.42); put(.03, .56, .03, a, .26, -.1, c.steel, .55); put(.05, .035, .34, a, .665, -.05, chairPad); }
    put(.05, .03, .2, -.27, .68, .2, chairPad); put(.54, .022, .27, -.02, .7, .33, chairPad); put(.3, .008, .02, -.02, .715, .43, c.steel);
    const hx = x + Math.sin(yaw) * .1, hz = z + Math.cos(yaw) * .1; block(f, hx - .27, hx + .27, hz - .27, hz + .27);
    seats.push([f, x, z, yaw, y]);
  }
  /** Baris kursi melengkung menghadap papan di (x, z). face = arah pandang (rad), rows = jarak tiap baris dari papan, us = posisi menyamping, R = jari-jari lengkung. */
  function arcRows(f, x, z, face, rows, us, R) {
    const fx = Math.sin(face), fz = Math.cos(face);
    for (const d of rows) for (const u of us) { const k = u * u / (2 * R) - d; tabletChair(f, x + fx * k + fz * u, z + fz * k - fx * u, face - Math.asin(u / R)); }
  }
  const FIVE = [-1.48, -.74, 0, .74, 1.48], SPLIT = [-3, -2.26, -1.52, -.78, .78, 1.52, 2.26, 3]; // SPLIT: 4 + 4 dengan lorong tengah
  const sideRows = (f, s) => { table(f, s * 8.7, 8.6, .6, 1.2); arcRows(f, s * 9.8, 6.9, s * Math.PI / 2, [2.5, 3.58, 4.66, 5.74, 6.82], FIVE, 5); };
  /** Kelas dengan papan di dinding luar; s = -1 sisi kiri, 1 sisi kanan. */
  function classSide(f, s, chairs = true) { // chairs = false: kursinya diatur oleh sekat lipat (lihat FOLDS)
    wallScreen(f, s * 9.68, 6.9, 3, -s); if (chairs) sideRows(f, s);
    for (const x of [3.8, 7]) panelLight(f, s * x, 6.9);
  }
  /** Kelas dengan papan di dinding belakang (z = -.6); kursinya diatur oleh sekat lipat (lihat FOLDS). */
  function classBack(f, s) {
    boardZ(f, -.48, s * 5.9, 3, 1);
    for (const x of [3.8, 7]) panelLight(f, s * x, 2);
    if (s < 0) { table(f, -8.6, -.08, .5, .8); chair(f, -9.1, -.08, 0, c.fabric); } // meja dosen
  }
  /** Laci dorong beroda di kolong meja ruang dosen; s = arah muka laci (-1/+1 sepanjang x). */
  function pedestal(f, x, z, s) {
    const y = LEVEL[f].y; box(x - .23, x + .23, y + .09, y + .62, z - .2, z + .2, c.board);
    for (const a of [-.18, .18]) for (const b of [-.15, .15]) cyl(x + a, y + .02, y + .09, z + b, .03, .03, c.dark, 8);
    const f0 = x + s * .23, face = (d, y0, y1, b, m) => box(Math.min(f0, f0 + s * d), Math.max(f0, f0 + s * d), y0, y1, z - b, z + b, m);
    for (const [a, b] of [[.11, .25], [.265, .405], [.42, .6]]) { face(.015, y + a, y + b, .185, c.steel); face(.03, y + b - .045, y + b - .025, .08, c.dark); }
  }
  function desk(f, x, z, dir) { table(f, x, z, .75, 1.5); monitor(f, x + (dir ? .12 : -.12), z, dir); chair(f, x + (dir ? -.65 : .65), z, dir ? 0 : 1); } // dir = arah hadap layar

  /* ---------- Lantai 1 ---------- */
  const X1 = 11.4;
  at('f1', 'd', () => loft(wingFloor, [[0, 0], [0, .45]], c.tile));
  inside('f1', () => {
    box(-X1, X1, 0, .45, -11.9, 11.6, c.tile); box(-2.95, 2.95, 0, .45, 11.6, 13.2, c.tile);
    for (const s of [-1, 1]) {
      const span = (a, b) => s < 0 ? [-b, -a] : [a, b];
      if (s < 0) wall(1, 'x', 11.5, ...span(2.95, X1), { glass: true }); else { wall(1, 'x', 11.5, 2.95, SECRET.wall, { glass: true, doors: [6.5] }); wall(1, 'x', 11.5, SECRET.wall, X1, { windows: true }); } // kanan: bagian dapur bertembok dengan jendela
      for (const x of [3.12, 7.3, 11.5]) box(s * x - .18, s * x + .18, 0, 3.55, 11.38, 11.68, mat.cream);
      wall(1, 'z', s * 2.9, 11.5, 13.2, { glass: true });
      wall(1, 'z', s * 3.4, 4.4, 11.43, { doors: [7], glass: true });
      wall(1, 'z', s * 1.5, -.6, 4.4, { doors: s > 0 ? [1] : [] }); wall(1, 'z', s * 1.5, -9.6, -5.2, { doors: s > 0 ? [-8.2] : [] });
    }
    for (const z of [4.4, -.6]) wall(1, 'x', z, 1.5, X1); wall(1, 'x', -5.2, 1.5, X1, { doors: [10.4] });
    // Sisi kiri: perpustakaan terbuka dari depan sampai belakang, hanya pilar yang tersisa
    wall(1, 'x', 4.4, -3.4, -1.5); 
    for (const z of [4.4, -.6, -5.2]) { box(-7.08, -6.72, .45, 3.5, z - .18, z + .18, c.wall); block(1, -7.08, -6.72, z - .18, z + .18); }
    wall(1, 'z', 1.5, -3, -.6); wall(1, 'x', -3, 1.5, X1, { doors: [7.15, 8.6] }); wall(1, 'z', 9.45, -5.2, -3); wall(1, 'z', 7.87, -3, -.6); // kedua pintu toilet di lorong bawah tangga
    box(6.38, 6.46, .45, 2.4, STAIR.mid, -3, c.wall);
    wall(1, 'z', -1.5, -5.2, -.6);
    wall(1, 'x', 13.2, -2.9, 2.9, { doors: [0], glass: true });
    wall(1, 'x', -9.6, -1.5, X1, { doors: [0], glass: true }); wall(1, 'x', -9.6, -X1, -1.5); // belakang perpustakaan: tembok, supaya area fokus tenang
    stairs(1); block(1, STAIR.x0 + .3, 6.46, STAIR.mid, STAIR.zA);
    // Toilet lantai 1 dibagi dua: bilik wanita di sisi tangga, bilik pria di sisi aula
    const stall = (x, z0, z1, front) => { box(x - .03, x + .03, .6, 2.5, z0, z1, c.wall); box(x + .1, x + .8, .6, 2.5, front - .02, front + .02, c.fabric2); const s = front > z0 + .5 ? -1 : 1, zc = (z0 + z1) / 2 + s * .05, zb = s < 0 ? z0 + .12 : z1 - .12; cyl(x + .46, .45, .85, zc, .17, .2, c.board, 12); box(x + .24, x + .68, .85, 1.25, zb - .1, zb + .1, c.board); };
    const sink = (x, z) => cyl(x, 1.23, 1.33, z, .1, .2, c.board, 14);
    for (let i = 0; i < 5; i++) stall(1.65 + i * .92, -2.93, -1.85, -1.86); box(6.22, 6.28, .6, 2.5, -2.93, -1.85, c.wall); block(1, 1.5, 6.28, -3, -1.84);
    box(3.2, 7.2, 1.17, 1.23, -1.15, -.67, c.dark); box(3.3, 7.1, 1.6, 2.4, -.68, -.66, c.steel); block(1, 3.2, 7.2, -1.1, -.6); for (const x of [3.6, 4.4, 5.2, 6, 6.8]) sink(x, -.9);
    for (let i = 0; i < 3; i++) stall(8.62 + i * .92, -1.75, -.67, -1.74); block(1, 8.59, 11.4, -1.76, -.6);
    for (const x of [9.75, 10.4, 11.05]) { box(x - .16, x + .16, .9, 1.55, -2.92, -2.68, c.board); box(x + .3, x + .33, .85, 1.75, -2.92, -2.55, c.wall); } block(1, 9.55, 11.4, -3, -2.66);
    box(7.95, 8.55, 1.17, 1.23, -1.1, -.67, c.dark); box(8, 8.5, 1.6, 2.4, -.68, -.66, c.steel); block(1, 7.94, 8.59, -1.1, -.6); sink(8.25, -.88);
    for (const x of [3, 6, 9.8]) panelLight(1, x, -1.5); box(8, 9.2, 2.6, 2.64, -5, -4.7, c.lamp); // lampu lorong menempel di bawah bordes
    for (const z of [-7.5, -2, 1.8]) panelLight(1, 0, z);
    // Lobi
    // Konter layanan ala resepsionis hotel: berdiri (z 8 - 9.3) menyambung ke duduk (z 9.3 - 11.35)
    box(-3.33, -3.26, .45, 3.2, 8.1, 11.35, c.oak); block(1, -3.33, -3.26, 8.1, 11.35); for (let z = 8.2; z < 11.3; z += .16) box(-3.26, -3.235, .45, 2.2, z, z + .05, c.dark); // dinding latar berkisi
    box(-2.2, -1.65, .45, 1.5, 8, 9.3, c.accent); box(-2.25, -1.55, 1.5, 1.56, 7.95, 9.35, c.board); box(-2.5, -2.2, 1.15, 1.19, 8, 9.3, c.oak); block(1, -2.5, -1.6, 7.95, 9.35);
    box(-2.35, -1.62, 1.14, 1.19, 9.35, 11.35, c.oak); box(-2.02, -1.96, .45, 1.14, 9.35, 11.35, c.accent); block(1, -2.35, -1.62, 9.35, 11.35); box(-2.3, -1.66, .45, 1.14, 11.31, 11.35, c.accent);
    box(-1.65, -1.63, .5, .54, 8.05, 9.25, c.lamp); box(-2.02, -1.95, 1.19, 1.5, 10.33, 10.37, c.accent); // garis lampu kaki konter, sekat antarmeja
    for (const z of [8.3, 8.95]) { monitor(1, -2.32, z, 1); seats.push([1, -2.78, z, 0, .45, false, true, true]); } // petugas berdiri
    for (const z of [9.85, 10.85]) { monitor(1, -1.95, z + .25, 1); chair(1, -2.75, z, 0, c.dark); seats.at(-1)[5] = false; seats.at(-1)[6] = true; chair(1, -1.2, z, 1, c.fabric); }
    for (const z of [8.62, 9.85, 10.85]) pendant(1, -1.95, z);
    // Sisi kanan: ruang tunggu dan mesin nomor antrean
    for (const [z, w] of [[5.35, 1.6], [9.8, 2.2]]) { sofa(1, 2.75, z, w, 1); for (const o of [-.4, .4]) seats.push([1, 2.6, z + o * w / 1.6, 1, .45]); }
    box(2.42, 2.62, .45, 1.45, 11.68, 12.02, c.dark); box(2.4, 2.42, 1.05, 1.4, 11.71, 11.99, c.screen); block(1, 2.4, 2.62, 11.68, 12.02);
    plant(1, -2.6, 12.7); plant(1, 2.6, 12.7);
    for (const z of [6, 8.4, 10.8]) pendant(1, 0, z);
    // Perpustakaan
    shelf(1, -11.1, 4.7, 7.8, 1); shelf(1, -11.1, 8.1, 11.2, 1); shelf(1, -9.6, 5.2, 7.4, 1);
    for (const z of [5.8, 8.5]) { table(1, -7.1, z, 2.6, 1.1); for (const x of [-8, -7.1, -6.2]) { chair(1, x, z - .8, 2); chair(1, x, z + .8, 3); } pendant(1, -7.7, z); pendant(1, -6.5, z); }
    // Bar panjang ala kafe di sepanjang kaca depan
    box(-10.8, -3.6, 1.42, 1.48, 10.8, 11.3, c.oak); block(1, -10.8, -3.6, 10.8, 11.3); for (const x of [-10.7, -8.35, -6.05, -3.7]) box(x - .04, x + .04, .45, 1.42, 10.9, 11.25, c.dark);
    for (let i = 0; i < 8; i++) stool(1, -10.4 + i * .8, 10.52, 2);
    for (const x of [-9.6, -7.2, -4.8]) pendant(1, x, 11);
    // Meja pustakawan di samping satu-satunya pintu: daftar anggota, pinjam, kembali
    box(-4.9, -4.82, .45, 1.45, 7.9, 9.75, c.accent); box(-4.98, -4.62, 1.45, 1.5, 7.85, 9.78, c.oak); box(-4.82, -4.25, 1.14, 1.19, 7.98, 9.75, c.oak); block(1, -4.95, -4.25, 7.88, 9.76);
    box(-4.82, -3.62, .45, 1.45, 7.9, 7.98, c.accent); box(-4.62, -3.6, 1.45, 1.5, 7.85, 8.13, c.oak); block(1, -4.9, -3.6, 7.86, 8.1);
    box(-4.2, -3.8, 1.5, 1.62, 7.88, 8.1, c.dark); // kotak pengembalian buku
    for (const z of [8.6, 9.3]) { monitor(1, -4.6, z, 0); chair(1, -3.88, z, 1, c.dark); seats.at(-1)[5] = false; seats.at(-1)[6] = true; }
    for (const y of [1.95, 2.35]) { box(-3.68, -3.42, y, y + .03, 8.2, 9.9, c.oak); for (let i = 0; i < 26; i++) box(-3.64, -3.45, y + .03, y + .22 + (i * 7 % 5) * .02, 8.24 + i * .063, 8.29 + i * .063, c.books[i * 3 % c.books.length]); } // buku pesanan
    seats.push([1, -5.3, 8.6, 0, .45, false, true, true]); // peminjam di meja
    pendant(1, -4.7, 8.8);
    // CCTV: titik dihitung supaya tidak ada sudut mati di antara rak dan pilar. Urutan: empat lorong rak, area fokus, komputer, pintu, meja baca
    for (const [x, z] of [[-10.4, 1.3], [-8.8, 1.3], [-7, 1.3], [-5.2, 1.3], [-8.2, -9.3], [-1.75, -4.7], [-4.9, 5], [-8.4, 4.6]]) { cyl(x, 3.43, 3.5, z, .11, .11, c.wall, 18); const g = new THREE.SphereGeometry(.09, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2); add(g, c.dark, T(x, 3.43, z)); }
    // Layar pantau: delapan gambar kamera di komputer pustakawan kedua
    box(-4.57, -4.565, 1.33, 1.65, 9.02, 9.58, c.dark);
    for (let i = 0; i < 8; i++) { const z = 9.03 + (i % 4) * .137, y = 1.345 + (i >> 2) * .15; box(-4.565, -4.56, y, y + .135, z, z + .125, c.board); for (let k = 0; k < 3; k++) box(-4.56, -4.557, y + .015, y + .05 + (i * 3 + k * 5) % 4 * .02, z + .015 + k * .037, z + .04 + k * .037, (i + k) % 3 ? c.oak : c.accent); }
    // Gerbang deteksi buku di kiri-kanan pintu
    for (const z of [6.27, 7.73]) { box(-4.15, -3.6, .45, .53, z - .06, z + .06, c.dark); box(-4.1, -3.65, .53, 1.95, z - .025, z + .025, c.steel); box(-4.02, -3.73, .7, 1.85, z - .03, z + .03, c.board); block(1, -4.15, -3.6, z - .05, z + .05); }
    // Loker tas di lobi, di luar pintu perpustakaan
    box(-3.32, -2.92, .45, 1.7, 4.55, 6.15, c.oak); block(1, -3.33, -2.9, 4.55, 6.15);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) { const z = 4.58 + i * .39, y = .49 + j * .4; box(-2.92, -2.9, y, y + .37, z, z + .36, (i + j) % 3 ? c.accent : c.fabric); box(-2.9, -2.88, y + .16, y + .22, z + .29, z + .32, c.steel); }
    // Area fokus: satu deret di dinding belakang (10) dan dua deret berhadapan dengan sekat di tengah (8 + 8 dan 7 + 7); lorong 0,8 m. Kepala deret diatur supaya pilar jatuh di antara dua kursi.
    carrels(1, -11.28, -9.53, 10);
    for (const [z, n] of [[-6.43, 8], [-3.31, 7]]) { for (const s of [1, -1]) carrels(1, -10.58, z + s * .02, n, s); box(-10.58, -10.58 + n * .92, .45, 1.9, z - .02, z + .02, c.accent); block(1, -10.58, -10.58 + n * .92, z - .02, z + .02); }
    shelf(1, -1.74, -8.1, -5.3, -1); // rak di dinding koridor
    for (const x of [-9.5, -6]) for (const z of [-4, -7.4]) panelLight(1, x, z); panelLight(1, -3, -7.4);
    // Kafe: bar, lalu rak gelas; satu bagian rak adalah pintu rahasia ke dapur (lihat secret)
    box(7.2, 7.8, .45, 1.5, 5.4, 10.4, c.oak); box(7.1, 7.9, 1.5, 1.56, 5.3, 10.5, c.dark); block(1, 7.1, 7.9, 5.3, 10.5);
    box(7.4, 7.8, 1.56, 2, 7.6, 8.3, c.steel); shelf(1, SECRET.x, 5.6, SECRET.z0, -1, false); shelf(1, SECRET.x, SECRET.z1, 10.2, -1, false); for (const z of [6, 7.9, 9.8]) pendant(1, 7.4, z);
    // Dua meja panjang untuk 6 dan 12 orang; celah di antaranya jalur dari pintu lobi ke bar. Empat kursi tinggi di depan bar.
    for (const [z0, n] of [[4.56, 3], [7.74, 6]]) {
      const L = n * .59, zc = z0 + L / 2; table(1, 4.75, zc, .7, L); box(4.72, 4.78, 1.19, 1.2, z0 + .2, z0 + L - .2, c.dark); // jalur colokan di tengah meja
      for (let i = 0; i < n; i++) { const z = z0 + (i + .5) * .59; chair(1, 4.21, z, 0, c.fabric); chair(1, 5.29, z, 1, c.fabric2); }
      for (let i = 0; i < n / 3; i++) pendant(1, 4.75, z0 + L * (i + .5) / (n / 3));
    }
    for (const z of [8.65, 9.2, 9.75, 10.3]) stool(1, 6.82, z, 0);
    // Dapur kafe di sepanjang dinding sisi gang, satu garis: cuci, siapkan, masak, kulkas, bahan kering
    {
      const { wall: w, z0: s0, z1: s1 } = SECRET, inox = M({ color: '#c3c9cb', roughness: .28, metalness: .65 });
      wall(1, 'z', w, 4.4, s0); wall(1, 'z', w, s1, 11.43); box(w - .07, w + .07, 2.56, 3.5, s0, s1, c.wall);
      block(1, w + .07, w + .44, s1 + .02, s1 + 1.12); // tempat rak bergeser
      box(10.73, 11.33, .45, 1.31, 5.3, 9.6, c.steel); box(10.7, 11.33, 1.31, 1.35, 5.28, 9.62, inox); block(1, 10.7, 11.4, 5.28, 11.4);
      for (const z of [5.75, 6.4]) { box(10.82, 11.22, 1.352, 1.358, z - .25, z + .25, c.dark); cyl(11.26, 1.35, 1.68, z, .018, .018, inox, 8); box(11.08, 11.27, 1.66, 1.69, z - .015, z + .015, inox); }
      box(10.85, 11.15, 1.35, 1.375, 7.1, 7.55, c.oak); for (const [z, mt] of [[7.75, c.accent], [7.9, c.board], [8.05, c.fabric]]) cyl(11.15, 1.35, 1.5, z, .05, .06, mt, 12);
      box(10.76, 11.3, 1.35, 1.38, 8.35, 9.45, c.dark); for (const z of [8.62, 9.18]) for (const x of [10.9, 11.16]) cyl(x, 1.38, 1.4, z, .09, .09, c.steel, 14);
      cyl(10.9, 1.4, 1.58, 8.62, .13, .13, inox, 18); cyl(11.16, 1.4, 1.46, 9.18, .15, .13, c.dark, 18);
      box(10.78, 11.33, 2.35, 2.6, 8.25, 9.55, inox); box(10.95, 11.25, 2.6, 3.5, 8.75, 9.05, inox); // penyedot asap
      for (const y of [1.95, 2.35]) box(11.08, 11.33, y, y + .03, 5.4, 8.1, c.oak); for (let z = 5.55; z < 8; z += .24) cyl(11.2, 1.98, 2.1, z, .055, .065, c.board, 10);
      box(10.68, 11.32, .5, 2.35, 9.75, 10.5, inox); box(10.67, 10.68, .5, 2.35, 10.12, 10.13, c.dark); box(10.65, 10.68, 1.2, 1.7, 10.04, 10.07, c.dark);
      for (const y of [.6, 1.05, 1.5, 1.95]) { box(10.85, 11.32, y, y + .03, 10.62, 11.34, c.steel); for (const z of [10.68, 11.02]) box(10.9, 11.26, y + .03, y + .27, z, z + .28, y > 1.2 ? c.board : c.oak); }
      for (const z of [6, 9.4]) panelLight(1, 10.2, z);
      seats.push([1, 10.3, 8.9, 0, .45, false, true, true], [1, 8.35, 8.9, 1, .45, false, true, true]); // juru masak dan barista
    }
    // Koleksi buku: empat deret rak ganda, lorong melintang di tengah; rak terdekat dipendekkan supaya jalan ke komputer lega
    shelf(1, -11.1, -1.3, 3.9, 1);
    for (const x of [-9.7, -7.9, -6.1, -4.3]) for (const [z0, z1] of [[-1.3, .5], [1.8, x > -5 ? 2.7 : 3.6]]) for (const o of [-1, 1]) shelf(1, x + o * .17, z0, z1, o);
    for (const x of [-10.4, -8.8, -7, -5.2]) for (const z of [-1.5, .9, 2.7]) panelLight(1, x, z);
    for (const [z0, n] of [[-4.36, 10]]) { table(1, -1.88, z0 + (n - 1) * .44, .6, n * .88); for (let i = 0; i < n; i++) { monitor(1, -1.8, z0 + i * .88, 1); chair(1, -2.5, z0 + i * .88, 0); } } // pustaka digital
    // Aula mini
    wallScreen(1, 11.28, 1.9, 3, -1, c.screen); box(9.9, 11.3, .45, .65, 0, 3.8, c.oak); block(1, 9.9, 11.3, 0, 3.8);
    arcRows(1, 9.9, 1.9, Math.PI / 2, [1.3, 2.4, 3.5, 4.6, 5.7], FIVE, 5);
    for (const x of [4.5, 8]) panelLight(1, x, 1.9);
    // Ruang server
    for (const x of [10, 10.75]) { box(x - .32, x + .32, .45, 2.5, -3.85, -3.12, c.dark); for (let i = 0; i < 7; i++) box(x - .25, x + .25, .7 + i * .25, .74 + i * .25, -3.88, -3.85, i % 2 ? c.lamp : c.screen); block(1, x - .32, x + .32, -3.85, -3.12); }
    panelLight(1, 10.4, -4.5);
    // Tempat wudu: keran di dinding musala, saluran air di bawahnya
    box(-11.6, -7.5, .45, .47, -11.7, -10.95, c.path); box(-11.6, -7.5, .47, .5, -11.32, -11.2, c.dark); box(-11.6, -7.5, .47, 1.75, -11.7, -11.66, c.board); box(-11.6, -7.5, 1.28, 1.32, -11.66, -11.62, c.steel);
    for (let i = 0; i < 6; i++) { const x = -11.2 + i * .66; box(x - .02, x + .02, 1.26, 1.31, -11.64, -11.48, c.steel); box(x - .02, x + .02, 1.17, 1.28, -11.5, -11.47, c.steel); }
    block(1, -11.6, -7.5, -11.8, -11.4);
    // Ruang organisasi
    table(1, 5.4, -7.4, 2.6, 1.2); for (const x of [4.5, 5.4, 6.3]) { chair(1, x, -8.25, 2, c.fabric); chair(1, x, -6.55, 3, c.fabric); } box(10.35, 11.2, .85, 1.05, -9.2, -7.3, c.board); box(10.45, 11.1, .5, .85, -9.1, -7.4, c.steel); block(1, 10.35, 11.2, -9.2, -7.3); wallScreen(1, 11.3, -8.2, .8, -1, c.accent); shelf(1, 8.4, -7, -5.4, -1); boardZ(1, -5.32, 5.4, 2.6, -1); panelLight(1, 5.4, -7.4); panelLight(1, 9.5, -7.4);
    // Musala
    wing(1); box(-11.7, -8.4, .45, .47, -20.5, -12.1, c.rug); saf(-11.7, -8.4, -20.5, -12.1);
  });
  /** Garis saf di atas karpet, tegak lurus arah kiblat; tiap garis dipotong tepat di tepi karpet. */
  function saf(x0, x1, z0, z1) {
    const [qx, qz] = heading(QIBLA), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, yaw = Math.atan2(qx, qz);
    for (let d = -6; d <= 6; d += 1.2) { // titik pada garis: pusat + kiblat * d + t * (qz, -qx)
      const px = cx + qx * d, pz = cz + qz * d, tx = [(x0 - px) / qz, (x1 - px) / qz].sort((a, b) => a - b), tz = [(z0 - pz) / -qx, (z1 - pz) / -qx].sort((a, b) => a - b);
      const a = Math.max(tx[0], tz[0]) + .06, b = Math.min(tx[1], tz[1]) - .06; if (b - a < .5) continue;
      const t = (a + b) / 2; add(new THREE.BoxGeometry(b - a, .006, .05), c.lamp, T(px + qz * t, .473, pz - qx * t, yaw));
      let row = []; for (let s = 0; s < .6; s += .05) { const spots = []; for (let u = a - .6 + s; u < b + .6; u += .6) { const X = px + qz * u - qx * .5, Z = pz - qx * u - qz * .5; if (X > x0 + .2 && X < x1 - .2 && Z > z0 + .2 && Z < z1 - .2) spots.push([X, Z]); } if (spots.length > row.length) row = spots; }
      for (const [x, z] of row) crowd.push({ x, z, y: .47, yaw, stand: true, phase: 'd', extra: true }); // jemaah, hanya tampil saat simulasi
    }
  }
  function wing(f) {
    const { y, top } = LEVEL[f];
    wall(f, 'z', -7.2, -20.7, -11.8, { doors: [-14.5], glass: true }); wall(f, 'x', -11.8, -11.85, -7.2); box(-11.95, -11.8, y, top, -20.75, -11.7, c.wall);
    panelLight(f, -9.5, -18); panelLight(f, -9.5, -14);
  }

  /* ---------- Kerangka lantai 2 & 3 ---------- */
  function shell(f) {
    const { y } = LEVEL[f], { x0, x2, zA, zB } = STAIR;
    for (const [a, b, p, q] of [[-9.8, 9.8, -9.6, zB], [-9.8, x0, zB, zA], [x2, 9.8, zB, zA], [-9.8, 9.8, zA, 9.4]]) box(a, b, y, y + .02, p, q, c.floor);
    wall(f, 'x', 9.4, -9.8, 9.8, { doors: [-AISLE, 0, AISLE], glass: true }); wall(f, 'x', -9.6, -9.8, 9.8, { doors: [0], glass: true });
    for (const s of [-1, 1]) {
      wall(f, 'z', s * 9.8, 4.4, 9.4); if (f === 2 && s > 0) { wall(2, 'z', 9.8, -5.2, -3, { windows: true }); wall(2, 'z', 9.8, -3, -.6, { doors: [-1.8] }); wall(2, 'z', 9.8, -.6, 4.4, { windows: true }); } else if (f === 3 && s > 0) { wall(3, 'z', 9.8, -5.2, -3, { windows: true }); wall(3, 'z', 9.8, -3, -.6); wall(3, 'z', 9.8, -.6, 4.4, { windows: true }); } else wall(f, 'z', s * 9.8, -5.2, 4.4, { windows: true }); /* lt 2 kanan: pintu toilet pria */ wall(f, 'z', s * 9.8, -9.6, -5.2);
      wall(f, 'z', s * 1.5, -.6, 9.4, { doors: [.15, 6.2] }); wall(f, 'z', s * 1.5, -9.6, -5.2, { doors: [-8.2] });
      for (const z of s < 0 ? [-.6] : [-.6, -5.2]) wall(f, 'x', z, s < 0 ? -9.8 : 1.5, s < 0 ? -1.5 : 9.8, { doors: s > 0 && z < -5 ? [8.7] : [] });
    }
    wall(f, 'z', 1.5, -3, -.6, { doors: [-1.8] }); wall(f, 'x', -3, 1.5, 9.8, { doors: f === 3 ? [8.7] : [] }); if (f === 2) { box(8.05, 9.35, y + 1.95, y + 2.34, -5.29, -5.11, c.wall); box(x2 + .03, x2 + .17, y, y + 1.95, -5.2, -3, c.wall); blockers[2].push([x2 + .03, x2 + .17, -5.2, -3]); } else wall(f, 'z', x2 + .1, -5.2, -3); // lt 2: dinding dan ambang pintu gudang berhenti di bawah bordes
    wall(f, 'z', -1.5, -5.2, -.6, { doors: [-1.35] }); // kiri belakang: lab komputer (lt 2, bersekat lipat) dan lab IoT (lt 3)
    shelf(f, 9.62, -4.9, -3.2, -1, f === 3, f === 2 ? 4 : 5); if (f === 2) { for (const x of [8.1, 8.55]) for (const o of [0, .42]) box(x - .2, x + .2, y + o + .02, y + o + .4, -3.55, -3.12, c.oak); block(2, 7.9, 8.75, -3.55, -3.1); } if (f === 2) box(8.1, 9.3, 6.14, 6.18, -4.26, -3.94, c.lamp); else panelLight(f, 8.7, -4.1); // gudang kecil di belakang tangga
    for (const z of [-7.4, -2, 3.2, 7.6]) pendant(f, 0, z); plant(f, -1.1, 8.9);
  }
  const roundTable = (f, x, z, r) => { const y = LEVEL[f].y; cyl(x, y, y + .03, z, .28, .28, c.dark, 16); cyl(x, y + .03, y + .7, z, .04, .04, c.dark, 8); cyl(x, y + .7, y + .74, z, r, r, c.oak, 24); block(f, x - r * .8, x + r * .8, z - r * .8, z + r * .8); };
  /** Ruang dosen di sayap belakang untuk 12 orang; tata letaknya sama di lantai 2 dan 4. Tinggi ditulis untuk lantai 2 lalu digeser. */
  function lecturers(f, { mx = -9.06, z0 = -20, lz = 0, tz = -13.75, n = 4 } = {}) { // n = meja per baris; tz null = tanpa meja bundar di dalam
    // mx = sekat meja berhadapan, z0 = ujung belakang meja, lz = geseran loker, tz = meja bundar
    const up = LEVEL[f].y - LEVEL[2].y, bx = (a, b, y0, y1, p, q, m) => box(a, b, y0 + up, y1 + up, p, q, m), cy = (x, y0, y1, ...r) => cyl(x, y0 + up, y1 + up, ...r);
    // 12 dosen (15 bila n = 5), masing-masing 1,2 m dengan monitor dan laci dorong: dua meja panjang berhadapan (sekat pendek di tengah) + satu deret menempel dinding panjang
    for (const [x, s, px] of [[mx - .31, -1, mx - .17], [mx + .31, 1, mx + .17], [-11.5, 1, -11.64]]) { // [tengah meja, sisi duduk, x monitor]
      for (const k of [1.2, 3.6]) table(f, x, z0 + k, .6, 2.4); if (n > 4) table(f, x, z0 + 5.4, .6, 1.2);
      for (let i = 0; i < n; i++) { const z = z0 + .55 + i * 1.2; monitor(f, px, z, s > 0 ? 0 : 1); chair(f, x + s * .6, z, s > 0 ? 1 : 0, c.dark); pedestal(f, x + s * .05, z + .42, s); }
    }
    bx(mx - .02, mx + .02, 4.6, 5.42, z0, z0 + n * 1.2, c.accent); bx(mx - .025, mx + .025, 5.42, 5.45, z0, z0 + n * 1.2, c.steel);
    // Loker dosen di dinding pendek dekat pintu: 8 kolom x 2 tingkat, mulai dari samping pilar pojok
    bx(-11.25, -7.65, 4.32, 6.17, -12.32 + lz, -11.88 + lz, c.steel); block(f, -11.25, -7.65, -12.35 + lz, -11.8 + lz);
    for (let i = 0; i < 8; i++) for (const b of [4.38, 5.27]) { const x = -11.25 + i * .45; bx(x + .015, x + .435, b, b + .86, -12.345 + lz, -12.32 + lz, c.board); bx(x + .36, x + .385, b + .36, b + .5, -12.365 + lz, -12.345 + lz, c.dark); for (const v of [.68, .72, .76]) bx(x + .12, x + .33, b + v, b + v + .012, -12.35 + lz, -12.345 + lz, c.dark); }
    // Tiga meja bundar untuk mahasiswa yang bertamu ke dosennya; kursinya searah z supaya jalur ke loker tetap terbuka
    if (tz !== null) for (const x of [-11.3, -10.05, -8.8]) {
      cy(x, 4.32, 4.35, tz, .24, .24, c.dark, 16); cy(x, 4.35, 5, tz, .035, .035, c.dark, 8); cy(x, 5, 5.04, tz, .36, .36, c.oak, 24); block(f, x - .3, x + .3, tz - .3, tz + .3);
      for (const e of [-1, 1]) { chair(f, x, tz + e * .56, e > 0 ? 3 : 2, c.fabric); if (x === -10.05) seats.at(-1)[6] = true; }
    }
  }
  inside('f2', () => {
    shell(2); stairs(2); toilets(2);
    for (const s of [-1, 1]) { classSide(2, s, false); classBack(2, s); }
    // Lab komputer 1 dan 2: masing-masing lima baris x 5 komputer menghadap papan di dinding koridor. Lorongnya di sisi sekat, jadi saat sekat dibuka menyatu jadi lorong tengah aula.
    for (const [zc, zb, wb, zp] of [[-2.45, -3.65, 2.4, -2.2], [-7.77, -6.4, 1.9, -5.72]]) {
      for (let i = 0; i < 5; i++) { const x = -3.55 - i * 1.25; table(2, x, zc, .55, 3.5); for (let k = 0; k < 5; k++) { const z = zc - 1.4 + k * .7; monitor(2, x + .13, z, 1); chair(2, x - .5, z, 0); } }
      wallScreen(2, -1.62, zb, wb, -1); for (const x of [-3.6, -7.2]) panelLight(2, x, zc);
      box(-2.2, -1.85, 4.3, 5.35, zp - .2, zp + .2, c.oak); box(-2.25, -1.8, 5.35, 5.4, zp - .25, zp + .25, c.dark); block(2, -2.25, -1.8, zp - .25, zp + .25);
      seats.push([2, -2.12, zp - .55, 1, 4.3, false, true, true]); // dosen berdiri di samping papan
    }
    // Studio kreatif
    for (const x of [4.2, 7.1]) { table(2, x, -7.4, 1.4, 2.6); for (const z of [-8.2, -7.4, -6.6]) { chair(2, x - 1, z, 0, c.fabric); chair(2, x + 1, z, 1, c.fabric); } pendant(2, x, -7.4); }
    wallScreen(2, 9.68, -7.4, 2.6, -1, c.screen); for (const [i, x] of [3, 4, 5, 6, 7].entries()) box(x - .35, x + .35, 5.4, 6.3, -5.31, -5.27, c.books[i]);
    box(-11.85, -7.2, 4.3, 4.32, -20.7, -11.8, c.floor); wing(2); lecturers(2, { z0: -20.45, n: 5, tz: null });
    // Sofa dosen tamu di dinding luar, antara ujung meja dan loker
    sofa(2, -11.38, -13.5, 1.5, -1, c.fabric2); table(2, -10.55, -13.35, .42, .8, c.oak, .42); for (const o of [-.35, .35]) seats.push([2, -11.28, -13.5 + o, 0, 4.3]);
    // Tiga meja bimbingan di balkon belakang, menempel kaca lab komputer; jalur jalan di sisi pagar tetap bebas
    for (const x of [-3, -4.9, -6.8]) { roundTable(2, x, -10.08, .36); for (const e of [-1, 1]) chair(2, x + e * .6, -10.08, e > 0 ? 1 : 0, c.fabric); }
    // Pantry satu garis di ujung belakang teras dosen, menempel dinding: dispenser, mesin kopi, ketel, wastafel, kulkas kecil
    const pz = -20.75, pf = -20.18, py = 4.27, blue = M({ color: '#7fb4d8', roughness: .2, transparent: true, opacity: .75 });
    box(-7.08, -6.78, py, py + .95, pz + .1, pz + .42, c.board); box(-7.03, -6.83, py + .55, py + .8, pz + .42, pz + .425, c.dark); cyl(-6.93, py + .95, py + 1.32, pz + .26, .13, .13, blue, 16);
    for (const [x, m] of [[-6.98, c.flagRed], [-6.88, c.books[1]]]) box(x - .015, x + .015, py + .7, py + .74, pz + .425, pz + .47, m);
    box(-6.72, -5.12, py + .08, py + .86, pz, pf - .03, c.oak); box(-6.72, -5.12, py, py + .08, pz, pf - .08, c.dark); box(-6.75, -5.1, py + .86, py + .9, pz, pf, c.board); block(2, -7.1, -5.1, pz, pf);
    box(-6.69, -6.2, py + .12, py + .82, pf - .03, pf - .01, c.steel); box(-6.26, -6.235, py + .5, py + .72, pf - .01, pf + .01, c.dark); // kulkas kecil di kolong
    for (const x of [-6.17, -5.65]) { box(x, x + .5, py + .12, py + .82, pf - .03, pf - .012, c.board); box(x + .18, x + .32, py + .74, py + .76, pf - .012, pf + .005, c.dark); }
    box(-6.62, -6.32, py + .9, py + 1.24, pz + .08, pz + .4, c.dark); box(-6.57, -6.37, py + .93, py + 1.06, pz + .4, pz + .405, c.steel); box(-6.56, -6.5, py + 1.14, py + 1.18, pz + .4, pz + .405, c.lamp); cyl(-6.47, py + .9, py + .98, pz + .47, .035, .04, c.flagWhite, 12); // mesin kopi
    cyl(-6.12, py + .9, py + 1.1, pz + .28, .085, .065, c.steel, 16); box(-6.04, -6.01, py + .94, py + 1.08, pz + .265, pz + .295, c.dark); // ketel listrik
    for (const [i, m] of [c.books[2], c.books[4], c.accent].entries()) { const x = -5.93 + i * .11; cyl(x, py + .9, py + 1.03, pz + .14, .045, .045, m, 12); cyl(x, py + 1.03, py + 1.05, pz + .14, .047, .047, c.oak, 12); } // stoples kopi, teh, gula
    box(-5.58, -5.2, py + .9, py + .905, pz + .14, pz + .48, c.steel); box(-5.55, -5.23, py + .905, py + .908, pz + .17, pz + .45, c.dark); cyl(-5.39, py + .9, py + 1.14, pz + .08, .014, .014, c.steel, 8); box(-5.4, -5.38, py + 1.13, py + 1.15, pz + .08, pz + .26, c.steel); // wastafel
    box(-6.72, -5.12, py + 1.45, py + 1.48, pz, pz + .24, c.oak); box(-6.6, -5.25, py + 1.435, py + 1.45, pz + .08, pz + .12, c.lamp); for (let i = 0; i < 9; i++) cyl(-6.6 + i * .16, py + 1.48, py + 1.57, pz + .13, .036, .04, [c.flagWhite, c.fabric, c.fabric2][i % 3], 12); // rak cangkir
    seats.push([2, -6.35, -19.82, 3, 4.3, false, true, true]); // sedang membuat kopi
  });
  // Sekat lipat: delapan panel di rel balok; saat dibuka terlipat di ujung jendela
  const foldPanel = (x, y, z, yaw) => { for (const [w, h, d, a, m] of [[1.02, 2.9, .05, 1.46, c.wall], [1.02, .05, .07, .04, c.steel], [1.02, .05, .07, 2.89, c.steel], [.03, 2.9, .07, 1.46, c.accent]]) { const g = new THREE.BoxGeometry(w, h, d); g.translate(0, y + a, 0); add(g, m, T(x, 0, z, yaw)); } };
  function buildFold({ id, floor: f, side: s, z, shut, open }) {
    const { y, top } = LEVEL[f], beam = { 4: 'k', 5: 'l' }[f] ?? 'd', span = (a, b) => s < 0 ? [-b, -a] : [a, b];
    at('f' + f, beam, () => raw(() => { box(...span(1.57, 9.73), y + 2.98, top, z - .07, z + .07, c.wall); box(...span(1.57, 9.73), y + 2.92, y + 2.98, z - .03, z + .03, c.steel); }));
    // Isi tiap keadaan: panel, lalu kursi. Penghalang dan orangnya hanya berlaku selama keadaan itu tampil.
    const state = (p, fn) => {
      const n = blockers[f].length, first = seats.length; at('f' + f, p, () => raw(fn)); for (const b of blockers[f].slice(n)) b.phase = p;
      crowd.push(...seats.splice(first).map(([, x, z, yaw, y], i) => ({ f, x, z, y, yaw, extra: i * 7 % 10 > 5, phase: p })));
    };
    state(shut, () => { for (let i = 0; i < 8; i++) foldPanel(s * (9.22 - i * 1.02), y, z, 0); block(f, ...span(1.5, 9.8), z - .05, z + .05); if (id !== 'lab') { sideRows(f, s); arcRows(f, s * 5.9, -.6, Math.PI, [2.2, 3.25, 4.3], SPLIT, 9); } });
    state(open, () => {
      for (let i = 0; i < 4; i++) for (const x of [9.68 - i * .065, 1.62 + i * .065]) foldPanel(s * x, y, z, Math.PI / 2 + (i % 2 ? .03 : -.03)); // separuh di tiap ujung
      block(f, ...span(9.4, 9.73), z - .5, z + .5); block(f, ...span(1.57, 1.9), z - .5, z + .5);
      if (id === 'lab') return; // meja komputernya tetap
      // Satu kelas besar: 100 kursi (10 baris, 5 + 5 dengan satu lorong tengah) menghadap papan kelas belakang; lorongnya berujung di pintu kaca ke teras depan
      arcRows(f, s * AISLE, -.6, Math.PI, Array.from({ length: 10 }, (_, i) => 1.89 + i * .84), [-1, 1].flatMap(e => [0, 1, 2, 3, 4].map(k => e * (.78 + k * .66))), 30);
      box(...span(1.47, 1.53), y, y + 2.25, 5.55, 6.85, c.oak); block(f, ...span(1.43, 1.57), 5.55, 6.85); // pintu koridor yang tertutup deret kursi dikunci
      if (s > 0) table(f, 8.6, -.08, .8, .5); // meja dosen pindah ke depan; sisi kiri sudah punya
    });
  }
  inside('f3', () => {
    shell(3);
    classSide(3, -1, false); classSide(3, 1, false); // Kelas E dan F
    classBack(3, -1); classBack(3, 1); // Kelas G dan H
    toiletShared(3);
    // Ketua & administrasi
    wall(3, 'z', 6.3, -9.6, -5.2, { doors: [-7.4], glass: true }); for (const [x, z] of [[5.15, -8.75], [5.15, -6.1], [2.7, -6.1]]) desk(3, x, z, 0); // staf di depan, ketua di balik sekat kaca
    desk(3, 7.4, -8.6, 0); shelf(3, 9.5, -9.4, -8.4, -1); sofa(3, 9.2, -7.3, 1.5, 1); table(3, 8.4, -7.3, .45, .8, c.oak, .42); panelLight(3, 4.6, -7.4); panelLight(3, 7.6, -7.4);

    // Ruang rapat & mentoring di atas sayap belakang
    const [x0, x1, z0, z1] = [-11.85, -6.2, -20.6, -12.4];
    box(x0, x1, 8.8, 8.84, z0, z1, c.floor);
    wall('w', 'z', x1, z0, z1, { glass: true, doors: [-16.5] }); // kaca hanya di sisi taman, pintu di tengahnya
    wall('w', 'x', z0, x0, x1); wall('w', 'z', x0, z0, z1); wall('w', 'x', z1, x0, x1);
    table('w', -9, -17, 1.3, 4.4); for (const z of [-18.8, -17.9, -17, -16.1, -15.2]) { chair('w', -9.95, z, 0); chair('w', -8.05, z, 1); }
    box(-10.75, -7.25, 9.53, 11.47, -20.53, -20.47, c.frame); box(-10.7, -7.3, 9.58, 11.42, -20.47, -20.45, c.screen); // monitor besar 3,4 m di dinding belakang
    sofa('w', -11.38, -13.5, 1.8, -1); table('w', -10.4, -13.5, .5, .9, c.oak, .42); boardZ('w', -12.51, -8.3, 2.2, -1); // pojok mentoring
    plant('w', -11.4, -20.1); plant('w', -6.65, -20.1); plant('w', -6.65, -12.9);
    for (const z of [-18.2, -15.8]) pendant('w', -9, z); panelLight('w', -9.6, -13.4);
  });
  at('f3', 'q', () => raw(() => box(2.62, 2.68, 8.6, 9.55, STAIR.mid, STAIR.zA, c.steel))); // pagar: tidak ada tangga ke atas
  at('f3', 'd', () => { // pagar balkon samping & belakang lantai 3
    balustrade([[-12.1, 10.1], [-12.1, -8.5]].map(([x, z]) => [x, 8.6, z]), c.wall, { post: 3.1 });
    for (const p of rails3(wingOutline).slice(1)) balustrade(p.map(([x, z]) => [x, 8.6, z]), c.wall, { post: 3.1 });
  });
  at('f3', 'd', () => balustrade(rails3(wingOutline)[0].map(([x, z]) => [x, 8.82, z]), c.wall)); // pagar teras sayap
  inside('c3', () => loft(o => [[-11.92 - o, -20.67 - o], [-6.13 + o, -20.67 - o], [-6.13 + o, -12.33], [-11.92 - o, -12.33]], [[0, 11.68], [.3, 11.74], [.36, 11.9], [.85, 12.25], [.85, 12.45]], c.wall));

  /* ---------- Tangga putar & tandon air di atap ---------- */
  const steelGreen = M({ color: '#24584a', roughness: .45, metalness: .35 }), inox = M({ color: '#c3c9cb', roughness: .28, metalness: .65 }), pipeBlue = M({ color: '#2f6f9f', roughness: .5 });
  const around = (a, r, y) => [SPIRAL.x + Math.sin(a) * r, y, SPIRAL.z + Math.cos(a) * r];
  function spiralTurn(y0) { // satu putaran = 22 anak tangga = 4.3 m (tinggi ± 19,5 cm)
    const N = 22, st = 2 * Math.PI / N, dy = 4.3 / N;
    if (y0 < 8) { // tiang pancang (paku bumi) beton 40 cm, menerus dari tanah sampai lantai 3; injakan dijepit gelang baja
      cyl(SPIRAL.x, y0, y0 + 4.3, SPIRAL.z, .2, .2, c.wall, 24);
      if (y0 < 1) cyl(SPIRAL.x, 0, .12, SPIRAL.z, .42, .42, c.wall, 24); // kepala pondasi
      for (let i = 1; i <= 5; i++) cyl(SPIRAL.x, y0 + i * .86 - .11, y0 + i * .86 - .05, SPIRAL.z, .225, .225, steelGreen, 24);
    } else { cyl(SPIRAL.x, y0, y0 + .06, SPIRAL.z, .22, .22, steelGreen, 24); cyl(SPIRAL.x, y0, y0 + 4.3, SPIRAL.z, .1, .1, steelGreen, 16); } // lantai 3 ke atap: pipa baja di atas pelat kepala tiang
    for (let i = 0; i < N; i++) {
      const a = i * st, y = y0 + (i + 1) * dy, w = st * .56, s = new THREE.Shape();
      s.moveTo(Math.sin(a - w) * .08, -Math.cos(a - w) * .08); for (const k of [-1, -.33, .33, 1]) s.lineTo(Math.sin(a + w * k) * SPIRAL.tread, -Math.cos(a + w * k) * SPIRAL.tread); s.closePath();
      const g = new THREE.ExtrudeGeometry(s, { depth: .05, bevelEnabled: false }); g.rotateX(-Math.PI / 2); add(g, c.steel, T(SPIRAL.x, y - .05, SPIRAL.z));
      if (i > 1 && i < N - 1) { const [x, , z] = around(a, SPIRAL.rail, 0); cyl(x, y, y + .95, z, .015, .015, steelGreen, 6); }
    }
    const rail = new THREE.CatmullRomCurve3(Array.from({ length: 40 }, (_, k) => { const t = (1.6 + (N - 3.2) * k / 39) / N; return new THREE.Vector3(...around(t * 2 * Math.PI, SPIRAL.rail, y0 + t * 4.3 + 1.05)); }));
    add(new THREE.TubeGeometry(rail, 60, .028, 6), c.oak);
    for (let k = 0; k < 34; k++) { const a = k * 2 * Math.PI / 34, e = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(e) < .62) continue; const g = new THREE.BoxGeometry(.045, 4.3, .13), [x, , z] = around(a, SPIRAL.fin, 0); add(g, c.wall, T(x, y0 + 2.15, z, a)); } // sirip tegak: pelindung sekaligus fasad
    const ring = new THREE.TorusGeometry(SPIRAL.fin, .04, 6, 40, 2 * Math.PI - 1.24); ring.rotateX(Math.PI / 2); ring.rotateY(-Math.PI / 2 + .62 + 0); add(ring, steelGreen, T(SPIRAL.x, y0 + 4.26, SPIRAL.z));
  }
  function bridge(y, z1) { // jembatan dari tangga ke tepi lantai
    box(9.85, 11.35, y - .1, y, SPIRAL.z + 1.5, z1, c.steel);
    for (const x of [9.87, 11.33]) { box(x - .025, x + .025, y + .98, y + 1.04, SPIRAL.z + 1.6, z1, c.oak); for (let z = SPIRAL.z + 1.62; z <= z1; z += .16) box(x - .01, x + .01, y, y + 1, z - .01, z + .01, steelGreen); }
  }
  [1, 2, 3].forEach(f => inside('f' + f, () => { spiralTurn((f - 1) * 4.3); if (f > 1) bridge((f - 1) * 4.3, f === 2 ? -12.1 : -13.1); }));
  inside('roof', () => {
    bridge(12.9, -13.2); cyl(SPIRAL.x, 12.9, 14.1, SPIRAL.z, .1, .1, steelGreen, 16);
    box(9, 13, 12.9, 13.12, -13.3, -8.6, mat.white); // dak dudukan tandon
    for (const z of [-10, -11.95]) { cyl(10.25, 13.12, 13.4, z, .72, .72, c.dark, 24); cyl(10.25, 13.4, 15, z, .7, .7, inox, 28); cyl(10.25, 15, 15.25, z, .7, .2, inox, 28); for (const y of [13.75, 14.2, 14.65]) cyl(10.25, y, y + .04, z, .73, .73, inox, 28); }
    // Kisi-kisi kayu menutup tandon; sisi tangga dibuka untuk pintu
    const slats = (x0, x1, z0, z1) => { for (let y = 13.3; y < 15.3; y += .2) box(x0, x1, y, y + .11, z0, z1, c.oak); };
    slats(8.98, 9.03, -13.3, -8.6); slats(12.97, 13.02, -13.3, -8.6); slats(9, 13, -8.63, -8.58); slats(9, 9.85, -13.32, -13.27); slats(11.35, 13, -13.32, -13.27);
    for (const [x, z] of [[9, -13.3], [9, -11], [9, -8.6], [11, -8.6], [13, -8.6], [13, -11], [13, -13.3], [9.85, -13.3], [11.35, -13.3]]) box(x - .05, x + .05, 13.1, 15.4, z - .05, z + .05, c.frame);
    for (const [y, x, m] of [[13.3, 11.63, pipeBlue], [13.45, 11.75, inox]]) { box(x - .03, x + .03, y - .03, y + .03, -13.3, -9.9, m); for (const z of [-10, -11.95]) box(10.9, x, y - .03, y + .03, z - .03, z + .03, m); }
  });
  // Rumah pompa di pojok tembok dan pipa tegak di sebelahnya, supaya jalur kaki tangga -> food court bebas
  inside('f1', () => { box(10.95, 11.85, 0, 1.2, -12.95, -12.25, steelGreen); for (let y = .2; y < 1.1; y += .15) box(11, 11.8, y, y + .05, -12.98, -12.95, c.steel); box(10.88, 11.92, 1.2, 1.28, -13.02, -12.18, c.wall); block(1, 10.95, 11.85, -12.95, -12.25); });
  for (const f of [1, 2, 3]) inside('f' + f, () => { const y0 = f === 1 ? .3 : (f - 1) * 4.3, y1 = f * 4.3 + (f === 3 ? .55 : 0); cyl(11.63, y0, y1, -13.3, .045, .045, pipeBlue, 10); cyl(11.75, y0, y1, -13.3, .045, .045, inox, 10); for (let y = y0 + 1; y < y1; y += 1.4) box(11.33, 11.83, y, y + .05, -13.36, -13.24, c.frame); if (f === 2) box(11.6, 11.66, y0 - .25, y0 - .19, -13.3, -12.1, pipeBlue); });

  /* ---------- Papan nama ruangan ---------- */
  const signs = [], plates = new Map();
  function plate(id) { // satu tekstur per ruangan, dipakai semua papannya
    if (plates.has(id)) return plates.get(id);
    const name = ROOMS.find(r => r.id === id)?.name ?? id, cv = document.createElement('canvas'), g = cv.getContext('2d');
    const font = '600 60px Archivo, system-ui, sans-serif';
    g.font = font; cv.width = Math.ceil(g.measureText(name).width * 1.08) + 72; cv.height = 104;
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const draw = () => { g.fillStyle = '#1d4d40'; g.fillRect(0, 0, cv.width, cv.height); g.strokeStyle = '#e9dcb8'; g.lineWidth = 4; g.strokeRect(7, 7, cv.width - 14, cv.height - 14); g.fillStyle = '#ffffff'; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, cv.width / 2, cv.height / 2 + 4); t.needsUpdate = true; };
    draw(); document.fonts?.load(font, name).then(draw, () => {});
    const p = { ratio: cv.width / cv.height, m: new THREE.MeshStandardMaterial({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .35, roughness: .7 }) };
    plates.set(id, p); return p;
  }
  function sign(id, x, y, z, ry, h) {
    const { ratio, m } = plate(id), mesh = new THREE.Mesh(new THREE.BoxGeometry(h * ratio, h, .03), [c.frame, c.frame, c.frame, c.frame, m, m]);
    mesh.position.set(x, y, z); mesh.rotation.y = ry; const at = ROOMS.find(r => r.id === id); signs.push([`f${at.floor}${at.phase ?? 'd'}`, mesh]);
  }
  for (const s of WALL_SIGNS) sign(...s);
  for (const [f, p] of [[3, 'd'], [4, 'k'], [5, 'l']]) for (let i = 0; i < 4; i++) { const { ratio, m } = plate(i < 2 ? 'Pria' : 'Wanita'), b = new THREE.Mesh(new THREE.BoxGeometry(.18 * ratio, .18, .02), [c.frame, c.frame, c.frame, c.frame, m, m]); b.position.set(3.45 + i * 1.2, LEVEL[f].y + 1.65, -1.765); signs.push(['f' + f + p, b]); } // tanda di pintu bilik toilet bersama
  // Petunjuk arah di koridor
  for (const [f, text, x, y, z, ry] of [[2, '← Toilet pria lewat balkon belakang', 1.415, 6.05, 3.6, -RIGHT], [2, '← Toilet pria  |  Ruang dosen →', 0, 6.95, 9.33, BACK], [2, '← Ruang dosen  |  Toilet pria →', 0, 6.95, -9.53, 0], [2, 'Ruang dosen lewat balkon belakang →', -1.415, 6.05, 3.6, RIGHT]]) { const { ratio, m } = plate(text), b = new THREE.Mesh(new THREE.BoxGeometry(.2 * ratio, .2, .03), [c.frame, c.frame, c.frame, c.frame, m, m]); b.position.set(x, y, z); b.rotation.y = ry; signs.push([`f${f}d`, b]); }
  for (const [text, h, x, y, z, ry] of [['Meja pustakawan', .26, -3.46, 2.85, 9, -RIGHT], ['Diawasi CCTV', .2, -11.35, 2.85, .85, RIGHT], ['Loker tas', .2, -3.33, 2.62, 5.35, RIGHT]]) { const { ratio, m } = plate(text), b = new THREE.Mesh(new THREE.BoxGeometry(h * ratio, h, .03), [c.frame, c.frame, c.frame, c.frame, m, m]); b.position.set(x, y, z); b.rotation.y = ry; signs.push(['f1d', b]); }
  { const { ratio, m } = plate('Area fokus'), b = new THREE.Mesh(new THREE.BoxGeometry(.3 * ratio, .3, .03), [c.frame, c.frame, c.frame, c.frame, m, m]); b.position.set(-6.7, 2.75, -9.51); signs.push(['f1d', b]); }
  for (const [text, y, z, h] of [['Layanan mahasiswa', 2.92, 9.72, .3], ['Layanan cepat', 2.45, 8.65, .16], ['Konsultasi', 2.45, 10.35, .16]]) { const { ratio, m } = plate(text), b = new THREE.Mesh(new THREE.BoxGeometry(h * ratio, h, .03), [c.frame, c.frame, c.frame, c.frame, m, m]); b.position.set(-3.22, y, z); b.rotation.y = RIGHT; signs.push(['f1d', b]); }
  for (const [id, f, x, z, ry, flip = 1] of DOOR_SIGNS) { // flip -1: papan di sisi pintu yang lain
    const h = .25, shift = DOOR + .14 + h * plate(id).ratio / 2, side = ry !== 0; // geser dari tengah pintu ke tembok sebelahnya
    sign(id, x + (side ? 0 : shift), LEVEL[f].y + 1.65, z + (side ? shift * flip : 0), ry, h);
  }

  /* ---------- Halaman depan, jalur mobil, parkir samping (meter sebenarnya) ---------- */
  const road = { drive: M({ color: '#8f9294' }), line: M({ color: '#f4f2ea' }), kerb: M({ color: '#c9c4b8' }), tyre: M({ color: '#1b1c1d' }), paver: M({ color: '#b3a999' }), tint: M({ color: '#1f2a30', roughness: .15, metalness: .3 }) };
  /** Jalur masuk: dari jalan raya, lewat kolong tangga, menyusuri sisi gedung, sampai parkiran belakang. */
  const LANE_IN = [[-6.4, 28.4], [-6.4, 24.5], [-7, 19.6], [-9.5, 15.75], [-12.6, 13.9], [-14.9, 10.7], [-15.4, 6], [-15.4, 0], [-15.4, -18], [-14.2, -23.4], [-9, -25], [2, -25], [7.6, -25.8], [10.4, -29], [10.5, -45.5]];
  const LANE_OUT = [[-7, 21], [-4.4, 19.4], [0, 19.3], [5.5, 19.4], [9.3, 21], [9.95, 24.5], [10.1, 28.4]];
  const curve = pts => new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
  function strip(crv, w, y, m, t0 = 0, t1 = 1, off = 0) { // pita jalan mengikuti kurva
    const N = Math.max(2, Math.ceil(80 * (t1 - t0))), pos = [], edge = t => { const p = crv.getPointAt(t), g = crv.getTangentAt(t); return [-1, 1].map(s => [p.x - g.z * (off + s * w / 2), y, p.z + g.x * (off + s * w / 2)]); };
    for (let i = 0; i < N; i++) { const [a, b] = edge(t0 + (t1 - t0) * i / N), [e, f] = edge(t0 + (t1 - t0) * (i + 1) / N); pos.push(...a, ...b, ...f, ...a, ...f, ...e); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); add(g, m);
  }
  function arrow(crv, t) {
    const p = crv.getPointAt(t), g = crv.getTangentAt(t), s = new THREE.Shape([[-.12, -1], [.12, -1], [.12, .2], [.4, .2], [0, 1], [-.4, .2], [-.12, .2]].map(q => new THREE.Vector2(...q)));
    const a = new THREE.ShapeGeometry(s); a.rotateX(-Math.PI / 2); add(a, road.line, T(p.x, .06, p.z, Math.atan2(-g.x, -g.z)));
  }
  const paints = ['#b3261e', '#f1f1ee', '#2d4f73', '#c9ccce', '#3a3d40'].map(color => M({ color, roughness: .3, metalness: .25 }));
  /** Mobil keluarga 4.3 x 1.8 m; ry = 0 berarti moncong menghadap +x. */
  function car(x, z, ry, paint) {
    const lx = Math.abs(Math.cos(ry)) * 2.15 + Math.abs(Math.sin(ry)) * .9, lz = Math.abs(Math.sin(ry)) * 2.15 + Math.abs(Math.cos(ry)) * .9; block(1, x - lx, x + lx, z - lz, z + lz);
    const place = new THREE.Matrix4().multiplyMatrices(T(x, .05, z, ry), T(0, 0, 0)), side = (pts, w, m) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), { depth: w, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 1 }); g.translate(0, 0, -w / 2); add(g, m, place); };
    side([[-2.1, .32], [2.1, .32], [2.12, .72], [1.95, .86], [1.15, .98], [-1.95, 1.05], [-2.12, .8]], 1.68, paint);
    side([[-1.95, 1.04], [1.05, .98], [.35, 1.55], [-1.55, 1.6]], 1.42, road.tint); side([[-1.5, 1.6], [.3, 1.56], [.2, 1.64], [-1.4, 1.68]], 1.36, paint);
    for (const a of [-1.35, 1.35]) for (const s of [-1, 1]) for (const [r, w, m] of [[.33, .2, road.tyre], [.18, .22, c.steel]]) { const g = new THREE.CylinderGeometry(r, r, w, 18); g.rotateX(Math.PI / 2); g.translate(a, .33, s * .82); add(g, m, place); }
    for (const s of [-1, 1]) { const l = new THREE.BoxGeometry(.06, .14, .36); l.translate(2.15, .7, s * .6); add(l, c.lamp, place); const r = new THREE.BoxGeometry(.06, .14, .3); r.translate(-2.16, .82, s * .62); add(r, c.books[0], place); }
  }
  /** Motor bebek 1.9 m; ry = 0 berarti menghadap +x. */
  function motor(x, z, ry, paint) {
    const lx = Math.abs(Math.cos(ry)) * .6 + .3, lz = Math.abs(Math.sin(ry)) * .6 + .3; block(1, x - lx, x + lx, z - lz, z + lz);
    const place = T(x, .02, z, ry), put = (g, m, a, y, w = 0) => { g.translate(a, y, w); add(g, m, place); };
    for (const a of [-.62, .62]) { const g = new THREE.CylinderGeometry(.27, .27, .1, 16); g.rotateX(Math.PI / 2); put(g, road.tyre, a, .27); }
    const slab = (w, h, dp, rot, m, a, y) => { const g = new THREE.BoxGeometry(w, h, dp); g.rotateZ(rot); put(g, m, a, y); };
    slab(.75, .24, .24, .12, paint, -.42, .58); slab(.7, .09, .25, .04, c.dark, -.36, .75); slab(.5, .14, .2, 0, c.dark, .05, .38);
    slab(.12, .7, .3, .32, paint, .42, .68); slab(.08, .62, .06, .38, c.steel, .55, .5); slab(.05, .05, .64, 0, c.dark, .33, 1.03); slab(.1, .16, .2, 0, c.lamp, .44, .93); slab(.05, .09, .16, 0, c.books[0], -.82, .64);
  }
  /** Tembok keliling 2.1 m dengan pilar tiap ± 3 m dan lis di atasnya. */
  function rampart(pts) {
    const pillar = (x, z, r) => { add(new THREE.BoxGeometry(.38, 2.75, .38), c.wall, T(x, 1.075, z, r)); add(new THREE.BoxGeometry(.5, .1, .5), c.accent, T(x, 2.5, z, r)); };
    for (let i = 0; i < pts.length - 1; i++) {
      const [p, q] = [pts[i], pts[i + 1]], L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(L / 3)), r = -Math.atan2(q[1] - p[1], q[0] - p[0]);
      bar(p, q, -.3, 2.1, .16, c.wall); bar(p, q, -.3, .45, .24, road.kerb); bar(p, q, 2.1, 2.2, .3, c.accent);
      for (let k = 0; k < n; k++) pillar(p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n, r);
    }
    pillar(...pts.at(-1), 0);
  }
  function rods(x0, x1, y0, y1, z) { // jeruji besi berujung lancip
    const n = Math.max(1, Math.round((x1 - x0) / .15));
    for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; box(x - .013, x + .013, y0, y1, z - .013, z + .013, c.frame); add(new THREE.ConeGeometry(.032, .12, 4), c.frame, T(x, y1 + .06, z)); }
    for (const y of [y0 + .1, y1 - .18]) box(x0, x1, y, y + .045, z - .022, z + .022, c.frame);
  }
  function ironFence(x0, x1, z) {
    box(x0, x1, 0, .55, z - .1, z + .1, c.wall); box(x0, x1, .55, .61, z - .15, z + .15, c.accent); rods(x0, x1, .61, 1.8, z);
    const n = Math.max(1, Math.round((x1 - x0) / 2.6)); for (let i = 1; i < n; i++) { const x = x0 + (x1 - x0) * i / n; box(x - .16, x + .16, 0, 1.95, z - .16, z + .16, c.wall); box(x - .21, x + .21, 1.95, 2.03, z - .21, z + .21, c.accent); }
  }
  function ironGate(x0, x1, z) {
    rods(x0, x1, .12, 1.85, z); for (const x of [x0, x1]) box(x - .03, x + .03, .08, 1.9, z - .03, z + .03, c.frame);
    for (const x of [x0 + .4, x1 - .4]) { const g = new THREE.CylinderGeometry(.07, .07, .05, 12); g.rotateX(Math.PI / 2); add(g, c.steel, T(x, .09, z)); }
  }
  const LAWNS = [[-4.1, -1.4, 21.7, 22.5], [-4.1, -1.4, 24.3, 25.1], [1.4, 8.1, 21.7, 27], [10.6, 11.75, 17.6, 18.7], [-6.9, -5.9, 14.3, 15.6]];
  const lampPost = (x, z) => { block(1, x - .06, x + .06, z - .06, z + .06); cyl(x, 0, 2.7, z, .06, .04, c.dark, 8); add(new THREE.SphereGeometry(.17, 14, 10), c.lamp, T(x, 2.82, z)); };
  /* ---------- Food court warga di plaza belakang ---------- */
  const during = (l, p, fn) => at(l, p, () => raw(fn)); // p: 'o' = food court buka, 'x' = tutup
  const hang = (text, x, y, z, h, ry, group = 'sited') => { const { ratio, m } = plate(text), b = new THREE.Mesh(new THREE.BoxGeometry(h * ratio, h, .04), [c.frame, c.frame, c.frame, c.frame, m, m]); b.position.set(x, y, z); b.rotation.y = ry; signs.push([group, b]); };
  hang('Teras tenang', -6.1, 10.85, -13.3, .24, RIGHT, 'f3t');
  hang('Pantry', -5.92, 6.3, -20.71, .24, 0, 'f2d');
  const COURT_TABLES = [[1.95, -17.7], [3.9, -17.7], [1.95, -15.2], [3.9, -15.2], [7, -17.7], [8.8, -17.7], [6.95, -15.2], [.05, -15.2]];
  /** Gerobak angkringan [x, z, nama, bangku?]; penjual di sisi -z, pembeli di sisi +z. */
  const STALLS = [...['Mie Ayam', 'Seblak', 'Nasi Kucing', 'Nasi Liwet', 'Baso Aci'].map((n, i) => [-3.45 + i * 1.8, -20.85, n, true]), ...['Soto & Sate', 'Es Goyobod', 'Gorengan'].map((n, i) => [7.5 + i * 2, -20.85, n, true]), [-1.65, -17.5, 'Cilok & Cimol', false], [.2, -17.5, 'Rujak Buah', false]];
  const TENT = { w: .86, back: -1.2, ridge: -.1, front: 1.25, low: 2, top: 2.6, eave: 2.12 };
  /** Pilihan pemakai lain (food court Gedung 2): fase saat buka / tutup dan cara mendaftarkan tempat duduk. */
  const WARGA = { open: 'o', shut: 'x', sit: (...s) => seats.push(s) };
  /** Dua gerobak di samping gapura belakang. Fase 'j' = badannya, 'g' / 'h' = buka / tutup; kelompoknya digeser building.js saat ada lahan dome. */
  const GESER = [3, 4], LAPAK = { open: 'g', shut: 'h', sit: (...s) => { s[8] = true; seats.push(s); } };
  function cart(x, z, name, bench, i, { open, shut, sit } = WARGA) {
    const cloth = [c.fabric, c.books[1], c.books[2]][i % 3];
    // Badan gerobak, meja saji, roda, dan penyangga
    box(x - .7, x + .7, .48, .95, z - .32, z + .32, c.oak); box(x - .7, x + .7, .6, .9, z + .32, z + .335, cloth); box(x - .78, x + .78, .95, .99, z - .38, z + .42, c.oak); block(1, x - .8, x + .8, z - .4, z + .44);
    for (const b of [-.37, .37]) { add(new THREE.TorusGeometry(.26, .028, 8, 22), c.dark, T(x - .32, .29, z + b)); for (let k = 0; k < 3; k++) { const q = new THREE.BoxGeometry(.5, .02, .02); q.rotateZ(k * Math.PI / 3); add(q, c.steel, T(x - .32, .29, z + b)); } } box(x + .5, x + .56, .02, .48, z - .28, z + .28, c.oak);
    during('site', open, () => {
      // Buka: etalase, tiga ceret di anglo, bungkusan nasi, lampu gantung, tiang bambu
      box(x - .66, x - .02, .99, 1.38, z - .08, z + .3, c.pane); box(x - .68, x, 1.38, 1.41, z - .1, z + .32, c.oak); for (let k = 0; k < 6; k++) add(new THREE.IcosahedronGeometry(.055, 0), c.books[[2, 0, 3][(k + i) % 3]], T(x - .56 + (k % 3) * .2, 1.05, z + (k >> 1) * .1));
      box(x + .08, x + .7, .99, 1.07, z - .3, z - .04, c.dark); for (const k of [.2, .4, .6]) { cyl(x + k, 1.07, 1.24, z - .17, .085, .06, c.steel, 14); cyl(x + k, 1.24, 1.28, z - .17, .02, .02, c.dark, 8); }
      for (let k = 0; k < 6; k++) box(x + .1 + (k % 3) * .2, x + .24 + (k % 3) * .2, .99, 1.05, z + .06 + (k > 2 ? .17 : 0), z + .18 + (k > 2 ? .17 : 0), k % 2 ? c.path : c.board);
      cyl(x, 1.95, TENT.top - .05, z - .1, .008, .008, c.dark, 6); add(new THREE.SphereGeometry(.07, 12, 10), c.lamp, T(x, 1.9, z - .1));
      for (const a of [-TENT.w, TENT.w]) for (const [b, y] of [[TENT.back + .05, TENT.low], [TENT.front - .05, TENT.eave]]) cyl(x + a, 0, y, z + b, .025, .025, c.path, 8);
    });
    during('site', shut, () => {
      // Tutup: meja gerobak kosong, terpal digulung dan diikat bersama tiang bambunya
      const lay = (r, y, b, L, m) => { const g = new THREE.CylinderGeometry(r, r, L, 12); g.rotateZ(Math.PI / 2); add(g, m, T(x, y, z + b)); };
      lay(.11, 1.1, -.12, 1.4, cloth); for (const a of [-.45, .45]) { const g = new THREE.CylinderGeometry(.116, .116, .04, 12); g.rotateZ(Math.PI / 2); add(g, c.dark, T(x + a, 1.1, z - .12)); } for (const b of [.1, .16, .22, .28]) lay(.025, 1.016, b, 1.55, c.path);
    });
    hang(name, x, TENT.eave - .1, z + TENT.front + .02, .24, 0, `site${open}`);
    if (bench) { box(x - .72, x + .72, .4, .45, z + .74, z + 1, c.oak); for (const a of [-.62, .62]) box(x + a - .03, x + a + .03, .02, .4, z + .78, z + .96, c.oak); block(1, x - .72, x + .72, z + .74, z + 1); for (const a of [-.48, 0, .48]) sit(1, x + a, z + .87, 3, .02); }
    sit(1, x + .2, z - .68, 2, .02, false, true, true); // penjual
  }
  /** Meja panjang dengan enam kursi. */
  function longTable(x, z, { open, sit } = WARGA) {
    box(x - .33, x + .33, .72, .77, z - .85, z + .85, c.oak); for (const o of [-.65, .65]) { box(x - .04, x + .04, .02, .72, z + o - .04, z + o + .04, c.dark); box(x - .28, x + .28, .02, .06, z + o - .04, z + o + .04, c.dark); } block(1, x - .35, x + .35, z - .86, z + .86);
    for (const o of [-.58, 0, .58]) for (const e of [-1, 1]) { cyl(x + e * .56, .02, .46, z + o, .15, .17, e > 0 ? c.fabric : c.fabric2, 12); sit(1, x + e * .56, z + o, e > 0 ? 1 : 0, .02); }
    during('site', open, () => { for (const o of [-.3, .3]) { cyl(x, .77, .8, z + o, .1, .12, c.board, 14); cyl(x + .15, .77, .88, z + o + .12, .03, .035, c.pane, 10); } });
  }
  function foodCourt() {
    STALLS.forEach(([x, z, name, bench], i) => GESER.includes(i) ? during('site', 'j', () => cart(x, z, name, bench, i, LAPAK)) : cart(x, z, name, bench, i));
    // Pagar tanaman rendah memisahkan pedagang dari jalur mobil
    const pagar = (a, b, acak) => { box(a, b, 0, .45, -22.5, -22.25, c.wall); for (let x = a + .13; x < b; x += .25) add(new THREE.IcosahedronGeometry(.18 + acak() * .04, 0), acak() < .5 ? c.hedge : mat.leaf, T(x, .58, -22.37)); block(1, a, b, -22.5, -22.25); };
    /** Gapura belakang dan penyeberangannya, berpusat di x. */
    const gapura = (x, p) => {
      box(x - .95, x + .95, 2.6, 2.75, -22.42, -22.32, c.frame); for (const e of [x - .9, x + .9]) { cyl(e, 0, 2.6, -22.37, .045, .045, c.frame, 12); block(1, e - .05, e + .05, -22.42, -22.32); }
      hang('Food court warga', x, 2.42, -22.44, .3, BACK, 'site' + p); for (let e = x - 1; e < x + 1.1; e += .5) box(e - .14, e + .14, .04, .06, -27.7, -22.6, road.line);
    };
    // Sebelum ada lahan dome penyeberangannya menuju parkiran belakang; sesudahnya lurus ke jalan kaki dome
    let acak = 7; const tetap = () => (acak = acak * 16807 % 2147483647) / 2147483647;
    during('site', 'a', () => { pagar(-4.4, 4.6, rnd); pagar(6.6, 12.9, rnd); gapura(5.6, 'a'); lampPost(3.45, -28.3); box(.6, 1.9, .022, .036, -25.06, -24.94, road.line); });
    during('site', 's', () => { const x = GAPURA_DOME; pagar(-4.4, x - 1, tetap); pagar(x + 1, 12.9, tetap); gapura(x, 's'); lampPost(3.2, -30.4); box(3.4, 8.1, -.1, .03, -28.68, -27.8, c.path); box(.6, 3.4, -.1, .03, -27.96, -27.7, c.path); });
    // Meja panjang: enam kursi per meja
    for (const [x, z] of COURT_TABLES) longTable(x, z);
    // Papan nama: gapura ramping di tengah lorong dan di atas jalan ke parkiran
    for (const x of [4.66, 6.54]) { cyl(x, 0, 2.75, -16.45, .045, .045, c.frame, 12); cyl(x, 0, .08, -16.45, .11, .11, c.wall, 12); block(1, x - .06, x + .06, -16.51, -16.39); }
    box(4.62, 6.58, 2.7, 2.78, -16.49, -16.41, c.frame);
    hang('Food court warga', 5.6, 2.5, -16.42, .3, 0); hang('Buka 08.00 - 21.00', 5.6, 2.25, -16.42, .16, 0);
    // Wastafel cuci tangan di belakang kotak panel, tempat cuci piring bersama, dan tempat sampah terpilah
    box(7.75, 8.75, .02, 1.75, -14.78, -14.72, c.board); box(7.75, 8.75, .6, .85, -15.1, -14.78, c.board); block(1, 7.7, 8.8, -15.1, -14.7); for (const x of [8, 8.5]) { cyl(x, .851, .856, -14.95, .12, .12, c.steel, 16); box(x - .015, x + .015, 1.02, 1.05, -14.92, -14.78, c.steel); } box(7.85, 8.65, 1.15, 1.65, -14.79, -14.78, c.screen);
    box(12.15, 12.75, .02, .9, -18.45, -17.45, c.steel); for (const z of [-18.2, -17.7]) box(12.25, 12.65, .9, .91, z - .18, z + .18, c.dark); block(1, 12.1, 12.8, -18.45, -17.45);
    for (const [i, m] of [c.accent, c.books[2], c.books[1]].entries()) { box(10.95 + i * .38, 11.27 + i * .38, .02, .8, -18.2, -17.85, m); box(10.93 + i * .38, 11.29 + i * .38, .8, .85, -18.22, -17.83, c.dark); } block(1, 10.93, 12.05, -18.22, -17.83);
  }
  /* ---------- Gudang kampus di petak mobil pertama ---------- */
  function gudang() {
    const [a, b, p, q] = [3.6, 7.7, -32.15, -28.7], H = 2.75, seg = (x0, x1, z0, z1, y0 = 0, y1 = H) => { box(x0, x1, y0, y1, z0, z1, c.wall); if (y0 < 1) block(1, x0, x1, z0, z1); };
    box(a, b, 0, .05, p, q, c.path); seg(a, a + .12, p, q); seg(a, b, p, p + .12); // dinding pagar & dinding ke petak sebelah
    seg(a, 4.6, q - .12, q); seg(5.6, b, q - .12, q); seg(4.6, 5.6, q - .12, q, 2.15); for (const x of [4.6, 5.6]) box(x - .03, x + .03, 0, 2.18, q - .13, q + .02, c.frame); box(4.6, 5.6, 2.13, 2.19, q - .13, q + .02, c.frame);
    seg(b - .12, b, p, -31.7); seg(b - .12, b, -29.4, q); seg(b - .12, b, -31.7, -29.4, 2.4); // rolling door ke jalur mobil
    box(b - .09, b - .04, .03, 2.4, -31.7, -29.4, c.steel); for (let y = .15; y < 2.4; y += .15) box(b - .1, b - .02, y, y + .02, -31.7, -29.4, c.frame); block(1, b - .12, b, -31.7, -29.4);
    const rack = (x0, x1, z0, z1) => { const X = x1 - x0 > z1 - z0, [s, e] = X ? [x0, x1] : [z0, z1]; block(1, x0, x1, z0, z1);
      for (const x of [x0 + .02, x1 - .02]) for (const z of [z0 + .02, z1 - .02]) box(x - .02, x + .02, .05, 2.45, z - .02, z + .02, c.steel);
      for (let y = .2; y < 2.1; y += .55) { box(x0, x1, y, y + .04, z0, z1, c.steel); for (let k = s + .06; k < e - .45; k += .56) { const h = y + .22 + rnd() * .2, m = [c.oak, c.accent, c.board, c.path][Math.floor(rnd() * 4)]; X ? box(k, k + .48, y + .04, h, z0 + .05, z1 - .05, m) : box(x0 + .05, x1 - .05, y + .04, h, k, k + .48, m); } } };
    rack(a + .14, a + .62, -31.5, -29); rack(a + .7, 7.3, p + .14, p + .6);
    for (let i = 0; i < 6; i++) { box(6.1, 6.55, .45 + i * .09, .5 + i * .09, -29.35, -28.9, c.fabric2); } for (const x of [6.12, 6.53]) for (const z of [-29.33, -28.92]) box(x - .02, x + .02, .05, .45, z - .02, z + .02, c.dark); block(1, 6.08, 6.57, -29.37, -28.88); // kursi cadangan ditumpuk
    box(5.4, 6.2, 2.6, 2.64, -30.7, -30.4, c.lamp); hang('Gudang', 5.1, 2.42, q + .03, .22, 0);
  }
  inside('c1', () => box(3.4, 7.95, 2.75, 2.86, -32.3, -28.45, c.accent));
  /** Lemari alat kebersihan harian di sudut toilet tiap lantai. */
  for (const [f, on] of [[1, 'd'], [2, 'd'], [3, 'd'], [4, 'k'], [5, 'l']]) at('f' + f, on, () => raw(() => {
    const y = f === 1 ? .45 : LEVEL[f].y, [a, b, p, q] = [2.1, 3, -1.1, -.68]; box(a, b, y, y + 1.9, p, q, c.accent); box((a + b) / 2 - .008, (a + b) / 2 + .008, y + .08, y + 1.85, p - .006, p, c.dark); for (const x of [2.48, 2.62]) box(x - .012, x + .012, y + .9, y + 1.1, p - .03, p, c.steel);
    const { ratio, m } = plate('Alat kebersihan'), h = .8 / ratio, o = new THREE.Mesh(new THREE.BoxGeometry(.8, h, .02), [c.frame, c.frame, c.frame, c.frame, m, m]); o.position.set(2.55, y + 1.6, p - .012); o.rotation.y = BACK; signs.push(['f' + f + on, o]); block(f, a, b, p, q);
  }));
  // Terpal tenda ikut lapisan plafon, supaya denah lantai 1 tetap memperlihatkan isinya
  const tent = (x, z, i) => {
    const m = [c.fabric, c.books[1], c.books[2]][i % 3], { w, back, ridge, front, low, top, eave } = TENT;
    for (const [z0, y0, z1, y1] of [[back, low, ridge, top], [ridge, top, front, eave]]) { const L = Math.hypot(z1 - z0, y1 - y0), g = new THREE.BoxGeometry(w * 2 + .04, .02, L + .02); g.rotateX(-Math.atan2(y1 - y0, z1 - z0)); add(g, m, T(x, (y0 + y1) / 2, z + (z0 + z1) / 2)); }
    box(x - w, x + w, low - .5, low, z + back - .01, z + back + .01, m); // terpal belakang menjuntai
  };
  during('c1', 'o', () => STALLS.forEach(([x, z], i) => GESER.includes(i) || tent(x, z, i))); during('c1', 'g', () => GESER.forEach(i => tent(STALLS[i][0], STALLS[i][1], i)));

  inside('site', () => {
    const lin = curve(LANE_IN), lout = curve(LANE_OUT);
    strip(lin, 3.9, .03, road.drive, 0, .3); strip(lout, 3.7, .035, road.drive);
    const near = (x, z) => { let best = 0, d = 1e9; for (let t = 0; t <= 1; t += .002) { const p = lin.getPointAt(t), e = Math.hypot(p.x - x, p.z - z); if (e < d) { d = e; best = t; } } return best; };
    for (const [x, z] of [[-6.4, 26.5]]) arrow(lin, near(x, z)); for (const t of [.36, .9]) arrow(lout, t);
    // Marka dua arah, lajur kiri; ry 0 = ke belakang (-z), kepala = ujung panah yang digambar
    const mark = (x, z, ry) => { const g = new THREE.ShapeGeometry(new THREE.Shape(([[-.12, -1], [.12, -1], [.12, .2], [.4, .2], [0, 1], [-.4, .2], [-.12, .2]]).map(q => new THREE.Vector2(...q)))); g.rotateX(-Math.PI / 2); add(g, road.line, T(x, .06, z, ry)); };
    during('site', '0', () => { for (const z of [3, -6, -16]) { mark(-16.75, z, 0); mark(-13.95, z, Math.PI); } });
    for (const x of [-7.5, -1.6]) { mark(x, -26.3, -Math.PI / 2); mark(x, -23.7, Math.PI / 2); }
    for (const z of [-34, -42]) { mark(9.5, z, 0); mark(11.8, z, Math.PI); }
    mark(-9.75, 15.6, -2.2); mark(-5.4, 18.75, -1.75); // kolong tangga satu arah: hanya keluar
    cyl(-6.55, 0, 2.3, 14.9, .035, .035, c.steel, 10); hang('Dilarang masuk', -6.55, 2.3, 14.96, .2, .5);
    box(-12.4, -9.1, 0, .03, 21, 27.4, c.path); // jalan setapak ke kaki tangga
    // Jalur samping 6 m, memutar di belakang sayap, lalu masuk ke tanah belakang
    flatPoly(LOT, .012, c.lawn);
    box(-18.2, -12.4, -.1, .022, -27.8, 10.8, road.drive); box(-12.4, 13.2, -.1, .022, -27.8, -22.2, road.drive); box(8.1, 13.2, -.1, .022, -53.2, -27.8, road.drive);
    during('site', '0', () => { for (let z = 10; z > -20; z -= 2.6) box(-15.36, -15.24, .022, .036, z - 1.3, z, road.line); }); for (let z = -31.5; z > -45; z -= 2.6) box(10.59, 10.71, .024, .04, z - 1.3, z, road.line); for (let x = -12.4; x < 0; x += 2.6) box(x, x + 1.3, .022, .036, -25.06, -24.94, road.line);
    // Parkir mobil: 5 petak kiri (petak pertama jadi gudang), 7 petak kanan
    const bay = (x0, x1, z, n, full, face, p0) => {
      box(x0, x1, -.1, .024, z - n * 2.6, z, road.drive);
      for (let i = 0; i <= n; i++) box(x0, x1, .024, .038, z - i * 2.6 - .05, z - i * 2.6 + .05, road.line);
      for (let i = 0; i < n; i++) { const kx = face > 0 ? x0 + .3 : x1 - .5; box(kx, kx + .2, .02, .15, z - i * 2.6 - 2.1, z - i * 2.6 - .5, road.kerb); if (full.includes(i)) car((x0 + x1) / 2, z - (i + .5) * 2.6, (i + p0) % 2 ? 0 : Math.PI, paints[(i * 2 + p0) % 5]); }
    };
    bay(3.5, 8.1, -32.2, 5, [0, 2, 3], 1, 1); gudang(); bay(13.2, 17.8, -27.8, 7, [0, 2, 3, 5, 6], -1, 1);
    // Parkir motor beratap: dua baris berhadapan dengan lorong di tengah
    box(1.6, 16.2, -.1, .026, -53.2, -46.2, road.paver);
    let k = 0; const slot = (x, z, ry) => { box(x - .42, x - .38, .026, .04, z - 1, z + 1, road.line); if (k++ % 5 !== 2) motor(x, z, ry, paints[(k * 3) % 5]); else freeSlots.push([x, z]); };
    for (let x = 2.3; x < 7.9; x += .8) slot(x, -47.3, Math.PI / 2); for (let x = 13.8; x < 16; x += .8) slot(x, -47.3, Math.PI / 2); for (let x = 2.3; x < 15.6; x += .8) slot(x, -52.1, -Math.PI / 2);
    for (const [x0, x1, z] of [[1.7, 7.9, -47.3], [1.7, 15.9, -52.1]]) {
      const s = z < -50 ? -1 : 1, g = new THREE.BoxGeometry(x1 - x0, .07, 2.5); g.rotateX(s * .12); add(g, c.accent, T((x0 + x1) / 2, 2.5, z));
      for (let i = 0; i <= 4; i++) for (const o of [-1.1, 1.1]) cyl(x0 + .15 + (x1 - x0 - .3) * i / 4, 0, 2.5 - s * o * .12, z + o, .05, .05, c.steel, 8);
    }
    for (const [text, x, y, z, ry] of [['Parkir Mobil', 6.75, 2.3, -28.67, 0], ['Parkir Motor', 4.8, 2.2, -45.95, 0]]) {
      const { ratio, m } = plate(text), b = new THREE.Mesh(new THREE.BoxGeometry(.36 * ratio, .36, .04), [c.frame, c.frame, c.frame, c.frame, m, m]); b.position.set(x, y, z); b.rotation.y = ry; signs.push(['sited', b]);
      for (const s of [-.45, .45]) cyl(x + s, 0, y - .1, z - .04, .03, .03, c.steel, 8);
    }
    // Plaza belakang: meja payung dan kios kantin
    flatPoly([[-4.4, -11.8], [12, -11.8], [13.2, -19.7], [14.6, -22.2], [-4.4, -22.2]], .02, c.path);
    // Dua pohon di pinggir teras belakang, tajuknya kecil supaya tidak menyentuh balkon
    for (const x of [4.15, 7.5]) { box(x - .4, x + .4, 0, .3, -13.1, -12.35, c.wall); box(x - .34, x + .34, .3, .32, -13.04, -12.41, mat.soil); block(1, x - .4, x + .4, -13.1, -12.35); tree(x, -12.8, 2.5, .78, mat.leaf); }
    foodCourt(); for (const [x, z] of [[2.92, -16.45], [7.9, -16.35], [-.9, -14.3]]) lampPost(x, z);
    // Palang parkir: mesin di sisi kanan jalur, tepat di sisi sopir (setir kanan)
    for (const [k, text] of [['in', 'Tap KTM / Ambil tiket'], ['out', 'Tap KTM / Bayar tamu']]) {
      const { x, z, yaw, long, tap: [a, b], face } = GATE[k], put = (px, pz, ry, w, y0, y1, d, m, f = 0) => add(new THREE.BoxGeometry(w, y1 - y0, d).translate(0, (y0 + y1) / 2, f), m, T(px, 0, pz, ry));
      put(x, z, yaw, .3, 0, 1.12, .3, c.accent); put(x, z, yaw, .34, 1.12, 1.16, .34, c.frame); block(1, x - .17, x + .17, z - .17, z + .17);
      put(a, b, face, .34, 0, 1.45, .3, c.frame); put(a, b, face, .24, 1.12, 1.36, .015, c.screen, .158); put(a, b, face, .18, .92, 1.06, .015, c.lamp, .158); put(a, b, face, .2, .74, .78, .015, c.board, .158); block(1, a - .17, a + .17, b - .17, b + .17);
      const ex = x + Math.sin(yaw) * long, ez = z + Math.cos(yaw) * long; put(ex, ez, yaw, .1, 0, .98, .1, c.steel); block(1, ex - .06, ex + .06, ez - .06, ez + .06); // tiang penyangga ujung palang
      hang(text, a - Math.sin(face) * .1, 1.62, b - Math.cos(face) * .1, .16, face);
    }
    { // Petugas parkir di palang keluar: melayani tamu tanpa KTM atau uang elektronik, di sisi sopir dan di luar aspal
      const yaw = 2.42, put = (x, z, w, y0, y1, d, m) => add(new THREE.BoxGeometry(w, y1 - y0, d).translate(0, (y0 + y1) / 2, 0), m, T(x, 0, z, yaw));
      put(-10.12, 18.4, .42, 0, .95, .36, c.wall); put(-10.12, 18.4, .5, .95, 1, .44, c.oak); put(-10.16, 18.44, .2, 1, 1.12, .14, c.dark); block(1, -10.36, -9.88, 18.16, 18.64);
      cyl(-10.42, 0, 2.4, 18.62, .035, .035, c.steel, 10); put(-10.4, 18.05, 1.5, 2.4, 2.46, 1.15, c.accent); put(-10.4, 18.05, .5, 2.37, 2.4, .2, c.lamp);
      // Kursi tinggi bersandaran, supaya petugas duduk sejajar jendela mobil
      cyl(-10.6, 0, .58, 17.95, .035, .035, c.steel, 10); cyl(-10.6, 0, .04, 17.95, .22, .22, c.dark, 18); cyl(-10.6, .2, .23, 17.95, .17, .17, c.steel, 18); put(-10.6, 17.95, .42, .58, .64, .42, c.fabric2); put(-10.73, 18.11, .4, .72, 1.12, .05, c.fabric2); put(-10.73, 18.11, .05, .58, .74, .04, c.steel); block(1, -10.8, -10.4, 17.75, 18.15);
      crowd.push({ x: -10.6, z: 17.95, yaw: 2.42, y: .16, phase: '' });
      hang('Bayar tunai', -10.5, 2.27, 17.15, .18, -2.28);
    }
    // Taman kecil & resapan di ujung parkiran
    for (let i = 0; i < 4; i++) { const x = 3.2 + i * 2.9, b = -56.3 + i * .3; box(x, x + 2.3, 0, .3, b, -54.2, road.kerb); box(x + .08, x + 2.22, .3, .32, b + .08, -54.28, mat.soil); block(1, x, x + 2.3, b, -54.2); for (let a = x + .25; a < x + 2.2; a += .42) for (let z = -54.5; z > b + .2; z -= .45) { add(new THREE.IcosahedronGeometry(.17, 0), (a * 9 + z * 5 | 0) % 2 ? mat.leaf : c.hedge, T(a, .42, z)); if (rnd() < .45) add(new THREE.IcosahedronGeometry(.07, 0), c.books[[0, 2, 4][i % 3]], T(a, .6, z)); } }
    // Undakan dari selasar belakang ke plaza
    box(1.1, 3.6, 0, .3, -12.3, -11.85, c.tile); box(1.1, 3.6, 0, .15, -12.7, -12.3, c.tile);
    // Penghalang jalan kaki: dinding luar gedung & sayap, pot, pagar tanaman, bangku, kios
    for (const b of [[-12, -11.4, -12, 11.7], [11.4, 12, -12, 11.7], [-12.1, -11.8, -21.2, -11.7], [-12.1, -4.6, -21.2, -20.7], [-4.6, -3.7, 15.6, 16.4], [-3, -1.9, 15.85, 16.05], [1.9, 3, 15.85, 16.05],
      [2, 2.44, 23.6, 25.4], [-2.9, -2.7, 24.7, 24.9]]) blockers[1].push(b);
    // Benteng keliling: sisi gang (tanpa pintu), belakang, dan sisi sawah
    rampart([[12.05, 27.72], [12.05, 11.75]]); rampart(YARD.slice(1, 10)); at('site', 'V', () => rampart([[-18.2, PARK.z1], YARD[15]])); // sisa benteng ada di expansion.js karena berbeda antara tahap akademi dan STT; di samping gedung tidak ada benteng: dinding gedung langsung ke gang
    // Pagar besi depan: terputus di gerbang dan pintu pejalan kaki; daun gerbangnya digambar di life.js
    for (const [a, q] of [[-4.35, -1.55], [1.55, 8.4]]) ironFence(a, q, 27.72);
    for (const x of [-1.55, 1.55]) { box(x - .2, x + .2, 0, 2, 27.52, 27.92, c.wall); box(x - .28, x + .28, 2, 2.1, 27.44, 28, c.accent); }
    // Kafe outdoor: rata dengan halaman, dibatasi pot tanaman memanjang; bukaannya di kiri, menghadap tempat turun dari mobil
    {
      const G = .03, { x0: sx, x1: sm, z1: sz, z2: se } = CAFE_STEP;
      box(3.5, 11.95, -.05, G, 11.68, 17.32, road.paver);
      const planter = (x0, x1, z0, z1) => {
        box(x0, x1, G, .5, z0, z1, c.wall); box(x0 - .03, x1 + .03, .5, .56, z0 - .03, z1 + .03, c.accent); block(1, x0, x1, z0, z1);
        const X = x1 - x0 > z1 - z0, L = X ? x1 - x0 : z1 - z0, n = Math.round(L / .24);
        for (let i = 0; i < n; i++) { const k = (i + .5) / n, x = X ? x0 + L * k : (x0 + x1) / 2, z = X ? (z0 + z1) / 2 : z0 + L * k, q = .17 + rnd() * .05; add(new THREE.IcosahedronGeometry(q, 0), i % 2 ? c.hedge : mat.leaf, T(x, .66 + rnd() * .1, z)); if (i % 3 === 0) add(new THREE.IcosahedronGeometry(.07, 0), c.books[[0, 2, 4][(i / 3) % 3]], T(x + (rnd() - .5) * .12, .88, z + (rnd() - .5) * .12)); }
      };
      planter(5.25, 11.93, 16.96, 17.28); planter(11.6, 11.93, 12.15, 16.9); planter(7.3, 11.93, 11.76, 12.1); planter(3.6, 5.7, 11.76, 12.1); planter(3.54, 3.84, 13.3, 15.95);
      // Bordes dan tiga anak tangga dari pintu kafe
      box(sx, sm, 0, .45, 11.55, sz, c.tile); for (let i = 0; i < 3; i++) box(sx, sm, 0, .3375 - i * .1125, sz + i * .3, sz + (i + 1) * .3, c.tile);
      const rail = (a, b, y0, y1) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / .8)); for (let i = 0; i <= n; i++) { const k = i / n, y = y0 + (y1 - y0) * k; cyl(a[0] + (b[0] - a[0]) * k, y, y + .9, a[1] + (b[1] - a[1]) * k, .02, .02, c.steel, 8); } for (const h of [.5, .9]) { const g = new THREE.BoxGeometry(Math.hypot(L, y1 - y0), .045, .045); g.rotateZ(Math.atan2(y1 - y0, L)); add(g, c.steel, T((a[0] + b[0]) / 2, (y0 + y1) / 2 + h, (a[1] + b[1]) / 2, -Math.atan2(b[1] - a[1], b[0] - a[0]))); } block(1, Math.min(a[0], b[0]) - .03, Math.max(a[0], b[0]) + .03, Math.min(a[1], b[1]) - .03, Math.max(a[1], b[1]) + .03); };
      for (const x of [sx + .04, sm - .04]) { rail([x, 11.75], [x, sz], .45, .45); rail([x, sz], [x, se], .45, .05); } rail([3.42, 13.3], [3.42, 15.3], .45, .45); // tepi teras lobi
      // Ramp kursi roda di kiri tangga depan: halaman -> bordes -> teras lobi
      {
        const { x0, x1, z0, z1, h, edge, front } = RAMP, L = x0 - x1;
        const g = new THREE.ExtrudeGeometry(new THREE.Shape([[x1, 0], [x0 + .02, 0], [x0 + .02, h]].map(p => new THREE.Vector2(...p))), { depth: z1 - z0, bevelEnabled: false }); add(g, c.path, T(0, .005, z0));
        box(x0, edge, 0, .45, z0 - .1, front, c.tile); box(edge, -2.95, 0, .448, z0 - .1, 13.15, c.tile);
        for (const z of [z0 - .04, z1 + .04]) { const k = new THREE.BoxGeometry(Math.hypot(L, h), .16, .08); k.rotateZ(Math.atan2(h, L)); add(k, c.wall, T((x0 + x1) / 2, h / 2 + .06, z)); rail([x0, z], [x1, z], .45, 0); }
        // Pipa pegangan bulat di kedua sisi, lurus 30 cm melewati kaki ramp dan masuk ke bordes, supaya bisa ditarik dengan dua tangan
        const pipe = (xa, ya, xb, yb, z) => { const l = Math.hypot(xb - xa, yb - ya), p = new THREE.CylinderGeometry(.024, .024, l, 10); p.rotateZ(Math.atan2(yb - ya, xb - xa) - Math.PI / 2); add(p, c.accent, T((xa + xb) / 2, (ya + yb) / 2, z)); };
        for (const [z, e] of [[z0 + .03, x0 + .3], [z1 - .03, x0]]) { pipe(x1 - .3, .74, x1, .74, z); pipe(x1, .74, x0, h + .74, z); if (e > x0) pipe(x0, h + .74, e, h + .74, z); cyl(x1 - .3, 0, .765, z, .024, .024, c.accent, 10); block(1, x1 - .33, x1, z - .03, z + .03); for (let i = 0; i <= 4; i++) { const x = x1 + L * i / 4, y = h * i / 4 + .74; box(x - .012, x + .012, y - .012, y + .012, Math.min(z, z < 12.3 ? z0 - .04 : z1 - .03), Math.max(z, z < 12.3 ? z0 + .03 : z1 + .04), c.steel); } }
        for (let x = x1 + .25; x < x0; x += .3) { const k = new THREE.BoxGeometry(.05, .008, z1 - z0 - .1); k.rotateZ(Math.atan2(h, L)); add(k, c.dark, T(x, .009 + h * (x - x1) / L, (z0 + z1) / 2)); } // garis antiselip
        rail([x0 + .04, z1 + .04], [x0 + .04, front - .04], .45, .45); rail([x0 + .04, front - .04], [edge - .02, front - .04], .45, .45); rail([-3.42, front - .04], [-3.42, 15.3], .45, .45);
        const { ratio, m } = plate('Akses kursi roda'), b = new THREE.Mesh(new THREE.BoxGeometry(.24 * ratio, .24, .04), [c.frame, c.frame, c.frame, c.frame, m, m]); b.position.set(-8.7, 1.75, 13.1); signs.push(['sited', b]); cyl(-8.7, 0, 1.65, 13.07, .025, .025, c.steel, 8);
      }
      // Meja payung, kursi, dan pengguna kursi roda. dir: 0 menghadap +x, 1 -x, 2 +z, 3 -z
      const yaw = d => [Math.PI / 2, -Math.PI / 2, 0, Math.PI][d];
      const put = (x, z, d) => (w, h, q, a, y, b, m) => { const t = yaw(d); add(new THREE.BoxGeometry(w, h, q), m, T(x + a * Math.cos(t) + b * Math.sin(t), G + y, z - a * Math.sin(t) + b * Math.cos(t), t)); };
      const outChair = (x, z, d) => { const p = put(x, z, d); p(.42, .04, .42, 0, .44, 0, c.fabric); p(.42, .42, .04, 0, .7, -.2, c.fabric); for (const a of [-.18, .18]) for (const b of [-.18, .18]) p(.03, .43, .03, a, .215, b, c.dark); seats.push([1, x, z, d, G]); };
      const wheelchair = (x, z, d) => {
        const p = put(x, z, d), t = yaw(d); p(.42, .05, .42, 0, .44, 0, c.dark); p(.42, .48, .04, 0, .72, -.21, c.dark); p(.34, .03, .16, 0, .1, .42, c.steel);
        for (const a of [-.27, .27]) { const g = new THREE.TorusGeometry(.29, .022, 8, 24); g.rotateY(Math.PI / 2); add(g, c.dark, T(x + a * Math.cos(t) - .08 * Math.sin(t), G + .31, z - a * Math.sin(t) - .08 * Math.cos(t), t)); p(.02, .02, .54, a, .31, -.08, c.steel); p(.02, .54, .02, a, .31, -.08, c.steel); p(.04, .13, .13, a * .8, .07, .3, c.dark); p(.04, .04, .34, a * .9, .66, -.02, c.steel); p(.03, .03, .12, a * .8, .95, -.27, c.steel); }
        seats.push([1, x, z, d, G, false, true]);
      };
      for (const [x, z] of [[6.2, 15.55], [8.45, 15.55], [10.65, 15.55], [4.85, 13.05], [8.45, 13.05], [10.65, 13.05]]) { // baris belakang tanpa kursi di sisi lorong, supaya lorong 1,2 m tetap lega untuk kursi roda
        cyl(x, G, .06, z, .24, .24, c.dark, 18); cyl(x, G, .76, z, .035, .035, c.dark, 8); cyl(x, .76, .8, z, .42, .42, c.oak, 22); cyl(x, .8, 2.62, z, .022, .022, c.steel, 6); cyl(x, 2.3, 2.66, z, .98, .05, c.fabric, 8); block(1, x - .3, x + .3, z - .3, z + .3);
        if (z > 14 && x < 10) wheelchair(x - .72, z, 0); else outChair(x - .68, z, 0);
        outChair(x + .68, z, 1); outChair(x, z - .68, 2); if (z > 14) outChair(x, z + .68, 3);
      }
      { const { ratio, m } = plate('Turun penumpang'), b = new THREE.Mesh(new THREE.BoxGeometry(.24 * ratio, .24, .04), [c.frame, c.frame, c.frame, c.frame, m, m]); b.position.set(6.3, 1.75, 17.14); signs.push(['sited', b]); for (const o of [-.45, .45]) cyl(6.3 + o, .5, 1.65, 17.12, .025, .025, c.steel, 8); }
    }
    // Pos satpam di antara gerbang mobil dan pintu pejalan kaki
    { const [a, b, p, q] = [-4, -2.15, 25.35, 27.08]; block(1, a, b, p, q); box(a, b, 0, .1, p, q, c.tile); for (const [x0, x1, z0, z1] of [[a, a + .08, p, q], [b - .08, b, p + .8, q], [a, b, p, p + .08], [a, b, q - .08, q]]) { box(x0, x1, .1, 1.05, z0, z1, c.wall); box(x0 + .02, x1 - .02, 1.05, 2.3, z0 + .02, z1 - .02, c.pane); }
      for (const x of [a + .05, b - .05]) for (const z of [p + .05, q - .05]) box(x - .05, x + .05, .1, 2.35, z - .05, z + .05, c.frame); box(a - .3, b + .3, 2.35, 2.5, p - .3, q + .3, c.accent); box(a + .1, a + .6, .8, .85, p + .15, q - .15, c.oak); box(a + .6, a + .65, .85, 1.15, p + .5, p + .95, c.dark);
      box(-3.05, -2.62, .5, .56, 26.1, 26.52, c.fabric2); cyl(-2.83, .1, .5, 26.31, .04, .16, c.dark, 10); seats.push([1, -2.83, 26.31, 1, .1, false, true]); box(-3.4, -2.8, 2.3, 2.34, 26.1, 26.5, c.lamp); }
    // Taman
    box(-1.3, 1.3, 0, .05, 21.3, 28, c.path);
    for (let x = -1.2; x < 1.3; x += .5) box(x - .14, x + .14, .04, .06, 17.6, 21.1, road.line); // penyeberangan ke tangga teras
    // Cabang jalan setapak ke tangga luar, dengan penyeberangan di jalur mobil masuk
    box(-4.5, -1.2, 0, .05, 22.65, 24.15, c.path); box(-9.2, -8.3, 0, .034, 22.65, 24.15, c.path);
    for (let x = -8.1; x < -4.5; x += .5) box(x - .14, x + .14, .04, .06, 22.65, 24.15, road.line);
    { // papan petunjuk kaki tangga, di luar sapuan bus
      const px = -11.7, pz = 25.9;
      const { ratio, m } = plate('Ruang kelas, lantai 2'), r = .55, b = new THREE.Mesh(new THREE.BoxGeometry(.32 * ratio, .32, .04), [c.frame, c.frame, c.frame, c.frame, m, m]); b.position.set(px, 1.75, pz); b.rotation.y = r; signs.push(['sited', b]);
      for (const s of [-.6, .6]) { const x = px + s * Math.cos(r), z = pz - s * Math.sin(r) - .05; cyl(x, 0, 1.65, z, .03, .03, c.steel, 8); block(1, x - .06, x + .06, z - .06, z + .06); }
    }
    for (const [x0, x1, z0, z1] of LAWNS) during('site', 'd', () => { box(x0 - .12, x1 + .12, 0, .14, z0 - .12, z1 + .12, road.kerb); box(x0, x1, .1, .17, z0, z1, c.lawn); });
    box(1.4, 8.1, .1, .7, 26.5, 26.95, c.hedge);
    tree(5.6, 24.6, 2.6, 1.4, mat.leaf); during('site', '0', () => { for (const z of [6, -4, -14, -24]) lampPost(-18, z); }); tree(11.2, 18.1, 2.2, 1, mat.leaf);
    for (const [x0, x1, z] of [[1.7, 7.8, 22.1], [-3.8, -1.7, 22.1], [10.7, 11.6, 18.3], [-6.75, -6.05, 15.25]]) for (let i = 0; i < (x1 - x0) * 5; i++) add(new THREE.IcosahedronGeometry(.1 + rnd() * .06, 0), c.books[[0, 2, 4][i % 3]], T(x0 + rnd() * (x1 - x0), .3, z + (rnd() - .5) * .5));
    box(2, 2.44, .56, .62, 23.6, 25.4, c.oak); for (const z of [23.8, 25.2]) box(2.02, 2.42, .15, .56, z - .04, z + .04, c.dark);
    for (const [x, z] of [[-1.65, 22.4], [1.65, 22.4], [-1.65, 26.6], [1.65, 26.6], [-11, -27.5], [18.2, -34], [17.6, -45.4]]) lampPost(x, z);
    for (const x of [-8.75, -4.35, 8.4, 12.4]) { box(x - .27, x + .27, 0, 2.3, 27.45, 27.99, c.wall); box(x - .36, x + .36, 2.3, 2.42, 27.36, 28.08, c.accent); add(new THREE.SphereGeometry(.17, 14, 10), c.lamp, T(x, 2.58, 27.72)); } // pilar gerbang
    cyl(-2.8, .1, 8.2, 24.8, .06, .035, c.steel, 10); box(-2.76, -1.1, 7.55, 8.05, 24.79, 24.81, c.flagRed); box(-2.76, -1.1, 7.05, 7.55, 24.79, 24.81, c.flagWhite);
  });
  const lawnArea = LAWNS.map(([a, b, p, q]) => (b - a) * (q - p)), lawnSum = lawnArea.reduce((a, b) => a + b);
  raw(() => blades('d', 6300, () => { let k = rnd() * lawnSum, i = 0; while (k > lawnArea[i] && i < LAWNS.length - 1) k -= lawnArea[i++]; const [a, b, p, q] = LAWNS[i]; return [a + .1 + rnd() * (b - a - .2), p + .1 + rnd() * (q - p - .2)]; }, '#6fae3f', .36));
  // Lampu di tiap anak tangga luar
  inside('f1', () => { for (let i = 0; i < flight.steps; i++) {
    let d = 0; while (flight.height(d + .02) < (i + 1) * flight.top / flight.steps) d += .02;
    const p = flight.point(d - .01), y = i * flight.top / flight.steps, w = p.w - .3; bar([p.x + p.uz * w, p.z - p.ux * w], [p.x - p.uz * w, p.z + p.ux * w], y + .11, y + .14, .03, c.lamp);
  } });
  /** Teras tunggu di balkon depan: bangku menghadap taman dan pot tanaman. */
  const waiting = f => { const y = LEVEL[f].y; for (const s of [-1, 1]) {
    for (const x of [s * 8.1, s * 3.75]) {
      box(x - .95, x + .95, y + .4, y + .46, 9.62, 10.06, c.oak); for (const o of [-.75, .75]) box(x + o - .04, x + o + .04, y, y + .4, 9.66, 10.02, c.dark);
      block(f, x - .95, x + .95, 9.62, 10.06); for (const o of [-.5, .5]) seats.push([f, x + o, 9.86, 2, y]);
    }
    plant(f, s * 6.75, 9.85); plant(f, s * 7.3, 12.2);
  } };
  inside('f2', () => waiting(2));
  /* ---------- Teras balkon depan (fase 't': bisa dihilangkan) ---------- */
  function terrace(f, fn, p = 't') {
    const nb = blockers[f].length, ns = seats.length; at('f' + f, p, () => raw(fn));
    for (const b of blockers[f].slice(nb)) b.optional = true; for (const s of seats.slice(ns)) s[5] = true;
  }
  /** Kursi yang bisa diputar bebas; yaw 0 menghadap +z. rise = tinggi tambahan untuk kursi bar. */
  function seatAt(f, x, z, yaw, m, rise = 0) {
    const y = LEVEL[f].y, M4 = T(x, y, z, yaw), put = (w, h, dp, a, b, e, mm) => { const g = new THREE.BoxGeometry(w, h, dp); g.translate(a, b, e); add(g, mm, M4); };
    put(.42, .05, .42, 0, .445 + rise, 0, m); if (!rise) put(.42, .4, .04, 0, .68, -.19, m);
    for (const a of [-.17, .17]) for (const b of [-.17, .17]) put(.03, .42 + rise, .03, a, (.42 + rise) / 2, b, c.dark);
    if (rise) put(.36, .03, .03, 0, .28, .17, c.dark);
    seats.push([typeof f === 'number' ? f : 3, x, z, yaw, y + rise]);
  }
  /** Lantai kayu mengikuti lengkung balkon. */
  const decking = (y, hw, z1, a, b) => flatPoly([[-hw, 12.05], [hw, 12.05], [hw, z1], ...Array.from({ length: 33 }, (_, i) => { const t = i * Math.PI / 32; return [a * Math.cos(t), 13.6 + b * Math.sin(t)]; }).filter(p => p[1] >= z1 - .001), [-hw, z1]], y, c.floor);
  /** Meja bundar teras: n kursi mulai dari sudut a0, laptop di sebagian tempat; lamp = tempat beratap, jadi ada colokan dan lampu gantung. */
  function studyTable(f, x, z, r, n, a0, k, lamp = true) {
    const { y } = LEVEL[f]; roundTable(f, x, z, r); if (lamp) { box(x - .07, x + .07, y + .74, y + .8, z - .07, z + .07, c.dark); box(x - .05, x + .05, y + .8, y + .806, z - .05, z + .05, c.lamp); }
    for (let i = 0; i < n; i++) {
      const a = a0 + i * 2 * Math.PI / n, sx = Math.sin(a), sz = Math.cos(a), d = r + .29; seatAt(f, x + sx * d, z + sz * d, a + Math.PI, k % 2 ? c.fabric2 : c.fabric);
      if ((i + k) % 2) continue;
      const L = T(x + sx * (r - .21), y + .74, z + sz * (r - .21), a + Math.PI), base = new THREE.BoxGeometry(.3, .015, .2), lid = new THREE.BoxGeometry(.3, .2, .012); base.translate(0, .01, 0); lid.rotateX(.25); lid.translate(0, .11, .12); add(base, c.steel, L); add(lid, c.steel, L);
    }
    if (lamp) pendant(f, x, z);
  }
  /** Teras belajar: lima meja bundar (lantai 2 dan 4). */
  const studyTerrace = f => {
    const y = LEVEL[f].y; decking(y + .012, 5.65, 13.6, 4.2, 2.45);
    [[0, 14.6], [-2.3, 13.25], [2.3, 13.25], [-4.65, 12.95], [4.65, 12.95]].forEach(([x, z], n) => studyTable(f, x, z, .55, 4, Math.PI / 4, n));
    for (const s of [-1, 1]) plant(f, s * 1.5, 15.45);
  };
  terrace(2, () => studyTerrace(2));
  // Lantai 2 belakang: teras bimbingan di depan ruang dosen, empat meja menyusuri pagar lengkung; jalur ke pintu tetap bebas
  terrace(2, () => { [[-2.7, -12.7], [-4.4, -13.95], [-5, -16.05], [-5.7, -18.3]].forEach(([x, z], n) => studyTable(2, x, z, .5, 3, [.4, .9, .5, .1][n], n)); });
  // Lantai 3 belakang (lantai sayap, LEVEL.w): teras tenang untuk tamu rapat/ketua dan lanjutan mentoring. Tidak beratap: tanpa pantry, lampu gantung, atau colokan.
  terrace(3, () => {
    const { y } = LEVEL.w, z = -13.3;
    for (const [x, s] of [[-5.65, -1], [-3.85, 1]]) { sofa('w', x, z, 1.7, s, c.fabric2); for (const o of [-.4, .4]) seats.push([3, x - s * .1, z + o, s < 0 ? 0 : 1, y]); }
    table('w', -4.75, z, .55, 1, c.oak, .42);
    for (const o of [-.65, 0, .65]) plant('w', -3.15, z + o, 1.1); for (const p of [-15.5, -17.5]) plant('w', -5.8, p, 1.2); // pembatas dari jalur jalan dan kaca ruang rapat
    [[-.95, -12.35, Math.PI / 3], [-3.8, -17.2, Math.PI], [-4.2, -19.3, Math.PI]].forEach(([a, b, a0], n) => studyTable('w', a, b, .5, 3, a0, n, false));
  });
  /** Teras kafe: bar menghadap taman di sepanjang pagar lengkung (lantai 3 dan 5). */
  const cafeTerrace = f => {
    const y = LEVEL[f].y, posts = [[2.29, 15.7], [3.27, 15.2]], arc = (t, a, b) => [a * Math.cos(t), 13.6 + b * Math.sin(t)]; decking(y + .012, 6.2, 14.25, 4.85, 3.1);
    const N = 22, t0 = .55, t1 = Math.PI - .55, pts = Array.from({ length: N + 1 }, (_, i) => arc(t0 + (t1 - t0) * i / N, 4.95, 3.2));
    for (let i = 0; i < N; i++) { bar(pts[i], pts[i + 1], y + 1.02, y + 1.07, .42, c.oak); const [a, b] = [pts[i], pts[i + 1]]; block(f, Math.min(a[0], b[0]) - .1, Math.max(a[0], b[0]) + .1, Math.min(a[1], b[1]) - .15, Math.max(a[1], b[1]) + .15); if (i % 3 === 0) cyl(a[0], y, y + 1.02, a[1], .03, .03, c.dark, 8); }
    cyl(...[pts[N][0], y, y + 1.02, pts[N][1]], .03, .03, c.dark, 8);
    for (let i = 0; i < 13; i++) { const t = t0 + .06 + (t1 - t0 - .12) * i / 12, [x, z] = arc(t, 4.42, 2.68); if (posts.some(([a, b]) => Math.hypot(Math.abs(x) - a, z - b) < .62)) continue; const [ex, ez] = arc(t, 4.95, 3.2); seatAt(f, x, z, Math.atan2(ex - x, ez - z), c.accent, .28); }
    for (const s of [-1, 1]) {
      sofa(f, s * 5.7, 13.15, 1.7, s); seats.push([f, s * 5.6, 12.75, s < 0 ? 0 : 1, y], [f, s * 5.6, 13.5, s < 0 ? 0 : 1, y]);
      table(f, s * 4.7, 13.15, .55, 1, c.oak, .42); for (const z of [12.75, 13.55]) seatAt(f, s * 3.95, z, s * Math.PI / 2, c.fabric2);
      roundTable(f, s * 1.45, 13.3, .38); for (const o of [-1, 1]) seatAt(f, s * 1.45 + o * .7, 13.3, -o * Math.PI / 2, c.fabric);
      plant(f, s * 6.1, 14.05);
    }
    // Meja saji menempel di dinding kelas kanan depan, di samping pintu kacanya
    box(6.7, 9.4, y, y + 1.05, 9.6, 10.1, c.oak); box(6.6, 9.5, y + 1.05, y + 1.1, 9.55, 10.18, c.wall); box(6.9, 7.5, y + 1.1, y + 1.5, 9.65, 10, c.steel); box(7, 7.4, y + 1.18, y + 1.3, 10, 10.05, c.dark);
    for (let i = 0; i < 6; i++) cyl(7.9 + i * .2, y + 1.1, y + 1.2, 9.85, .04, .05, i % 2 ? c.accent : c.board, 10); block(f, 6.6, 9.5, 9.5, 10.2);
    // Untaian lampu dari dinding ke pilar dan pagar
    for (const [xa, xb, zb] of [[-5.2, -6, 14], [-2.4, -3.27, 15.1], [0, 0, 16.4], [2.4, 3.27, 15.1], [5.2, 6, 14]]) {
      const p = k => [xa + (xb - xa) * k, y + 2.95 - Math.sin(k * Math.PI) * .4, 9.5 + (zb - 9.5) * k], line = new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => new THREE.Vector3(...p(i / 8))));
      add(new THREE.TubeGeometry(line, 24, .008, 4), c.dark); for (let i = 1; i < 12; i++) { const [a, b, e] = p(i / 12); add(new THREE.SphereGeometry(.05, 8, 6), c.lamp, T(a, b - .06, e)); }
    }
  };
  terrace(3, () => cafeTerrace(3));
  /* ---------- Tahap STT ---------- */
  Object.assign(c, {
    kerb: road.kerb, metal: M({ color: '#e3e7e4', roughness: .45, metalness: .25 }), sport: M({ color: '#c79a63', roughness: .45 }), court: M({ color: '#b9824a', roughness: .45 }),
    gable: M({ color: '#cfe6e4', roughness: .08, metalness: .1, transparent: true, opacity: .45, depthWrite: false }), net: M({ color: '#ffffff', transparent: true, opacity: .5, depthWrite: false }), mesh: M({ color: '#dfe9e4', transparent: true, opacity: .13, depthWrite: false }), turf: M({ color: '#4f8a4a' }),
  });
  crowd.push(...buildExpansion({ at, raw, box, cyl, add, T, mat, c, road, rnd, flatPoly, block, hang, rampart, lampPost, YARD, bots }));
  buildParking({ at, raw, box, cyl, T, add, THREE, mat, c, road, rnd, block, hang, rampart, lampPost, car, motor, paints, ironFence, ironGate, crowd });
  /** Meja bundar kerja kelompok: 5 orang per meja, stopkontak di tengah, dan proyek yang sedang dikerjakan. */
  function projectTables(f, spots) {
    const { y } = LEVEL[f], kit = (x, z, yaw, i) => i ? bots.rover(x, y + .74, z, yaw + .4, c.fabric) : bots.arm(x, y + .74, z, yaw, c.accent);
    spots.forEach(([x, z], n) => {
      studyTable(f, x, z, .78, 5, .3, n, false); cyl(x, y, y + .05, z, .42, .42, c.dark, 24); cyl(x, y + .05, y + .7, z, .08, .08, c.dark, 12); cyl(x, y + .74, y + .78, z, .13, .13, c.dark, 18);
      kit(x + .3, z + .12, .6 + n, n % 2); if (n % 2 === 0) bots.rover(x - .28, y + .74, z - .16, 2 + n, c.accent); panelLight(f, x, z);
    });
  }
  /** Lemari rendah di bawah jendela kiri, dari z0 sepanjang n pintu. */
  function lowCabinet(f, z0, n) {
    const { y } = LEVEL[f], z1 = z0 + n * .76; box(-9.72, -9.27, y, y + .86, z0, z1, c.board); box(-9.74, -9.24, y + .86, y + .9, z0, z1, c.oak); block(f, -9.72, -9.24, z0, z1);
    for (let i = 0; i < n; i++) { const z = z0 + i * .76; box(-9.27, -9.262, y + .06, y + .84, z + .02, z + .74, c.wall); box(-9.262, -9.24, y + .4, y + .56, z + .64, z + .67, c.steel); if (i % 2) bots.rover(-9.5, y + .9, z + .4, RIGHT + .3, i % 4 === 1 ? c.accent : c.fabric); else box(-9.66, -9.34, y + .9, y + 1.08, z + .15, z + .6, c.fabric2); }
  }
  // Lab IoT & robotika lantai 3: selebar dua ruang, papan di depan, mesin di belakang, rak di sepanjang dinding
  inside('f3', () => {
    const { y } = LEVEL[3]; boardZ(3, -.72, -7.4, 2.6, -1); boardZ(3, -.72, -4.2, 2.6, -1, c.screen);
    projectTables(3, [[-7.6, -2.95], [-3.9, -2.95], [-5.75, -5.05], [-7.6, -7.15], [-3.9, -7.15]]);
    for (const [a, b] of [[-7.4, -4.83], [-4.73, -2.15]]) shelf(3, -1.76, a, b, -1, false); for (const [a, b] of [[-9.4, -7.45], [-7.35, -5.4]]) shelf(3, -9.55, a, b, 1, false);
    lowCabinet(3, -5.1, 5);
    table(3, -6.2, -9.15, 5.2, .7, c.board); for (const [k, x] of [['printer', -8.3], ['printer', -7.5], ['arm', -6.6], ['arm', -5.7], ['drone', -4.8], ['rover', -4]]) bots[k](x, y + (k === 'drone' ? .82 : .74), -9.15, 0, k === 'arm' && x > -6 ? c.accent : undefined);
    seats.push([3, -5.8, -1.15, 3, y, false, true, true]); // dosen di depan papan
  });
  for (const f of [4, 5]) crowd.push(...buildUpper(f, { projectTables, lowCabinet, at, raw, box, cyl, c, LEVEL, STAIR, seats, wall, block, table, chair, plant, shelf, pendant, panelLight, wallScreen, boardZ, desk, classSide, classBack, lecturers, loft, toiletShared, stairs, spiralTurn, bridge, AISLE, studyTable, bots, pipeBlue, inox }));
  // Teras depan lantai 4 dan 5 mengikuti tema lantai 2 (belajar) dan 3 (kafe); orangnya masuk crowd supaya hanya ada saat lantainya dibangun
  for (const F of FOLDS) buildFold(F);
  for (const [f, p, tp, fn] of [[4, 'k', 'u', studyTerrace], [5, 'l', 'v', cafeTerrace]]) {
    const first = seats.length; if (f === 4) at('f4', p, () => raw(() => waiting(4))); terrace(f, () => fn(f), tp);
    const YAW = [RIGHT, -RIGHT, 0, BACK]; crowd.push(...seats.splice(first).map(([, x, z, dir, y, optional], i) => ({ f, x, z, y, extra: i * 7 % 10 > 5, yaw: YAW[dir] ?? dir, optional, phase: p })));
  }
  // Lampu dinding di balkon
  for (const [f, p] of [[2, 'd'], [3, 'd'], [4, 'k'], [5, 'l']]) at('f' + f, p, () => { for (const x of [-7.8, -3, 3, 7.8]) add(new THREE.SphereGeometry(.13, 12, 8), c.lamp, T(x, LEVEL[f].y + 2.4, 6.6)); });

  { const { ratio, m } = plate('Toilet'), b = new THREE.Mesh(new THREE.BoxGeometry(.2 * ratio, .2, .03), [c.frame, c.frame, c.frame, c.frame, m, m]); b.position.set(2.72, 3.1, -4.62); b.rotation.y = -RIGHT; signs.push(['f1d', b]); } // penunjuk lorong bawah tangga
  { const { ratio, m } = plate('Pos satpam'), b = new THREE.Mesh(new THREE.BoxGeometry(.2 * ratio, .2, .03), [c.frame, c.frame, c.frame, c.frame, m, m]); b.position.set(-3.07, 2.2, 27.24); signs.push(['sited', b]); }

  /* ---------- Lampu titik (tanpa bayangan; jumlahnya tetap agar shader tidak dikompilasi ulang) ---------- */
  const lights = [...[[1, 2.9], [2, 6.9], [3, 11.1]].flatMap(([f, y]) => [[-6, y, f === 1 ? 7 : 4, f], [6, y, f === 1 ? 7 : 4, f], [0, y, -6.6, f], [-9.4, y, -16, f]]), [-5.5, 15.4, 2, 4], [5.5, 15.4, 2, 4], [0, 3.4, 22, 0]].map(([x, y, z, floor]) => {
    const l = new THREE.PointLight('#ffd49a', 0, floor ? 17 : 18, 1.5); l.position.set(x, y, z); l.userData.floor = floor; return l;
  });

  function wingFloor(off) { return wingOutline(off - .1); }
  /** Rak gelas yang menjadi pintu rahasia; digerakkan building.js saat pemain mendekat. */
  const secret = capture(() => { shelf(1, SECRET.x, SECRET.z0 + .02, SECRET.z1 - .02, -1, false); });
  for (const x of [-1.6, 9]) { const l = new THREE.PointLight('#ffc87a', 0, 9, 1.6); l.position.set(x, 1.95, -19.9); l.userData = { floor: 0, court: true }; lights.push(l); } // cahaya hangat tenda angkringan, hanya saat buka malam
  for (const x of [-30, -14]) { const l = new THREE.PointLight('#fff1d8', 0, 34, 1.3); l.position.set(x, 8, -50); l.userData = { floor: 0, dome: true }; lights.push(l); }
  buildUniversity({ at, raw, box, cyl, add, T, THREE, mat, c, road, rnd, block, hang, rampart, lampPost, car, motor, paints, ironFence, tree, crowd, court: { cart, longTable, tent }, loft, column, arch, balustrade });
  buildMasjid({ at, raw, box, cyl, add, T, THREE, mat, c, road, block, hang, balustrade, motor, paints, crowd, M, texture, column, scallop: arch });
  return { secret, seats, crowd, freeSlots, make: { drone: () => capture(() => bots.drone(0, 0, 0, 0)), rover: () => capture(() => bots.rover(0, 0, 0, 0)), car: i => capture(() => car(0, 0, 0, paints[i % 5])), motor: i => capture(() => motor(0, 0, 0, paints[(i * 2) % 5])), leaf: w => capture(() => ironGate(0, w, 0)), arm: (side, long) => capture(() => { const n = Math.round(long / .38), w = (long - .12) / n; for (let k = 0; k < n; k++) { const a = side * (.12 + k * w), b = side * (.12 + (k + 1) * w); box(-.03, .03, -.045, .045, Math.min(a, b), Math.max(a, b), k % 2 ? c.flagWhite : c.flagRed); } }) }, signs, lights, lamp: c.lamp, pane: c.pane };
}
