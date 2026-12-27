// Ortak filiz çizimi: gövde ve iki yaprak. Yollar toplu çizilsin diye dolgu ve çizgi ayrı Path2D'lere eklenir.
window.filizEkle = (govde, yaprak, x, y, b, e) => {
  const ux = x + e * b, uy = y - b, mx = x + e * b * 0.25, my = y - b * 0.55, k = b * 0.42;
  govde.moveTo(x, y); govde.quadraticCurveTo(mx, my, ux, uy);
  for (const s of [-1, 1]) {
    const lx = ux + s * k, ly = uy - k * (0.62 - s * e * 0.8);
    yaprak.moveTo(ux, uy);
    yaprak.quadraticCurveTo(ux + s * k * 0.15, ly - k * 0.12, lx, ly);
    yaprak.quadraticCurveTo(lx - s * k * 0.05, uy + k * 0.12, ux, uy);
  }
};
