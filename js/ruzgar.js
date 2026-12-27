// Rüzgâr alanı ve ip çözücü: saç kılavuzları, örgüler ve kurdele uçları aynı alanda savrulur.
// Uzay: metre, x sağ, y yukarı, z kameraya doğru.
export const alan = {
  x: 0, y: .8, vx: 0, vy: 0,          // imlecin düzlemdeki yeri ve hızı (m/s)
  ex: 0, ey: 0,                       // yumuşatılmış esinti yönü
  uf: { x: 0, y: 0, g: 0 },           // üfleme: merkez ve kalan güç
  t: 0,
  guncelle(dt, yuzX, yuzY) {
    this.t += dt; const s = Math.exp(-dt * 5); this.vx *= s; this.vy *= s; this.uf.g *= Math.exp(-dt * 1.7);
    // imleç bir vantilatör gibi: bulunduğu yandan yüze doğru eser
    const dx = yuzX - this.x, dy = yuzY - this.y, u = Math.hypot(dx, dy) + .06, k = .30 + .16 * Math.sin(this.t * .42) * Math.sin(this.t * .27 + 1), a = 1 - Math.exp(-dt * 1.1); // meltem: hafif ve yavaş değişen
    this.ex += (dx / u * k + this.vx * .22 - this.ex) * a; this.ey += (dy / u * k * .35 + this.vy * .14 - this.ey) * a;
  },
  // p noktasındaki kuvvet (ivme)
  kuvvet(px, py, pz, o) {
    const t = this.t, n = Math.sin(px * 13 - t * 1.15 + py * 7) + .35 * Math.sin(py * 18 + t * 1.5 + pz * 10), m = Math.sin(px * 9 + t * .85 - py * 11);
    const g0 = .06 + .8 * Math.abs(this.ex); let fx = this.ex * (.85 + .35 * n) + .06 * m, fy = this.ey * 1.1 + .40 * m * g0 + Math.abs(this.ex) * .18, fz = .5 * n * g0;
    const dx = px - this.x, dy = py - this.y, g = Math.exp(-(dx * dx + dy * dy) / .022);
    fx += this.vx * g * 3.6; fy += this.vy * g * 3.2; fz += Math.hypot(this.vx, this.vy) * g * 1.1;
    if (this.uf.g > .01) { const ux = px - this.uf.x, uy = py - this.uf.y, r = Math.hypot(ux, uy) + .03, q = this.uf.g * Math.exp(-r * r / .09); fx += ux / r * q; fy += (uy / r + .45) * q; fz += q * .3 * n; }
    o[0] = fx; o[1] = fy; o[2] = fz;
  }
};
const f = [0, 0, 0];
// aynı düğüm sayılı ip kümesi. dinlenme: Float32Array(ip*dugum*3), bas: her düğümün başa bağlılığı (0..1)
export class Ipler {
  constructor(ip, dugum, din, { sert, hafif, sonum = 3.2, bagli, derin = .006, uzama = 3, on = 0, ks = null, ilk = 0, dik = 1 }) {
    Object.assign(this, { ip, dugum, din, sert, hafif, sonum, bagli, derin, uzama, on, ks, ilk, dik }); this.p = Float32Array.from(din); this.o = Float32Array.from(din); this.hd = Float32Array.from(din); this.b = new Float32Array(ip * dugum);
    for (let i = 0; i < ip; i++) for (let j = 1; j < dugum; j++) { const a = (i * dugum + j) * 3; this.b[i * dugum + j] = Math.hypot(din[a] - din[a - 3], din[a + 1] - din[a - 2], din[a + 2] - din[a - 1]); }
  }
  // R: başın 3x3 dönüşü (satır), pv: dönme merkezi
  hedef(R, pv) {
    const { din, hd, bagli, dugum } = this;
    for (let k = 0, n = din.length / 3; k < n; k++) { const w = bagli[k % dugum], a = k * 3, x = din[a] - pv[0], y = din[a + 1] - pv[1], z = din[a + 2] - pv[2];
      hd[a] = din[a] + w * (pv[0] + R[0] * x + R[1] * y + R[2] * z - din[a]); hd[a + 1] = din[a + 1] + w * (pv[1] + R[3] * x + R[4] * y + R[5] * z - din[a + 1]); hd[a + 2] = din[a + 2] + w * (pv[2] + R[6] * x + R[7] * y + R[8] * z - din[a + 2]); }
  }
  adim(dt) {
    const { ip, dugum, p, o, hd, b, sert, hafif, sonum, derin } = this, s = Math.exp(-sonum * dt), d2 = dt * dt;
    for (let i = 0; i < ip; i++) { const k0 = i * dugum, kat = this.ks ? this.ks[i] : 1;
      p[k0 * 3] = hd[k0 * 3]; p[k0 * 3 + 1] = hd[k0 * 3 + 1]; p[k0 * 3 + 2] = hd[k0 * 3 + 2];
      for (let j = 1; j < dugum; j++) { const a = (k0 + j) * 3, st = sert[j] * kat, h = hafif[j]; alan.kuvvet(p[a], p[a + 1], p[a + 2], f);
        for (let c = 0; c < 3; c++) { const x = p[a + c], v = (x - o[a + c]) * s; o[a + c] = x; p[a + c] = x + v + (st * (hd[a + c] - x) + f[c] * h) * d2; } }
      for (let q = 0; q < this.uzama; q++) for (let j = 1; j < dugum; j++) { const a = (k0 + j) * 3, e = a - 3, dx = p[a] - p[e], dy = p[a + 1] - p[e + 1], dz = p[a + 2] - p[e + 2], u = Math.hypot(dx, dy, dz) || 1e-6, r = (u - b[k0 + j]) / u * (u < b[k0 + j] ? this.dik : 1), w = j === 1 ? 0 : .5;
        p[e] += dx * r * w; p[e + 1] += dy * r * w; p[e + 2] += dz * r * w; p[a] -= dx * r * (1 - w); p[a + 1] -= dy * r * (1 - w); p[a + 2] -= dz * r * (1 - w); }
      for (let j = 1; j < dugum; j++) { const a = (k0 + j) * 3 + 2, m = (this.ilk && j >= this.ilk ? Math.max(hd[a], this.din[a]) : hd[a]) - derin; if (p[a] < m) p[a] = m; else if (this.on && p[a] > hd[a] + this.on && Math.abs(p[a - 2]) < .115 && p[a - 1] < .83) p[a] = hd[a] + this.on; // saç boynun ve omzun önüne geçmez
      } }
  }
}
