import { TOUR, sebut, susun } from './bus.js';
import { FASE } from './phases.js';

// Panel rencana per fase dan simulasi keramaian: pilihan fase dan tahun, gedung yang aktif, grafik orang per jam, dan keadaan tiap fasilitas.
const LEVEL = [['✓', 'Cukup'], ['!', 'Padat'], ['✕', 'Kurang']];
const jam = t => `${String(Math.floor(t)).padStart(2, '0')}.${String(Math.round(t % 1 * 60)).padStart(2, '0')}`;
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };

export function createSimPanel(root, { onFase, onTour, onGates, onStep, onHour, onPlay, onClose }) {
  const close = el('button', 'x', '×'); close.setAttribute('aria-label', 'Tutup simulasi'); close.onclick = onClose;
  const step = el('div', 'step'), less = el('button', '', '−'), more = el('button', '', '+'), prodi = el('b'), info = el('p'), fase = el('div', 'fase'), judul = el('h3'), rencana = el('div'), lanjut = el('div');
  const fases = FASE.map((_, i) => i + 1).map(n => { const b = el('button', '', `Fase ${n}`); b.onclick = () => onFase(n); fase.append(b); return b; });
  const tour = el('div', 'tour'), isi = el('p'), kosong = el('button', '', 'Tanpa tour'); let rombongan = []; kosong.onclick = () => onTour([]); kosong.style.cssText = 'width:100%;margin-bottom:8px';
  const tours = Object.entries(TOUR).map(([k, { nama }]) => { // jumlah tiap kendaraan bisa dicampur
    const kurang = el('button', '', '−'), tambah = el('button', '', '+'), n = el('b'), baris = el('div', 'step'); kurang.setAttribute('aria-label', `Kurangi ${nama}`); tambah.setAttribute('aria-label', `Tambah ${nama}`);
    kurang.onclick = () => { const l = [...rombongan]; l.splice(l.lastIndexOf(k), 1); onTour(l); }; tambah.onclick = () => onTour([...rombongan, k]); baris.append(kurang, n, tambah); tour.append(baris); return { k, nama, n, kurang, tambah };
  }), gerbang = el('p'), pagar = el('div', 'fase tour'), pagars = [[true, 'Gerbang buka'], [false, 'Gerbang tutup']].map(([open, nama]) => { const b = el('button', '', nama); b.style.gridColumn = 'span 3'; b.onclick = () => onGates(open); pagar.append(b); return [open, b]; });
  less.onclick = () => onStep(-1); more.onclick = () => onStep(1); step.append(less, prodi, more);
  const cap = el('p', 'cap'), chart = el('div', 'chart'), axis = el('div', 'axis'), rows = el('div', 'rows'), sum = el('div', 'sum'), acts = el('div', 'acts'), play = el('button'), peak = el('button', '', 'Jam tersibuk'), foot = el('p', 'foot', 'Perkiraan untuk satu hari kuliah yang padat, bukan data sebenarnya.');
  for (const t of ['07', '12', '17', '21']) axis.append(el('span', '', t));
  acts.append(play, peak); root.append(close, el('h2', '', 'Rencana per fase'), fase, judul, step, info, rencana, el('h3', '', 'Kondisi khusus: tour'), tour, kosong, isi, pagar, gerbang, cap, chart, axis, acts, sum, rows, lanjut, foot);
  let day = null, now = 12, hover = null;
  const caption = () => { const s = hover ?? day.at(now); cap.textContent = `Pukul ${jam(s.t)}: ${s.mahasiswa} mahasiswa, ${s.warga} warga`; };
  function drawChart() {
    const max = Math.max(1, ...day.hours.map(h => h.mahasiswa + h.warga));
    chart.replaceChildren(...day.hours.map(h => {
      const b = el('button'), i = el('i'); i.style.height = `${(h.mahasiswa + h.warga) / max * 100}%`; b.append(i); b.setAttribute('aria-label', `Pukul ${jam(h.t)}, ${h.mahasiswa} mahasiswa dan ${h.warga} warga`);
      b.onpointerenter = b.onfocus = () => { hover = h; caption(); }; b.onpointerleave = b.onblur = () => { hover = null; caption(); }; b.onclick = () => { hover = null; onHour(h.t); }; return b;
    }));
    peak.onclick = () => onHour(day.hours.reduce((a, b) => b.mahasiswa + b.warga > a.mahasiswa + a.warga ? b : a).t);
  }
  const daftar = (title, items, cls) => { const ul = el('ul', cls); ul.append(...items); return [el('h3', '', title), ul]; };
  function showPlan({ fase: n, tahun, info: f, gedung, programs, tour: jenis, shut, uni }) {
    rombongan = jenis; const plan = jenis.length ? susun(jenis, uni) : null, sisi = plan ? plan.slots.length - (plan.depan ? 1 : 0) : 0;
    for (const { k, nama, n, kurang, tambah } of tours) { const ada = jenis.filter(q => q === k).length; n.textContent = `${ada} ${nama}`; kurang.disabled = !ada; tambah.disabled = !susun([...jenis, k], uni); }
    kosong.hidden = !plan; isi.textContent = plan ? `${sebut(jenis)}: ${uni ? 'semuanya di jalan Gedung 2' : `${sisi} di jalur samping${plan.depan ? ', 1 di jalur gerbang kiri' : ''}`}.` : 'Tekan + untuk mendatangkan bus atau Elf. Boleh dicampur.';
    for (const [open, b] of pagars) b.setAttribute('aria-pressed', open === !shut);
    gerbang.textContent = shut ? 'Semua gerbang dan pintu pejalan kaki ditutup, tidak ada yang keluar masuk.' : uni ? (plan ? 'Rombongan masuk mundur lewat gerbang tour di Gedung 2. Gerbang itu menutup lagi setelah semua parkir, dan terbuka saat mereka pulang.' : 'Gerbang tour di Gedung 2 tertutup, hanya dibuka untuk bus. Parkir masuk lewat gerbang kiri Gedung 1, atau lewat lobi Gedung 2 lalu portalnya. Semua keluar parkir lewat palang keluar Gedung 1.') : plan?.depan ? 'Rombongan datang dan pulang beriringan, masuknya mundur. Jalur kiri terpakai, jadi mobil sementara masuk lewat gerbang tengah.' : plan ? 'Rombongan datang dan pulang beriringan, masuknya mundur lewat gerbang kiri. Mobil lewat di lajur sebelahnya.' : 'Parkir masuk lewat gerbang kiri, antar jemput lewat gerbang tengah, semua keluar lewat gerbang kanan.';
    fases.forEach((b, i) => b.setAttribute('aria-pressed', i + 1 === n)); judul.textContent = n ? `Fase ${n}: ${f.nama}` : 'Atur sendiri';
    less.setAttribute('aria-label', n ? 'Mundur satu tahun' : 'Kurangi prodi'); more.setAttribute('aria-label', n ? 'Maju satu tahun' : 'Tambah prodi');
    prodi.textContent = n ? `Tahun ke-${tahun}` : `${programs.length} prodi`; less.disabled = n ? tahun <= 1 : programs.length <= 1; more.disabled = n ? tahun >= f.tahun : programs.length >= 6;
    const baris = (on, text) => { const li = el('li', on ? '' : 'off'); li.append(el('span', '', on ? '✓' : '○'), el('span', '', text)); return li; };
    rencana.replaceChildren(...daftar('Prodi', programs.map(p => baris(true, `${p.nama} (${p.bidang.toLowerCase()}), ${p.angkatan} angkatan${p.baru && n > 1 ? ', baru' : ''}`)), 'plain'), ...(n ? daftar('Gedung yang aktif', gedung.map(g => baris(g.aktif, g.aktif || !g.kapan ? g.nama : `${g.nama} (${g.kapan})`)), 'plain') : []));
    lanjut.replaceChildren(...(n && f.syarat ? [el('h3', '', `Syarat naik ke fase ${n + 1}`), el('p', '', f.syarat)] : []));
  }
  function show(d, t, playing, plan) {
    showPlan(plan);
    if (d !== day) { day = d; hover = null; drawChart(); }
    now = t;
    info.textContent = `${d.mahasiswa} mahasiswa, ${d.prodi} prodi, ${d.rombel} rombel`;
    [...chart.children].forEach((b, i) => { b.classList.toggle('now', Math.round(t) === 7 + i); }); caption();
    play.textContent = playing ? 'Berhenti' : 'Putar satu hari'; play.onclick = onPlay;
    rows.replaceChildren(...d.at(t).rows.map(r => {
      const e = el('div', `row l${r.level}`), bar = el('i'), fill = el('i'); fill.style.width = `${Math.min(100, r.cap ? r.val / r.cap * 100 : r.val ? 100 : 0)}%`; bar.append(fill);
      e.append(el('span', '', r.label), el('b', '', `${r.val} / ${r.cap}`), el('em', '', `${LEVEL[r.level][0]} ${r.note ?? (r.level === 1 && ['kelas', 'lab', 'dosen'].includes(r.id) ? 'Penuh' : LEVEL[r.level][1])}`), bar); e.title = `${r.val} dari ${r.cap} ${r.unit}`; return e;
    }));
    const less2 = d.puncak.filter(r => r.level === 2).map(r => r.note ? `${r.label}: sampai ${r.note} (pukul ${jam(r.t)})` : `${r.label}: kurang ${r.val - r.cap} ${r.unit} (pukul ${jam(r.t)})`);
    if (d.labButuh > d.labAda) less2.push(`Lab: butuh ${d.labButuh} jam per minggu, ada ${d.labAda}`); if (d.kelasButuh > d.kelasAda) less2.push(`Kelas: butuh ${d.kelasButuh} jam per minggu, ada ${d.kelasAda}`);
    if (d.unmet) less2.push(`${d.unmet} sesi kuliah tidak kebagian ruang di hari padat`);
    const ul = el('ul'); ul.append(...less2.map(t => el('li', '', t))); sum.replaceChildren(el('p', '', `Per minggu: kelas ${d.kelasButuh} dari ${d.kelasAda} jam, lab ${d.labButuh} dari ${d.labAda} jam`), el('h3', '', less2.length ? 'Yang kurang dalam sehari' : 'Semua fasilitas cukup sepanjang hari'), ...(less2.length ? [ul] : []));
  }
  return { show };
}
