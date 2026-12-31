// Arah mata angin model. Diukur dari foto satelit (utara di atas), bisa meleset beberapa derajat.
const RAD = Math.PI / 180;
/** Azimut (derajat dari utara, searah jarum jam) yang ditunjuk sumbu +z (muka gedung) dan +x (sisi gang). */
export const FACING = { z: 326, x: 236 };
/** Arah kiblat dari daerah ini. */
export const QIBLA = 295;
// Dibulatkan ke derajat: cukup untuk matahari, tanpa menyimpan lokasi persis di kode.
const LAT = -7, LNG = 108, ZONE = 105;

/** Vektor mendatar [x, z] di model untuk sebuah azimut. */
export const heading = az => [Math.cos((az - FACING.x) * RAD), Math.cos((az - FACING.z) * RAD)];
/** Azimut dari vektor mendatar di model. */
export const azimuth = (x, z) => FACING.x + Math.atan2(z, x) / RAD;

/** Posisi matahari pada jam WIB: { x, y, z } vektor satuan; y = sinus ketinggian. */
export function sunAt(hour, date = new Date()) {
  const day = (Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - Date.UTC(date.getFullYear(), 0, 0)) / 864e5, b = 2 * Math.PI * (day - 81) / 364;
  const drift = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);          // selisih jam matahari, menit
  const dec = 23.44 * RAD * Math.sin(b), h = (hour - 12 + drift / 60 + (LNG - ZONE) / 15) * 15 * RAD, lat = LAT * RAD;
  const y = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(h);
  const east = -Math.cos(dec) * Math.sin(h), north = Math.sin(dec) * Math.cos(lat) - Math.cos(dec) * Math.sin(lat) * Math.cos(h);
  const [ex, ez] = heading(90), [nx, nz] = heading(0);
  return { x: east * ex + north * nx, y, z: east * ez + north * nz };
}
