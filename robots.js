// Robot dan alat bengkel kecil, dipakai di Lab IoT & robotika serta di dome mode robotika.
import * as THREE from 'three';

export function createRobots({ add, T, c }) {
  /** Kumpulan balok/silinder dalam koordinat lokal, dipasang di (x, y, z) dengan arah hadap yaw (0 = +z). */
  const kit = (x, y, z, yaw) => {
    const at = T(x, y, z, yaw);
    return {
      box: (w, h, d, a, b, e, m, tilt = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (tilt) g.rotateX(tilt); g.translate(a, b, e); add(g, m, at); },
      rod: (r, h, a, b, e, m, axis = 'y') => { const g = new THREE.CylinderGeometry(r, r, h, 14); if (axis === 'x') g.rotateZ(Math.PI / 2); if (axis === 'z') g.rotateX(Math.PI / 2); g.translate(a, b, e); add(g, m, at); },
    };
  };
  return {
    /** Robot beroda dengan sensor di depan. */
    rover(x, y, z, yaw, m = c.fabric) {
      const { box, rod } = kit(x, y, z, yaw);
      box(.2, .06, .28, 0, .08, 0, m); box(.13, .05, .14, 0, .135, -.03, c.dark); box(.15, .05, .02, 0, .13, .14, c.board); for (const s of [-.04, .04]) rod(.018, .015, s, .13, .152, c.dark, 'z');
      for (const s of [-1, 1]) for (const e of [-.09, .09]) rod(.055, .03, s * .125, .055, e, c.dark, 'x');
    },
    /** Lengan robot meja, tinggi ± 55 cm. */
    arm(x, y, z, yaw, m = c.fabric) {
      const { box, rod } = kit(x, y, z, yaw);
      rod(.1, .05, 0, .025, 0, c.dark); rod(.06, .1, 0, .1, 0, m); box(.06, .28, .06, 0, .27, .05, m, .35); rod(.045, .09, 0, .4, .1, c.dark, 'x'); box(.05, .05, .26, 0, .38, .22, m, .15); box(.07, .03, .03, 0, .34, .35, c.dark); for (const s of [-.03, .03]) box(.012, .07, .02, s, .3, .36, c.steel);
    },
    /** Printer 3D dengan benda cetak setengah jadi. */
    printer(x, y, z, yaw) {
      const { box, rod } = kit(x, y, z, yaw);
      box(.42, .05, .42, 0, .025, 0, c.dark); for (const a of [-.19, .19]) for (const e of [-.19, .19]) box(.025, .45, .025, a, .27, e, c.steel); box(.42, .03, .42, 0, .5, 0, c.dark); box(.36, .02, .03, 0, .3, 0, c.steel); box(.06, .07, .06, .05, .27, 0, c.dark); box(.28, .012, .28, 0, .08, 0, c.steel); rod(.05, .1, .03, .135, 0, c.fabric); box(.12, .05, .01, 0, .05, .215, c.screen);
    },
    /** Drone empat baling-baling. */
    drone(x, y, z, yaw) {
      const { box, rod } = kit(x, y, z, yaw);
      box(.2, .07, .26, 0, 0, 0, c.dark); box(.08, .05, .05, 0, -.05, .1, c.lamp); for (const a of [-1, 1]) for (const e of [-1, 1]) { rod(.015, .3, a * .2, .01, e * .2, c.steel, 'x'); rod(.02, .05, a * .27, .03, e * .2, c.dark); rod(.15, .008, a * .27, .06, e * .2, c.blade); }
    },
    laptop(x, y, z, yaw) { const { box } = kit(x, y, z, yaw); box(.32, .015, .22, 0, .01, 0, c.steel); box(.32, .21, .012, 0, .115, -.13, c.dark, -.2); box(.29, .18, .006, 0, .116, -.121, c.screen, -.2); },
  };
}
