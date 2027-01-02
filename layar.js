// Layar tetap di dinding belakang dome: TV 65 inci di balik kaca tempered. Selalu terpasang; isinya diatur dari panel aplikasi.
import * as THREE from 'three';

const TV = { w: 1.44, h: .81 }, TENGAH = { x: -22.2, y: 3.5, z: -66.08 }; // TV 65 inci 16:9, menempel di dinding dalam
export const UKURAN = { satu: ['1 TV 65 inci', 1, 1], delapan: ['8 TV digabung', 4, 2] };
export const ISI = { otomatis: 'Otomatis', skor: 'Skor', jadwal: 'Jadwal', teks: 'Pengumuman' };

export function createLayar(scene) {
  const root = new THREE.Group(); root.visible = false; scene.add(root); const M = (color, o) => new THREE.MeshStandardMaterial({ color, roughness: .5, ...o });
  const hitam = M('#15181b'), baja = M('#8d9598', { metalness: .6, roughness: .35 }), kaca = M('#dff2ef', { transparent: true, opacity: .1, roughness: .04, metalness: .2, depthWrite: false });
  const canvas = document.createElement('canvas'), g = canvas.getContext('2d'); let gambar = null, unit = null, dulu = '', ukuran = '';
  const layarMat = new THREE.MeshBasicMaterial({ toneMapped: false });
  /** Susun ulang TV, rangka baja, dan kaca pelindung sesuai jumlahnya. */
  function susun(k) {
    ukuran = k; const [, kolom, baris] = UKURAN[k], w = kolom * TV.w, h = baris * TV.h; if (unit) { root.remove(unit); unit.traverse(o => o.geometry?.dispose()); } unit = new THREE.Group(); unit.position.set(TENGAH.x, TENGAH.y, TENGAH.z); root.add(unit);
    const kotak = (a, b, c, x, y, z, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(a, b, c).translate(x, y, z), m); unit.add(o); return o; };
    kotak(w + .04, h + .04, .07, 0, 0, .05, hitam); unit.add(new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(0, 0, .09), layarMat));
    for (let i = 1; i < kolom; i++) kotak(.008, h, .004, -w / 2 + i * TV.w, 0, .092, hitam); for (let i = 1; i < baris; i++) kotak(w, .008, .004, 0, -h / 2 + i * TV.h, .092, hitam); // sambungan antar-TV
    const a = w / 2 + .1, b = h / 2 + .1; kotak(a * 2, b * 2, .012, 0, 0, .2, kaca); for (const s of [-1, 1]) { kotak(.06, b * 2 + .06, .22, s * a, 0, .11, baja); kotak(a * 2 + .06, .06, .22, 0, s * b, .11, baja); } // kaca berjarak 10 cm dari TV
    gambar?.dispose(); canvas.width = kolom * 360 * (kolom > 1 ? 1 : 2.5); canvas.height = canvas.width * h / w; gambar = new THREE.CanvasTexture(canvas); gambar.colorSpace = THREE.SRGBColorSpace; gambar.anisotropy = 8; layarMat.map = gambar; layarMat.needsUpdate = true; dulu = '';
  }
  const huruf = (tebal, px) => { g.font = `${tebal} ${px}px Archivo, system-ui, sans-serif`; };
  /** Tulis teks di tengah x, diperkecil bila melebihi lebar. */
  function tulis(s, x, y, px, warna, lebar, tebal = 650) { huruf(tebal, px); const w = g.measureText(s).width; if (w > lebar) huruf(tebal, px * lebar / w); g.fillStyle = warna; g.fillText(s, x, y); }
  /** Pecah teks menjadi paling banyak n baris yang seimbang. */
  function baris(s, n) { const kata = s.trim().split(/\s+/), maks = Math.ceil(s.length / n) + 4, out = ['']; for (const k of kata) { if (out.at(-1) && (out.at(-1) + ' ' + k).length > maks && out.length < n) out.push(k); else out[out.length - 1] = (out.at(-1) + ' ' + k).trim(); } return out; }
  return { root,
    /** data = { ukuran, jam, skor } untuk papan skor, { ..., jadwal: [[atas, bawah], ...] }, atau { ..., judul, sub } untuk teks. */
    show(data) {
      const kunci = JSON.stringify(data); if (kunci === dulu) return; if (data.ukuran !== ukuran) susun(data.ukuran); dulu = kunci; const { width: W, height: H } = canvas, kepala = H * .14, lebarSatu = ukuran === 'satu';
      const bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#0c1a1c'); bg.addColorStop(1, '#12312b'); g.fillStyle = bg; g.fillRect(0, 0, W, H); g.fillStyle = '#1f6b52'; g.fillRect(0, 0, W, kepala); g.textBaseline = 'middle';
      g.textAlign = 'left'; tulis(data.label, H * .05, kepala * .54, kepala * .58, '#ffffff', W * .6, 500); g.textAlign = 'right'; tulis(data.jam, W - H * .05, kepala * .54, kepala * .62, '#ffffff', W * .3); g.textAlign = 'center'; const y0 = kepala, T = H - kepala;
      if (data.skor?.length) { const n = data.skor.length, maks = lebarSatu ? 2 : 4, kol = n > maks ? Math.ceil(n / Math.ceil(n / maks)) : n, brs = Math.ceil(n / kol), w = W / kol, h = T / brs; data.skor.forEach(([nama, a, b], i) => { const x = (i % kol + .5) * w, y = y0 + Math.floor(i / kol) * h; tulis(nama, x, y + h * .2, Math.min(h * .2, W * .05), '#b9cbc6', w * .9, 500); tulis(`${a} - ${b}`, x, y + h * .62, Math.min(h * .56, W * .2), '#ffcf4d', w * .84); if (i % kol) { g.fillStyle = '#ffffff22'; g.fillRect((i % kol) * w - 1, y + h * .12, 2, h * .76); } }); }
      else if (data.jadwal) { const n = data.jadwal.length, kol = Math.min(n, lebarSatu ? 2 : 4), w = W / kol, h = T / Math.ceil(n / kol); data.jadwal.forEach(([hari, apa], i) => { const x = (i % kol + .5) * w, y = y0 + Math.floor(i / kol) * h; tulis(hari, x, y + h * .32, Math.min(h * .2, w * .17), '#b9cbc6', w * .9, 500); tulis(apa, x, y + h * .62, Math.min(h * .3, w * .2), '#ffcf4d', w * .9); }); }
      else { const l = baris(data.judul, lebarSatu ? 3 : 2), px = Math.min(T * .3, T * .72 / (l.length + (data.sub ? .6 : 0))), tinggi = px * 1.12 * l.length + (data.sub ? px * .6 : 0); let y = y0 + (T - tinggi) / 2 + px * .56; for (const s of l) { tulis(s, W / 2, y, px, '#ffffff', W * .92); y += px * 1.12; } if (data.sub) tulis(data.sub, W / 2, y - px * .1, px * .5, '#ffcf4d', W * .92, 500); }
      gambar.needsUpdate = true;
    } };
}

/** Panel "aplikasi" pengatur layar. */
export function createLayarPanel(root, { onUbah, onLihat, onTutup }) {
  const el = (tag, cls, text) => { const o = document.createElement(tag); if (cls) o.className = cls; if (text !== undefined) o.textContent = text; return o; };
  const tutup = el('button', 'x', '×'); tutup.setAttribute('aria-label', 'Tutup pengatur layar'); tutup.onclick = onTutup; const grup = (pilihan, kunci) => { const d = el('div', 'kamera'), list = Object.entries(pilihan).map(([k, v]) => { const b = el('button', '', Array.isArray(v) ? v[0] : v); b.onclick = () => onUbah({ [kunci]: k }); d.append(b); return [k, b]; }); return { d, list }; };
  const isi = grup(ISI, 'isi'), ukuran = grup(UKURAN, 'ukuran'), label = el('label', 'cap', 'Tulisan pengumuman'), teks = el('input'), lihat = el('button', 'main', 'Lihat layar'), ket = el('p'); teks.type = 'text'; teks.maxLength = 80; teks.id = 'teks-layar'; label.htmlFor = teks.id; teks.oninput = () => onUbah({ teks: teks.value, isi: 'teks' }); lihat.onclick = onLihat;
  root.append(tutup, el('h2', '', 'Aplikasi layar dome'), el('p', 'cap', 'Isi layar'), isi.d, ket, label, teks, el('p', 'cap', 'Ukuran'), ukuran.d, lihat);
  const KET = { otomatis: 'Mengikuti acara di dome: skor saat olahraga, susunan acara saat pentas.', skor: 'Skor semua lapangan yang sedang dipakai.', jadwal: 'Tempat yang masih kosong jam ini, menurut jadwal dome.', teks: 'Tulisan bebas, misalnya sambutan atau nama sponsor.' };
  return { show(l) { for (const [k, b] of isi.list) b.setAttribute('aria-pressed', k === l.isi); for (const [k, b] of ukuran.list) b.setAttribute('aria-pressed', k === l.ukuran); ket.textContent = KET[l.isi]; if (document.activeElement !== teks) teks.value = l.teks; } };
}
