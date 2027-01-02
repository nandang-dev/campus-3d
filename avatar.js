// Mode jalan sudut orang ketiga: tokoh yang dikendalikan, dan pemeriksa tembok supaya kameranya tidak menembus bangunan.
import * as THREE from 'three';

/** Mahasiswa dengan ransel. place() menaruh kakinya di (x, y, z); moved = jarak yang baru ditempuh, untuk ayunan langkah. */
export function createAvatar(scene) {
  const root = new THREE.Group(), M = color => new THREE.MeshStandardMaterial({ color, roughness: .85 }); root.visible = false; scene.add(root);
  const jaket = M('#d8392b'), celana = M('#2b3442'), kulit = M('#c68e63'), rambut = M('#1c1511'), tas = M('#24303c'), sepatu = M('#f4f2ec');
  const mesh = (g, m, parent = root) => { const o = new THREE.Mesh(g, m); parent.add(o); return o; };
  mesh(new THREE.CylinderGeometry(.18, .15, .56, 16).scale(1.12, 1, .68).translate(0, 1.1, 0), jaket); mesh(new THREE.CylinderGeometry(.05, .06, .1, 12).translate(0, 1.41, 0), kulit);
  mesh(new THREE.SphereGeometry(.115, 18, 14).translate(0, 1.54, 0), kulit); mesh(new THREE.SphereGeometry(.13, 18, 12, 0, Math.PI * 2, 0, 1.5).rotateX(-.62).translate(0, 1.555, -.012), rambut);
  mesh(new THREE.BoxGeometry(.28, .4, .14).translate(0, 1.13, -.19), tas); mesh(new THREE.BoxGeometry(.2, .15, .04).translate(0, 1.04, -.27), tas);
  const limb = (x, y, parts) => { const o = new THREE.Group(); o.position.set(x, y, 0); for (const [g, m] of parts) mesh(g, m, o); root.add(o); return o; };
  const kaki = s => limb(s * .085, .86, [[new THREE.BoxGeometry(.13, .78, .15).translate(0, -.39, 0), celana], [new THREE.BoxGeometry(.12, .08, .25).translate(0, -.82, .04), sepatu]]);
  const lengan = s => limb(s * .225, 1.35, [[new THREE.CylinderGeometry(.048, .04, .5, 10).translate(0, -.24, 0), jaket], [new THREE.SphereGeometry(.045, 10, 8).translate(0, -.52, 0), kulit]]);
  const [legL, legR, armL, armR] = [kaki(1), kaki(-1), lengan(1), lengan(-1)];
  const bayangan = mesh(new THREE.CircleGeometry(.3, 20).rotateX(-Math.PI / 2).translate(0, .03, 0), new THREE.MeshBasicMaterial({ color: '#101418', transparent: true, opacity: .28, depthWrite: false }));
  let langkah = 0, ayun = 0;
  return {
    root, bayangan,
    place(x, y, z, yaw, moved, dt) {
      const laju = dt ? moved / dt : 0; langkah += moved * 2.6; ayun += (Math.min(.75, laju * .2) - ayun) * Math.min(1, dt * 10);
      const a = Math.sin(langkah) * ayun; legL.rotation.x = a; legR.rotation.x = -a; armL.rotation.x = -a * .8; armR.rotation.x = a * .8;
      root.position.set(x, y + Math.abs(Math.cos(langkah)) * .03 * ayun, z); root.rotation.y = yaw;
    },
  };
}

const SEL = .2, kunci = (x, y, z) => ((Math.floor(x / SEL) + 1024) * 2048 + Math.floor(z / SEL) + 1024) * 256 + Math.floor(y / SEL) + 8;
/** Sel 20 cm yang dilewati permukaan padat satu kelompok lapisan. Tanah dan lantai dasar dilewati. */
function voxel(group) {
  const set = new Set(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (const o of group.children) {
    if (!o.isMesh || o.isInstancedMesh || o.material.transparent || o.position.lengthSq()) continue; // kaca tembus pandang, papan nama terlalu kecil
    const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i += 3) {
      a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2); if (Math.max(a.y, b.y, c.y) < .4) continue;
      const ab = a.distanceTo(b), bc = b.distanceTo(c), ca = c.distanceTo(a), [A, B, C, u, v] = ab * ca <= ab * bc && ab * ca <= bc * ca ? [a, b, c, ab, ca] : ab * bc <= bc * ca ? [b, c, a, bc, ab] : [c, a, b, ca, bc];
      const nu = Math.max(1, Math.ceil(u / .16)), nv = Math.max(1, Math.ceil(v / .16));
      for (let j = 0; j <= nu; j++) for (let k = 0, s = j / nu, n = Math.ceil(nv * (1 - s)); k <= n; k++) { const t = n ? k / n * (1 - s) : 0, y = A.y + (B.y - A.y) * s + (C.y - A.y) * t; if (y > .3) set.add(kunci(A.x + (B.x - A.x) * s + (C.x - A.x) * t, y, A.z + (B.z - A.z) * s + (C.z - A.z) * t)); }
    }
  }
  return set;
}
/** Pemeriksa titik terhalang. list() = kelompok lapisan yang sedang tampil; selnya dihitung sekali saat pertama dibutuhkan. */
export function createOccluder(list) {
  const cache = new Map(), at = new THREE.Vector3();
  const cells = g => { let s = cache.get(g); if (!s) cache.set(g, s = voxel(g)); return s; };
  /** Jarak bebas dari titik p ke arah d (vektor satuan), paling jauh max. */
  return (p, d, max) => {
    const now = list().map(([g, dx]) => [cells(g), g.position.x + dx, g.position.y, g.position.z]).filter(([s]) => s.size);
    for (let r = .3; r <= max; r += .1) { at.copy(d).multiplyScalar(r).add(p); if (now.some(([s, x, y, z]) => s.has(kunci(at.x - x, at.y - y, at.z - z)))) return Math.max(.2, r - .25); }
    return max;
  };
}
