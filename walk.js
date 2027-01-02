// Mode jalan, sudut orang pertama atau orang ketiga: WASD/panah + seret untuk menengok; joystick di layar sentuh.
import * as THREE from 'three';
import { LEVEL, STAIR, SPIRAL, blockers, options } from './campus.js';

const RADIUS = .24, EYE = 1.62, SPEED = 2.6, BOOM = 3.1; // BOOM: jarak kamera orang ketiga di belakang tokoh
const segDist = ([[ax, az], [bx, bz]], x, z) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - ax - t * dx, z - az - t * dz); };

const inPoly = (pts, x, z) => {
  let hit = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, zi] = pts[i], [xj, zj] = pts[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) hit = !hit;
  }
  return hit;
};
const inRect = ([x0, x1, z0, z1], x, z) => x >= x0 && x <= x1 && z >= z0 && z <= z1;

/** areas: (lantai, kembar) => { rects, polys } = daerah yang boleh dipijak. geser(x) = jarak geser Gedung 2 bila x di sana, selain itu 0: di Gedung 2 denah, tangga, dan perabot Gedung 1 dipakai lagi dengan posisi yang digeser. Lantai 1 tetap memakai posisi sebenarnya. */
export function createWalk({ phaseOn, steps = () => null, flight, camera, canvas, stick, areas, rise, geser = () => 0, roomAt, zoneName, onZone, onExit, avatar, clearance, onView = () => {} }) {
  const keys = new Set(), pos = { x: 0, z: 0 }, joy = { x: 0, y: 0 };
  let active = false, floor = 1, yaw = 0, pitch = 0, drag = null, room, zone, eye = 0, climb = 0, spin = null, step = null; // step: jarak naik di tangga luar, null = tidak di sana; spin: posisi di tangga putar dalam putaran (0 = lantai 1, terakhir = atap); climb: lantai bawah dari tangga yang sedang dinaiki, 0 = tidak di tangga

  let third = false, boom = BOOM, facing = 0; const back = new THREE.Vector3(), head = new THREE.Vector3(); // facing: arah hadap tokoh
  /** Ganti sudut pandang orang pertama / orang ketiga. */
  function setThird(on) { third = on; pitch = on ? -.2 : 0; boom = .3; if (active) { lens(); facing = yaw + Math.PI; avatar.root.visible = false; } onView(on); }
  const lens = () => { camera.fov = third ? 58 : 68; camera.near = .08; camera.updateProjectionMatrix(); };
  /** Kamera di belakang kepala tokoh; mendekat seketika saat ada tembok, menjauh lagi perlahan. */
  function follow(dt, x0, z0) {
    const dx = pos.x - x0, dz = pos.z - z0, moved = Math.hypot(dx, dz);
    if (moved > .001) { const want = Math.atan2(dx, dz); facing += Math.atan2(Math.sin(want - facing), Math.cos(want - facing)) * Math.min(1, dt * 12); }
    avatar.place(pos.x, eye, pos.z, facing, moved, dt);
    head.set(pos.x, eye + EYE, pos.z); back.set(Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
    const room = clearance(head, back, BOOM); boom = room < boom ? room : boom + (room - boom) * Math.min(1, dt * 5);
    camera.position.copy(back).multiplyScalar(boom).add(head); camera.position.y = Math.max(camera.position.y, eye + .35);
    avatar.root.visible = boom > .75; // terlalu dekat: tokohnya disembunyikan supaya tidak menutupi pandangan
  }

  /** Nomor lantai atap, naik sesuai jumlah lantai tambahan. */
  const top = () => 4 + options.up;
  const free = (x, z, only) => { // only: di atas tangga masjid, hanya pagar tangganya yang menghalangi, bukan kendaraan di bawahnya
    const g = floor > 1 ? geser(x) : 0, a = areas(floor, g !== 0), px = pos.x - g; x -= g;
    if (!a.rects.some(r => inRect(r, x, z)) && !a.polys.some(p => inPoly(p, x, z))) return false;
    if (a.lines?.some(l => segDist(l, x, z) < .42)) return false; // pagar & benteng
    const near = ([x0, x1, z0, z1], x, z) => x > x0 - RADIUS && x < x1 + RADIUS && z > z0 - RADIUS && z < z1 + RADIUS;
    // perabot teras hanya menghalangi bila ditampilkan, dan tidak mengurung pemain yang sedang berdiri di tempatnya
    return !(floor === top() ? blockers.roof : blockers[floor]).some(b => phaseOn(b.phase) && phaseOn(b.dan) && (!only || b.phase === only) && near(b, x, z) && !(b.optional && (!options.teras || near(b, px, pos.z))));
  };
  /* Tangga U: jalur A (dekat zA) naik menjauhi koridor, jalur B (dekat zB) berbalik ke lantai atas. */
  const onStair = (x, z) => (x -= geser(x)) > STAIR.x0 && x < STAIR.x2 && z > STAIR.zB && z < STAIR.zA;
  function ground() {
    if (step !== null) return flight.height(step);
    if (spin !== null) return Math.max(0, Math.min(top() - 1, spin)) * 4.3;
    if (!climb) return LEVEL[floor].y + rise(floor, pos.x, pos.z);
    const px = pos.x - geser(pos.x), lo = LEVEL[climb].y, hi = LEVEL[climb + 1].y, part = STAIR.first[climb] / 22, k = pos.z > STAIR.mid ? (px - STAIR.x0) / (STAIR.x1 - STAIR.x0) : (STAIR.x1 - px) / STAIR.run2[climb], t = Math.max(0, Math.min(1, k));
    return lo + (hi - lo) * (pos.z > STAIR.mid ? part * t : part + (1 - part) * t);
  }
  /* Tangga putar: satu putaran penuh = satu lantai; pintu tiap lantai menghadap gedung (+z). */
  const pusat = x => SPIRAL.x + geser(x), polar = (x, z) => ({ r: Math.hypot(x - pusat(x), z - SPIRAL.z), a: Math.atan2(x - pusat(x), z - SPIRAL.z) });
  function moveSpiral(x, z) {
    const cx = pusat(pos.x), from = polar(pos.x, pos.z); let { r, a } = polar(x, z);
    if (spin === null) {
      if (Math.abs(a) > SPIRAL.door) return;
      spin = floor - 1 + a / (2 * Math.PI); pos.x = x; pos.z = z; yaw = a - Math.PI / 2; return; // arahkan pandangan ke arah naik
    }
    if (r > SPIRAL.r - .06 && Math.abs(a) < SPIRAL.door && Math.abs(spin - Math.round(spin)) < .1 && r - from.r > .6 * Math.hypot(x - pos.x, z - pos.z)) { floor = Math.round(spin) + 1; spin = null; pos.x = cx + Math.sin(a) * (SPIRAL.r + .02); pos.z = SPIRAL.z + Math.cos(a) * (SPIRAL.r + .02); return; }
    const da = Math.atan2(Math.sin(a - from.a), Math.cos(a - from.a)), next = spin + da / (2 * Math.PI);
    if (Math.abs(da) > .6 || next < -.08 || next > top() - .92) return;
    r = Math.max(.42, Math.min(SPIRAL.r - .06, r)); spin = next; yaw += da;
    pos.x = cx + Math.sin(a) * r; pos.z = SPIRAL.z + Math.cos(a) * r;
  }
  /* Tangga luar: masuk dari kaki (halaman) atau dari bordes balkon lantai 2. */
  function enterFlight(x, z) {
    if (climb || spin !== null || floor > 2) return false;
    const q = flight.project(x - geser(x), z), side = flight.point(q.d).w - .3;
    if (Math.abs(q.o) > side || !(floor === 1 ? q.d > -.42 && q.d < .3 : q.d < flight.len + .2 && q.d > flight.len - .3)) return false;
    step = q.d; pos.x = x; pos.z = z; return true;
  }
  function moveFlight(x, z) {
    const g = geser(pos.x), q = flight.project(x - g, z, step);
    if (q.d < -.5 || q.d > flight.len + .3) {
      const f = q.d < 0 ? 1 : 2, was = floor; floor = f;
      if (free(x, z)) { step = null; pos.x = x; pos.z = z; } else floor = was;
      return;
    }
    const lim = flight.point(q.d).w - .35, p = flight.point(q.d, Math.max(-lim, Math.min(lim, q.o)));
    step = q.d; floor = 1; pos.x = p.x + g; pos.z = p.z;
  }
  const outside = () => step === null && !climb && spin === null && floor === 1 && rise(1, pos.x, pos.z) < -.4;
  function move(x, z) {
    if (step !== null) return moveFlight(x, z);
    if (enterFlight(x, z)) return;
    const s = steps(x, z, floor), was = steps(pos.x, pos.z, floor); // tangga masjid: dihitung sebagai lantai bawahnya (lo) sampai puncaknya, lalu pindah ke lantai di atasnya
    if (s !== null) {
      if (was === null && (floor === s.lo ? s.s > .15 : s.s < .85)) return; // hanya lewat kaki atau puncaknya
      const f = floor; floor = s.lo; if (!free(x, z, s.s > .3 ? s.only ?? 'T' : null)) { floor = f; return; } pos.x = x; pos.z = z; return;
    }
    if (was !== null && was.s > .85 && floor === was.lo) { floor++; if (!free(x, z)) { floor--; return; } pos.x = x; pos.z = z; return; }
    const near = polar(x, z), lx = x - geser(x);
    if (spin !== null || near.r < SPIRAL.r) return moveSpiral(x, z);
    if (near.r < SPIRAL.fin + .24 && Math.abs(near.a) > SPIRAL.door) return; // sirip luar tangga putar
    if (onStair(x, z) && !(floor === 1 && !climb && (z < STAIR.mid || lx > 6))) { // di lantai 1, bawah jalur B dan bordes adalah lorong ke toilet
      if (lx > STAIR.x2 - RADIUS || z < STAIR.zB + .15 || z > STAIR.zA - .15 || (lx < STAIR.x1 && Math.abs(z - STAIR.mid) < .12)) return;
      if (!climb) { const lower = z > STAIR.mid ? floor : floor - 1; if (lower < 1 || lower > top() - 2) return; climb = lower; }
    } else {
      if (climb) { if (lx > STAIR.x0) return; floor = pos.z > STAIR.mid ? climb : climb + 1; climb = 0; }
      if (!free(x, z)) return;
    }
    pos.x = x; pos.z = z;
  }
  function place(f, [x, z], look) {
    floor = f; pos.x = x; pos.z = z; pitch = 0; zone = undefined; climb = 0; spin = null; step = null; eye = ground();
    yaw = Math.atan2(x - look[0], z - look[1]); facing = yaw + Math.PI; boom = .3; pitch = third ? -.2 : 0;
  }
  function enter(f, spawn, look) {
    place(f, spawn, look); active = true;
    camera.rotation.order = 'YXZ'; lens();
    canvas.focus({ preventScroll: true });
  }
  function exit() {
    if (!active) return;
    active = false; avatar.root.visible = false; keys.clear(); drag = null; joy.x = joy.y = 0;
    camera.fov = 48; camera.near = .3; camera.updateProjectionMatrix(); onExit();
  }

  const MOVE = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], KeyD: [1, 0], ArrowLeft: 'turn', ArrowRight: 'turn', ShiftLeft: [0, 0], ShiftRight: [0, 0] };
  addEventListener('keydown', e => {
    if (!active) return;
    if (e.code === 'Escape') return exit();
    if (e.code === 'KeyV' && !e.repeat && !e.ctrlKey && !e.metaKey) return setThird(!third);
    if (MOVE[e.code] && !e.ctrlKey && !e.metaKey) { keys.add(e.code); e.preventDefault(); }
  });
  addEventListener('keyup', e => keys.delete(e.code));
  addEventListener('blur', () => keys.clear());
  canvas.addEventListener('pointerdown', e => { if (active && !drag) { drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); } });
  canvas.addEventListener('pointermove', e => {
    if (!active || drag?.id !== e.pointerId) return;
    yaw += (e.clientX - drag.x) * .0042; pitch = Math.max(-1.2, Math.min(third ? .35 : 1.2, pitch + (e.clientY - drag.y) * .0042));
    drag.x = e.clientX; drag.y = e.clientY;
  });
  for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, e => { if (drag?.id === e.pointerId) drag = null; });

  const knob = stick.firstElementChild;
  let joyId = null;
  const joyMove = e => {
    const r = stick.getBoundingClientRect(), R = r.width / 2;
    let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R; const l = Math.max(1, Math.hypot(x, y));
    joy.x = x / l; joy.y = -y / l; knob.style.translate = `${joy.x * R * .55}px ${-joy.y * R * .55}px`;
  };
  stick.addEventListener('pointerdown', e => { joyId = e.pointerId; stick.setPointerCapture(joyId); joyMove(e); });
  stick.addEventListener('pointermove', e => { if (e.pointerId === joyId) joyMove(e); });
  for (const t of ['pointerup', 'pointercancel']) stick.addEventListener(t, e => { if (e.pointerId === joyId) { joyId = null; joy.x = joy.y = 0; knob.style.translate = '0 0'; } });

  function update(dt) {
    let sx = joy.x, sy = joy.y; const x0 = pos.x, z0 = pos.z;
    for (const k of keys) { const m = MOVE[k]; if (m === 'turn') yaw += (k === 'ArrowLeft' ? 1 : -1) * dt * 1.9; else { sx += m[0]; sy += m[1]; } }
    const l = Math.max(1, Math.hypot(sx, sy)), fast = (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 1.8 : 1) * (outside() ? 1.5 : 1), d = SPEED * fast * dt / l; // di halaman langkahnya lebih cepat
    const dx = (-Math.sin(yaw) * sy + Math.cos(yaw) * sx) * d, dz = (-Math.cos(yaw) * sy - Math.sin(yaw) * sx) * d;
    if (step !== null) { if (dx || dz) moveFlight(pos.x + dx, pos.z + dz); }
    else if (spin !== null) { if (dx || dz) moveSpiral(pos.x + dx, pos.z + dz); } else {
    if (dx) move(pos.x + dx, pos.z); // sumbu terpisah supaya bisa menyusuri dinding
    if (dz && spin === null && step === null) move(pos.x, pos.z + dz);
    }
    eye += (ground() - eye) * Math.min(1, dt * 12); // naik undakan dengan halus
    if (third) follow(dt, x0, z0); else camera.position.set(pos.x, eye + EYE, pos.z); camera.rotation.set(pitch, yaw, 0);
    room = climb || spin !== null || step !== null ? null : roomAt(floor, pos.x, pos.z) ?? null;
    const name = zoneName(room, floor, step !== null ? 'luar' : spin !== null ? 'putar' : climb > 0, pos.x, pos.z);
    if (name !== zone) { zone = name; onZone(name); }
  }
  return { pos, ground: (f, x, z) => LEVEL[f].y + rise(f, x, z), enter, exit, update, setThird, get third() { return third; }, free, setFloor: f => { floor = f; }, get onFlight() { return step !== null; }, get active() { return active; }, get floor() { return floor; } };
}
