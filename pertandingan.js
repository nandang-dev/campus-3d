// Logika pertandingan futsal, voli, dan badminton di dome, tanpa gambar. Koordinat lapangan: u = memanjang (0 di garis tengah), v = melebar.
// Tiap pertandingan punya players { team, u, v, su, sv, hadap, lompat, ayun, gaya }, ball { u, v, y }, dan score [a, b].
const jarak = (a, b) => Math.hypot(a.u - b.u, a.v - b.v), batas = (x, a, b) => Math.max(a, Math.min(b, x));
const pemain = (team, u, v, lain) => ({ team, u, v, su: 0, sv: 0, hadap: 0, lompat: 0, ayun: 0, gaya: 'tendang', asal: [u, v], ...lain });
/** Gerakkan pemain ke arah sasaran dengan percepatan halus. */
function lari(p, u, v, laju, dt) {
  const du = u - p.u, dv = v - p.v, d = Math.hypot(du, dv), k = d > .05 ? Math.min(laju, d * 4) / d : 0, a = Math.min(1, dt * 7);
  p.su += (du * k - p.su) * a; p.sv += (dv * k - p.sv) * a; p.u += p.su * dt; p.v += p.sv * dt; p.ayun = Math.max(0, p.ayun - dt); p.lompat = Math.max(0, p.lompat - dt);
}

/** Futsal 5 lawan 5. Tim 0 menyerang ke arah u positif. */
export const FUTSAL = { u: 13.5, v: 8, gawang: 1.5, tinggi: 2, sampai: 5 };
export function futsal(rnd) {
  const F = FUTSAL, POLA = [[-12.8, 0], [-7, 0], [-3.5, -5], [-3.5, 5], [-.8, 0]], players = [0, 1].flatMap(t => POLA.map(([u, v], i) => pemain(t, t ? -u : u, v, { kiper: !i, peran: i, tahan: 0 })));
  const ball = { u: 0, v: 0, y: .11, su: 0, sv: 0, sy: 0 }, g = { players, ball, score: [0, 0], gol: 0 }; let owner = null, last = null, jeda = 0, pegang = 0, tembak = false, sudah = false, mulai = 0;
  const arah = t => t ? -1 : 1, ambil = p => { owner = last = p; pegang = p.kiper ? 1 + rnd() * .6 : .7 + rnd() * 1.3; tembak = false; };
  function kickoff(t) { mulai = t; for (const p of players) { [p.u, p.v] = p.asal; p.su = p.sv = 0; } Object.assign(ball, { u: 0, v: 0, y: .11, su: 0, sv: 0, sy: 0 }); const p = players[t * 5 + 4]; p.u = -arah(t) * .5; ambil(p); }
  function tendang(p, u, v, laju, naik = 0) { const d = Math.hypot(u - ball.u, v - ball.v) || 1; ball.su = (u - ball.u) / d * laju; ball.sv = (v - ball.v) / d * laju; ball.sy = naik; owner = null; last = p; p.tahan = .45; p.ayun = .35; p.gaya = 'tendang'; }
  function oper(p) {
    let best = null, nilai = -99; const s = arah(p.team);
    for (const q of players) if (q.team === p.team && q !== p && !q.kiper) { const d = jarak(p, q), bebas = Math.min(...players.filter(o => o.team !== p.team).map(o => jarak(o, q))), n = (q.u - p.u) * s * .25 + Math.min(4, bebas) - Math.abs(d - 7) * .3 + rnd() * 1.5; if (d > 2 && n > nilai) { nilai = n; best = q; } }
    if (best) tendang(p, best.u + best.su * .4, best.v + best.sv * .4, batas(jarak(p, best) * 1.5 + 4, 8, 15));
  }
  /** Bola keluar: diberikan ke pemain lawan terdekat dari penyentuh terakhir. */
  function keluar() {
    const t = last ? 1 - last.team : 0, ujung = Math.abs(ball.u) >= F.u, s = Math.sign(ball.u); let p;
    if (ujung && s === -arah(t)) p = players[t * 5]; // tendangan gawang
    else p = players.filter(q => q.team === t && !q.kiper).sort((a, b) => jarak(a, ball) - jarak(b, ball))[0];
    Object.assign(ball, { u: batas(ball.u, -F.u + .2, F.u - .2), v: batas(ball.v, -F.v + .2, F.v - .2), y: .11, su: 0, sv: 0, sy: 0 }); if (p.kiper) Object.assign(ball, { u: p.u + arah(t) * .4, v: p.v }); else { p.u = ball.u; p.v = ball.v; } ambil(p); pegang = .9;
  }
  kickoff(0);
  g.update = dt => {
    if (jeda > 0) { jeda -= dt; ball.u += ball.su * dt; ball.v += ball.sv * dt; ball.su *= .9; ball.sv *= .9; ball.y = Math.max(.11, ball.y - 3 * dt); ball.u = batas(ball.u, -F.u - .75, F.u + .75); ball.v = batas(ball.v, -1.35, 1.35); for (const p of players) { const senang = p.team === g.gol && !p.kiper; if (senang && p.lompat <= 0) p.lompat = .5; lari(p, senang ? p.asal[0] * .3 : p.asal[0], p.asal[1] * (senang ? .3 : 1), 2.5, dt); } if (jeda <= 0) { if (Math.max(...g.score) >= F.sampai) g.score = [0, 0]; kickoff(1 - g.gol); } return; }
    for (const p of players) p.tahan = Math.max(0, p.tahan - dt);
    if (owner) { // membawa bola
      const s = arah(owner.team), lawan = players.filter(o => o.team !== owner.team), dekat = Math.min(...lawan.map(o => jarak(o, owner))), ke = Math.hypot(F.u - owner.u * s, owner.v); pegang -= dt;
      if (!owner.kiper && ke < 9.5 && (pegang < .3 || ke < 5) && Math.abs(owner.v) < 6) { const p = owner; tendang(p, s * (F.u + .6), (rnd() - .5) * 4.2, 13 + rnd() * 5, rnd() * 3.2); tembak = true; sudah = false; }
      else if (pegang <= 0 || (dekat < 1.1 && !owner.kiper && rnd() < dt * 3)) { const p = owner; oper(p); if (owner) pegang = .4; }
      else for (const o of lawan) if (!o.kiper && o.tahan <= 0 && !owner.kiper && jarak(o, owner) < .8 && rnd() < dt * 1.1) { owner.tahan = .9; ambil(o); break; }
    }
    if (!owner) { // bola lepas
      ball.u += ball.su * dt; ball.v += ball.sv * dt; ball.y += ball.sy * dt; ball.sy -= 9.8 * dt; if (ball.y < .11) { ball.y = .11; ball.sy = Math.abs(ball.sy) > .8 ? -ball.sy * .5 : 0; } const r = Math.exp(-dt * (ball.y > .2 ? .1 : .55)); ball.su *= r; ball.sv *= r;
      for (const p of players) { if (p.tahan > 0 || ball.y > (p.kiper ? 2 : 1)) continue; const d = jarak(p, ball);
        if (p.kiper && tembak && last.team !== p.team) { if (d < 1.25 && !sudah) { sudah = true; p.ayun = .5; p.gaya = 'tangkap'; if (rnd() < .7) { ambil(p); break; } p.tahan = 1; } } else if (d < .6) { ambil(p); break; } }
      if (!owner && Math.abs(ball.u) > F.u) { if (Math.abs(ball.v) < F.gawang && ball.y < F.tinggi) { g.gol = ball.u > 0 ? 0 : 1; g.score[g.gol]++; jeda = 2.6; return; } keluar(); } else if (!owner && Math.abs(ball.v) > F.v) keluar();
    }
    const pengejar = [0, 1].map(t => owner?.team === t ? null : players.filter(p => p.team === t && !p.kiper && p.tahan <= .2).sort((a, b) => jarak(a, ball) - jarak(b, ball))[0]);
    for (const p of players) {
      const s = arah(p.team), serang = (owner ?? last)?.team === p.team; let u, v, laju = 3.6;
      if (p === owner) { if (p.kiper) { u = -s * (F.u - 1.2); v = p.v * .9; laju = 1.5; } else { u = p.u + s * 3; v = p.v + (-p.v * .25) + Math.sin(p.u * .9 + p.peran) * 1.6; laju = 3.7; } }
      else if (p.kiper) { u = -s * (F.u - .6 - batas((ball.u * s + F.u) * .04, 0, .9)); v = batas(ball.v * .3 + (tembak ? ball.sv * .05 : 0), -1.3, 1.3); laju = tembak ? 5 : 2.6; }
      else if (p === pengejar[p.team]) { u = ball.u + ball.su * .25; v = ball.v + ball.sv * .25; laju = owner ? 4.3 : 5.4; }
      else { u = ball.u * .62 + p.asal[0] * .75 + s * (serang ? 4 : -1.5); v = p.asal[1] * (serang ? 1.05 : .7) + ball.v * .22 + Math.sin(ball.u * .5 + p.peran * 2) * .8; }
      for (const o of players) if (o !== p) { const d = jarak(o, p); if (d < 1 && d > .01) { u += (p.u - o.u) / d * (1 - d) * 2; v += (p.v - o.v) / d * (1 - d) * 2; } }
      lari(p, batas(u, -F.u + .3, F.u - .3), batas(v, -F.v + .3, F.v - .3), laju, dt);
    }
    if (owner) { const d = Math.hypot(owner.su, owner.sv), s = arah(owner.team), hu = d > .4 ? owner.su / d : s, hv = d > .4 ? owner.sv / d : 0, k = Math.min(1, dt * 14); ball.u += (owner.u + hu * .45 - ball.u) * k; ball.v += (owner.v + hv * .45 - ball.v) * k; ball.y = owner.kiper ? ball.y + (.95 - ball.y) * k : .11; ball.su = ball.sv = ball.sy = 0; }
  };
  return g;
}

/** Permainan reli lewat net. atur: pola berdiri tim, lalu pilihan pukulan berikutnya. */
function reli(rnd, { pola, net, sampai, servis, pukul, lari: laju }) {
  const players = [0, 1].flatMap(t => pola.map(([u, v]) => pemain(t, t ? u : -u, t ? v : -v))), ball = { u: 0, v: 0, y: 1 }, g = { players, ball, score: [0, 0] };
  let tim = 0, dari, ke, waktu = 0, lama = 1, lengkung = 0, gagal = false, tujuan = null, jeda = 1, sentuh = 0, terakhir = null, giliran = 0, jenis = '';
  const sisi = t => t ? 1 : -1;
  /** Terbangkan bola ke sisi t, sejauh d dari net; pemain terdekat menyongsong. */
  function terbang(t, { d, v, y, T, h, gaya, lompat = false, luput = 0, nama = '' }) { dari = { ...ball }; gagal = rnd() < luput; ke = { u: sisi(t) * d, v, y: gagal ? .1 : y }; waktu = 0; lama = T; lengkung = h; if (Math.sign(dari.u) !== sisi(t)) { const k = Math.abs(dari.u) / (Math.abs(dari.u) + d); lengkung = Math.max(h, (net + .15 - dari.y - (ke.y - dari.y) * k) / (4 * k * (1 - k))); } // selalu lewat di atas net
    jenis = nama; tim = t; tujuan = players.filter(p => p.team === t && p !== terakhir).sort((a, b) => jarak(a, ke) - jarak(b, ke))[0]; tujuan.siap = { gaya, lompat }; }
  function mulai(t) { terakhir = null; sentuh = 0; giliran++; const p = players.filter(q => q.team === t)[giliran % pola.length], s = servis(rnd); g.pelayan = p; p.u = sisi(t) * s.dari[0]; p.v = s.dari[1]; p.su = p.sv = 0; p.ayun = .4; p.gaya = s.gaya; Object.assign(ball, { u: p.u, v: p.v, y: s.dari[2] }); terakhir = p; terbang(1 - t, s); }
  let pelayan = 0;
  g.update = dt => {
    if (jeda > 0) { jeda -= dt; ball.y = Math.max(.1, ball.y - 4 * dt); for (const p of players) lari(p, ...p.asal, 2.4, dt); if (jeda <= 0) { if (Math.max(...g.score) >= sampai) g.score = [0, 0]; mulai(pelayan); } return; }
    waktu += dt; const k = Math.min(1, waktu / lama); ball.u = dari.u + (ke.u - dari.u) * k; ball.v = dari.v + (ke.v - dari.v) * k; ball.y = dari.y + (ke.y - dari.y) * k + 4 * lengkung * k * (1 - k);
    for (const p of players) { const t = p === tujuan, jauh = t ? Math.hypot(ke.u - p.u, ke.v - p.v) : 0; lari(p, t ? ke.u + sisi(p.team) * .3 : p.asal[0], t ? ke.v : p.asal[1] + ball.v * .15, t ? batas(jauh / Math.max(.15, lama - waktu) * 1.3, 1, laju) : 2.6, dt); }
    if (tujuan.siap.lompat && lama - waktu < .28 && tujuan.lompat <= 0) { tujuan.lompat = .5; const b = players.filter(p => p.team !== tim).sort((a, c) => Math.abs(a.u) + Math.abs(a.v - ke.v) - Math.abs(c.u) - Math.abs(c.v - ke.v))[0]; if (pola.length > 2) { b.lompat = .5; b.ayun = .45; b.gaya = 'atas'; } }
    if (k < 1) return;
    if (gagal) { g.score[1 - tim]++; pelayan = 1 - tim; jeda = 1.5; return; }
    tujuan.ayun = .35; tujuan.gaya = tujuan.siap.gaya; terakhir = tujuan; sentuh++; const n = pukul(rnd, { sentuh, jenis, ball }); if (n.seberang) sentuh = 0; terbang(n.seberang ? 1 - tim : tim, n);
  };
  return g;
}

export const VOLI = { u: 9, v: 4.5, net: 2.43, sampai: 25 };
export const voli = rnd => reli(rnd, {
  pola: [[2, -3], [2, 0], [2, 3], [6.3, -3], [6.8, 0], [6.3, 3]], net: VOLI.net, sampai: VOLI.sampai, lari: 6.5,
  servis: r => ({ dari: [9.3, (r() - .5) * 5, 2.2], d: 5 + r() * 2.5, v: (r() - .5) * 6.5, y: .85, T: 1.25, h: 2, gaya: 'bawah', luput: .08, nama: 'servis' }),
  pukul: (r, { sentuh }) => sentuh === 1 ? { d: 1.3, v: (r() - .5) * 2, y: 2.15, T: 1.2, h: 2.1, gaya: 'atas' } : sentuh === 2 ? { d: 1.1, v: (r() < .5 ? -1 : 1) * (1.5 + r() * 1.8), y: 2.95, T: 1.15, h: 1.5, gaya: 'smes', lompat: true }
    : r() < .75 ? { seberang: true, d: 5 + r() * 3, v: (r() - .5) * 7.5, y: .8, T: .55, h: .15, gaya: 'bawah', luput: .42, nama: 'smes' } : { seberang: true, d: 3 + r() * 3, v: (r() - .5) * 6, y: .9, T: 1, h: 1, gaya: 'bawah', luput: .12, nama: 'tipu' },
});

export const BADMINTON = { u: 6.7, v: 3.05, net: 1.55, sampai: 21 };
export const badminton = rnd => reli(rnd, {
  pola: [[2.2, -.9], [4.6, .9]], net: BADMINTON.net, sampai: BADMINTON.sampai, lari: 6,
  servis: r => ({ dari: [2.3, .7, 1.1], d: 2.6 + r() * 1.2, v: -.5 - r(), y: 1.3, T: .85, h: 1.1, gaya: 'pukul', luput: .04, nama: 'servis' }),
  pukul: (r, { ball }) => { const c = r(), v = (r() - .5) * 5; if (ball.y > 2 && c < .45) return { seberang: true, d: 4.6 + r() * 1.2, v, y: .85, T: .42, h: .05, gaya: 'pukul', luput: .33 }; if (c < .68) return { seberang: true, d: 1.5 + r() * .8, v, y: 1, T: .95, h: 1.3, gaya: 'pukul', luput: .1 }; return { seberang: true, d: 4.8 + r() * 1.3, v, y: 2.45, T: 1.5, h: 3.6, gaya: 'smes', luput: .05 }; },
});

/** Basket 5 lawan 5. Tim 0 menyerang ke arah u positif; bertahan satu lawan satu. */
export const BASKET = { u: 14, v: 7.5, ring: 12.425, tinggi: 3.05, sampai: 21 };
export function basket(rnd) {
  const B = BASKET, TITIK = [[8, 0], [6.2, -5], [6.2, 5], [2, -3], [4.2, 2.8]], arah = t => t ? -1 : 1; // TITIK: [jarak dari ring, samping] saat menyerang
  const players = [0, 1].flatMap(t => TITIK.map(([d, v], i) => pemain(t, arah(t) * (B.ring - d) * .3, v, { peran: i, gaya: 'lari' }))), ball = { u: 0, v: 0, y: 1 }, g = { players, ball, score: [0, 0] };
  let serang = 0, owner = players[0], timer = 1, operan = 0, terobos = false, lempar = null, denyut = 0; const ring = t => arah(t) * B.ring, regu = t => players.filter(p => p.team === t);
  const pegang = p => { if (p.team !== serang) { serang = p.team; operan = 0; } owner = p; terobos = false; timer = .7 + rnd() * 1.1; };
  const terbang = (ke, T, h, lalu) => { lempar = { dari: { ...ball }, ke, T, h, lalu, t: 0 }; owner = null; };
  const terdekat = (list, u, v) => list.sort((a, b) => Math.hypot(a.u - u, a.v - v) - Math.hypot(b.u - u, b.v - v))[0];
  function oper(p) { const teman = regu(serang).filter(q => q !== p), q = teman[Math.floor(rnd() * teman.length)], d = jarak(p, q), potong = rnd() < .06; operan++; p.ayun = .35; p.gaya = 'tangkap'; const r = potong ? players[(1 - serang) * 5 + q.peran] : q; lempar = null; terbang({ u: r.u + r.su * .25, v: r.v + r.sv * .25, y: 1.2, kejar: r }, Math.max(.25, d / 11), .35, () => pegang(r)); }
  function tembak(p) {
    const t = serang, d = Math.hypot(ring(t) - p.u, p.v), masuk = rnd() < .78 - d * .045, u = ring(t); p.lompat = .5; p.ayun = .5; p.gaya = 'atas'; ball.y = 2.3;
    terbang({ u: masuk ? u : u + arah(t) * .25, v: masuk ? 0 : (rnd() - .5) * .6, y: B.tinggi + .05 }, .7 + d * .05, .7 + d * .13, () => {
      if (masuk) { g.score[t] += d > 6.75 ? 3 : 2; terbang({ u, v: 0, y: .12 }, .5, 0, () => { if (Math.max(...g.score) >= B.sampai) g.score = [0, 0]; pegang(terdekat(regu(1 - t), u, 0)); }); }
      else { const ke = { u: u - arah(t) * (1 + rnd() * 2.5), v: (rnd() - .5) * 5, y: 1.6 }; terbang(ke, .65, .5, () => { const p = terdekat(regu(rnd() < .7 ? 1 - t : t), ke.u, ke.v); p.lompat = .4; p.gaya = 'atas'; p.ayun = .3; pegang(p); }); }
    });
  }
  g.update = dt => {
    denyut += dt; const s = arah(serang);
    if (lempar) { const l = lempar, ke = l.ke.kejar ? { u: l.ke.kejar.u, v: l.ke.kejar.v, y: l.ke.y } : l.ke; l.t += dt; const k = Math.min(1, l.t / l.T); ball.u = l.dari.u + (ke.u - l.dari.u) * k; ball.v = l.dari.v + (ke.v - l.dari.v) * k; ball.y = l.dari.y + (ke.y - l.dari.y) * k + 4 * l.h * k * (1 - k); if (k === 1) { lempar = null; l.lalu(); } }
    for (const p of players) {
      const [d, v] = TITIK[p.peran], lawan = players[(1 - p.team) * 5 + p.peran]; let u, w, laju = 4.2;
      if (p.team === serang) { const goyang = Math.sin(denyut * .8 + p.peran * 2.1); u = s * (B.ring - d + goyang * .7); w = v + Math.cos(denyut * .7 + p.peran) * .8; if (p === owner && terobos) { u = s * (B.ring - 1.3); w = p.v * .6; laju = 4.8; } }
      else { const a = ring(1 - p.team), x = Math.hypot(a - lawan.u, lawan.v) || 1; u = lawan.u + (a - lawan.u) / x * 1.1; w = lawan.v - lawan.v / x * 1.1; laju = 4.5; }
      for (const o of players) if (o !== p) { const j = jarak(o, p); if (j < .8 && j > .01) { u += (p.u - o.u) / j * (.8 - j) * 2; w += (p.v - o.v) / j * (.8 - j) * 2; } }
      lari(p, batas(u, -B.u + .3, B.u - .3), batas(w, -B.v + .3, B.v - .3), laju, dt);
    }
    if (!owner) return; const p = owner, h = Math.hypot(p.su, p.sv), hu = h > .4 ? p.su / h : s, hv = h > .4 ? p.sv / h : 0, k = Math.min(1, dt * 16), ke = Math.hypot(ring(serang) - p.u, p.v);
    ball.u += (p.u + hu * .35 - hv * .2 - ball.u) * k; ball.v += (p.v + hv * .35 + hu * .2 - ball.v) * k; ball.y += (.12 + Math.abs(Math.sin(denyut * 6)) * .8 - ball.y) * k;
    const siap = terobos ? ke < 2.2 : p.u * s > B.ring - TITIK[p.peran][0] - 1.6; if (siap) timer -= dt; // baru bermain setelah sampai daerah lawan
    if (timer > 0 && !(terobos && siap)) return; if (terobos || operan > 3) return tembak(p); const c = rnd(); if (c < .55) oper(p); else if (c < .78) { terobos = true; timer = .1; } else tembak(p);
  };
  return g;
}

/** Tenis meja tunggal; bola memantul sekali di meja lawan sebelum dipukul balik. */
export const TENIS_MEJA = { u: 1.37, v: .7625, meja: .76, net: .1525, sampai: 11 };
export function tenisMeja(rnd) {
  const M = TENIS_MEJA, players = [0, 1].map(t => pemain(t, t ? 2.1 : -2.1, 0, { gaya: 'bet' })), ball = { u: 0, v: 0, y: 1 }, g = { players, ball, score: [0, 0] }, sisi = t => t ? 1 : -1;
  let ruas = [], jeda = .8, servis = 0, penerima = 1, luput = false;
  function pukul(t) { // dari pemain t: terbang ke meja lawan, lalu memantul ke penerima
    const s = sisi(1 - t), p = players[t], dari = { ...ball }, v = (rnd() - .5) * 1.1, pantul = { u: s * (.55 + rnd() * .65), v, y: M.meja + .02 }, keras = rnd() < .3, arah = v + (v - dari.v) * .45; p.ayun = .3; penerima = 1 - t; luput = rnd() < (keras ? .3 : .09);
    const k = Math.abs(dari.u) / (Math.abs(dari.u) + Math.abs(pantul.u)), perlu = (M.meja + M.net + .06 - dari.y - (pantul.y - dari.y) * k) / (4 * k * (1 - k)), tiba = { u: s * (luput ? 3.2 : 1.9 + rnd() * .4), v: batas(arah * (luput ? 1.6 : 1), -1.6, 1.6), y: luput ? .5 : .95 + rnd() * .15 };
    ruas = [{ a: dari, b: pantul, T: keras ? .3 : .45, h: Math.max(keras ? .05 : .16, perlu), t: 0 }, { a: pantul, b: tiba, T: luput ? .4 : .34, h: .1, t: 0 }];
  }
  g.update = dt => {
    const tuju = ruas.at(-1)?.b; for (const p of players) { const t = jeda <= 0 && tuju && p.team === penerima; lari(p, sisi(p.team) * (t && !luput ? Math.abs(tuju.u) + .25 : 2.1), t ? tuju.v * (luput ? .5 : 1) + sisi(p.team) * .25 : 0, 3.4, dt); }
    if (jeda > 0) { jeda -= dt; ball.y = Math.max(.02, ball.y - 3 * dt); if (jeda <= 0) { if (Math.max(...g.score) >= M.sampai) g.score = [0, 0]; const p = players[servis]; Object.assign(ball, { u: p.u * .85, v: p.v, y: 1.05 }); pukul(servis); } return; }
    const r = ruas[0]; r.t += dt; const k = Math.min(1, r.t / r.T); for (const s of ['u', 'v', 'y']) ball[s] = r.a[s] + (r.b[s] - r.a[s]) * k; ball.y += 4 * r.h * k * (1 - k); if (k < 1) return;
    ruas.shift(); if (ruas.length) return; if (luput) { g.score[1 - penerima]++; if ((g.score[0] + g.score[1]) % 2 === 0) servis = 1 - servis; jeda = 1.3; } else pukul(penerima);
  };
  return g;
}

/** Catur: memainkan ulang tiga partai pendek terkenal, langkah demi langkah. Skor = jumlah kemenangan. */
const PARTAI = [ // pemenang 0 = putih, 1 = hitam
  [0, 'e2e4 e7e5 g1f3 d7d6 d2d4 c8g4 d4e5 g4f3 d1f3 d6e5 f1c4 g8f6 f3b3 d8e7 b1c3 c7c6 c1g5 b7b5 c3b5 c6b5 c4b5 b8d7 e1c1 a8d8 d1d7 d8d7 h1d1 e7e6 b5d7 f6d7 b3b8 d7b8 d1d8'],
  [0, 'e2e4 e7e5 g1f3 d7d6 f1c4 c8g4 b1c3 g7g6 f3e5 g4d1 c4f7 e8e7 c3d5'], [1, 'f2f3 e7e5 g2g4 d8h4'],
].map(([menang, l]) => [menang, l.split(' ')]);
export const PETAK = .05;
export function catur(rnd) {
  const players = [0, 1].map(t => pemain(t, t ? .62 : -.62, 0, { gaya: 'catur', duduk: true })), g = { players, ball: { u: 0, v: 0, y: 0 }, score: [0, 0], bidak: [], ubah: true }; let putih = 0, partai, n = 0, pikir = 0, gerak = [], selesai = 0;
  const kotak = (f, r) => { const s = putih ? -1 : 1; return [(r - 3.5) * PETAK * s, (f - 3.5) * PETAK * s]; }; // baris 1 di sisi pemain putih
  function susun() { g.bidak = []; for (const c of [0, 1]) for (let f = 0; f < 8; f++) for (const [jenis, r] of [['BKGMRGKB'[f], c ? 7 : 0], ['P', c ? 6 : 1]]) { const [u, v] = kotak(f, r); g.bidak.push({ jenis, c, f, r, u, v, y: 0, hidup: true }); } partai = PARTAI[Math.floor(rnd() * PARTAI.length)]; n = 0; pikir = 1 + rnd() * 3; g.ubah = true; } // B benteng, K kuda, G gajah, M menteri, R raja, P pion
  const pindah = (b, f, r) => { const [u, v] = kotak(f, r); b.f = f; b.r = r; gerak.push({ b, u0: b.u, v0: b.v, u, v, t: 0 }); };
  susun();
  g.update = dt => {
    for (const p of players) p.ayun = Math.max(0, p.ayun - dt); g.ubah = gerak.length > 0;
    for (const m of gerak) { m.t = Math.min(1, m.t + dt / .6); const k = m.t * m.t * (3 - 2 * m.t); m.b.u = m.u0 + (m.u - m.u0) * k; m.b.v = m.v0 + (m.v - m.v0) * k; m.b.y = Math.sin(k * Math.PI) * .07; if (m.t === 1) { const makan = g.bidak.find(b => b !== m.b && b.hidup && b.f === m.b.f && b.r === m.b.r); if (makan) makan.hidup = false; } } gerak = gerak.filter(m => m.t < 1);
    if (selesai > 0) { selesai -= dt; if (selesai <= 0) { putih = 1 - putih; susun(); } return; }
    if ((pikir -= dt) > 0 || gerak.length) return; const l = partai[1][n]; if (!l) { g.score[partai[0] ? 1 - putih : putih]++; selesai = 4; return; }
    const [a, b, c, d] = [l.charCodeAt(0) - 97, +l[1] - 1, l.charCodeAt(2) - 97, +l[3] - 1], x = g.bidak.find(q => q.hidup && q.f === a && q.r === b); pindah(x, c, d); if (x.jenis === 'R' && Math.abs(a - c) === 2) pindah(g.bidak.find(q => q.hidup && q.r === b && q.f === (c < a ? 0 : 7)), c < a ? 3 : 5, b); // rokade
    const p = players[n % 2 ? 1 - putih : putih]; p.ayun = .6; n++; pikir = 1.2 + rnd() * 3.5;
  };
  return g;
}
