// Umut yeşert: bekleme bahçesi. Tohum ekilir, bir söz seçilir, her gün küçük bir işle ağaç büyür.
// Bahçe yalnız ziyaretçinin kendi tarayıcısında saklanır, hiçbir yere gönderilmez.
(async () => {
  const SOZLER = { Huzurlu: '#8fd8d1', Onurlu: '#ffb84d', Adil: '#9db8ff', Dürüst: '#ff9f90', Neşeli: '#ffd84d', Özgür: '#d7a8f0' };
  const ISLER = ['Uzun süredir konuşmadığın birini ara.', 'Komşuna selam ver, hâlini sor.', 'Bir kitaptan on sayfa oku.', 'On dakika yürü, telefonun cebinde kalsın.', 'Sevdiğin bir yemeği biriyle paylaş.', 'Emeğine değer verdiğin birine teşekkür et.', 'Sokaktaki hayvanlar için bir kap su bırak.', 'Bir çiçeği sula ya da gerçek bir tohum ek.', 'Zor bir günü nasıl atlattığını hatırla.', 'Sevdiğin bir türküyü sonuna kadar dinle.', 'Güzel bir çocukluk anını birine anlat.', 'Bugün bir işi özenle bitir.', 'Farklı düşünen birini sözünü kesmeden dinle.', 'Bir büyüğüne gençliğini sor.', 'Kullanmadığın bir eşyayı ihtiyacı olana ver.', 'Gün batımını izle.', 'Mahallende küçük bir yeri temizle.', 'Bir çocuğa güzel bir söz söyle.', 'Kendine yarım saat ayır, acele etme.', 'Yeni bir tarif dene.', 'Seçimin ertesi sabahı için kendine kısa bir mektup yaz.'];
  const { secim } = await (await fetch(document.documentElement.dataset.kok + 'veri/ayar.json')).json();
  const SON = Date.parse(`${secim.gun}T${secim.acilis}:00${secim.utc}`), GUN = 864e5;
  // Ana sayfanın içinde açıldıysa kapatınca sayfa değişmez, müzik sürer; tek başına açıldıysa bağlantı çalışır
  const icte = window !== parent, cikis = document.querySelector('body>header a');
  const don = () => { if (icte) parent.postMessage('umut-kapat', location.origin); else location.href = cikis.href; };
  if (icte) {
    document.body.classList.add('icte'); cikis.textContent = 'Kapat';
    cikis.addEventListener('click', (e) => { e.preventDefault(); don(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') don(); });
  }
  const el = (id) => document.getElementById(id), iki = (n) => String(n).padStart(2, '0');
  const bugun = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul' }).format(Date.now());
  const gunNo = () => Math.floor(Date.parse(bugun()) / GUN), azalt = matchMedia('(prefers-reduced-motion:reduce)');
  const BOS = { ekildi: '', soz: '', son: '', gun: 0, cicek: [] };
  let d = BOS;
  try { const x = JSON.parse(localStorage.getItem('secim.umut')); if (x && typeof x === 'object') d = { ekildi: String(x.ekildi || ''), soz: x.soz in SOZLER ? x.soz : '', son: String(x.son || ''), gun: Math.max(0, x.gun | 0), cicek: Array.isArray(x.cicek) ? x.cicek.filter((c) => Array.isArray(c) && c.length === 3 && c.every(Number.isFinite)).slice(0, 300) : [] }; } catch { /* boş bahçe */ }
  const sakla = () => { try { localStorage.setItem('secim.umut', JSON.stringify(d)); } catch { /* depolama kapalı olabilir */ } };

  /* ---- metin ---- */
  const yaz = (html) => { el('soz').innerHTML = html; };
  function metin() {
    document.body.classList.toggle('gece', !d.ekildi);
    if (!d.ekildi) yaz('<h1>Beklerken umut yeşertelim</h1><p>Uzun bir gece gibi geliyorsa yalnız değilsin. Bir tohum bırak, gerisini birlikte büyütelim.</p><button type="button" class="ana" data-ek>Tohumu ek</button>');
    else if (!d.soz) yaz(`<h1>Nasıl bir hayat için?</h1><p>Bir söz seç, ağacın onun rengiyle açsın.</p><div class="sozler">${Object.entries(SOZLER).map(([s, r]) => `<button type="button" data-soz="${s}" style="--r:${r}">${s}</button>`).join('')}</div>`);
    else if (d.son !== bugun()) yaz(`<h1>${d.soz} bir hayat için</h1><p>Bugün umudunu büyütecek küçük iş:</p><p class="is">${ISLER[gunNo() % ISLER.length]}</p><button type="button" class="ana" data-yap>Yaptım</button><p class="kucuk">Toprağa dokun, çiçek de ek.</p>`);
    else yaz(`<h1>Bugün de büyüdü</h1><p>Ağacın ${d.gun} günlük. Yarın yeni bir küçük iş seni bekliyor.</p><p class="kucuk">${d.cicek.length ? `Bahçende ${d.cicek.length} çiçek var. ` : ''}Toprağa dokun, çiçek ek.</p><button type="button" class="ana" data-don>Siteye devam et</button><button type="button" class="geri" data-sil>Baştan başla</button>`);
  }
  let silOnay = false;
  el('soz').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if ('ek' in b.dataset) ek();
    else if ('don' in b.dataset) don();
    else if (b.dataset.soz) { d.soz = b.dataset.soz; sakla(); acilis = simdi; metin(); sac(60); }
    else if ('yap' in b.dataset) { d.son = bugun(); d.gun += 1; sakla(); metin(); sac(90); }
    else if ('sil' in b.dataset) { if (!silOnay) { silOnay = true; b.textContent = 'Ağacın silinecek, emin misin? Evet, sil'; return; } silOnay = false; d = { ...BOS, cicek: [] }; sakla(); boy = 0; safak = 0; tohum = 0; acilis = 0; metin(); }
  });
  function ek() { if (d.ekildi || tohum) return; tohum = simdi || 1; el('soz').innerHTML = ''; }

  /* ---- sahne ---- */
  const tuval = el('bahce'), c = tuval.getContext('2d');
  let G, Y, simdi = 0, once = 0, tohum = 0, safak = d.ekildi ? 1 : 0, boy = d.ekildi ? 0.01 : 0, acilis = d.soz ? -1e5 : 0, toz = [], yeni = [];
  const rasgele = (i) => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
  const yildiz = Array.from({ length: 130 }, (_, i) => [rasgele(i), rasgele(i + 500) * 0.8, 0.5 + rasgele(i + 900) * 1.3, rasgele(i + 40) * 6]);
  const kar = (a, b, p) => { const h = (s) => (s[0] === '#' ? [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)) : s.match(/\d+/g).map(Number)), x = h(a), y = h(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * p))})`; };
  const yer = (x) => Y * (genis() ? 0.86 : 0.9) - Math.sin((x / G) * 3.14) * Y * 0.035;
  const genis = () => G > 860, kok = () => { const x = G * (genis() ? 0.72 : 0.54); return [x, yer(x)]; };
  function olc() { const o = Math.min(2, devicePixelRatio); G = tuval.clientWidth; Y = tuval.clientHeight; tuval.width = G * o; tuval.height = Y * o; c.setTransform(o, 0, 0, o, 0, 0); }
  function sac(n) { if (azalt.matches) return; const [x, y] = kok(), b = agacBoy(); for (let i = 0; i < n; i++) toz.push({ x: x + (Math.random() - 0.5) * b * 0.9, y: y - b * (0.5 + Math.random() * 0.6), vx: (Math.random() - 0.5) * 60, vy: -30 - Math.random() * 60, t: 2 + Math.random() * 2, r: SOZLER[d.soz] || '#5fd3ca' }); }
  const kat = () => Math.min(8, 4 + d.gun * 0.45), agacBoy = () => Math.min(Y * (genis() ? 0.58 : 0.33), 640, G * 0.95) * (0.62 + 0.38 * Math.min(1, d.gun / 12));

  function cicekCiz(x, y, r, renk, a) { c.fillStyle = renk; c.beginPath(); for (let i = 0; i < 5; i++) { const q = a + i * 1.2566; c.moveTo(x, y); c.arc(x + Math.cos(q) * r, y + Math.sin(q) * r, r * 0.74, 0, 7); } c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, r * 0.55, 0, 7); c.fill(); }
  function agac(t) {
    const [x0, y0] = kok(), L = kat(), v = boy * L, u = agacBoy() * 0.27, yap = [], cic = [], govde = kar('#6b4a3a', '#4d3429', 0.4);
    const p = Math.min(1, Math.max(0, (simdi - acilis) / 1600)), eg = azalt.matches ? 0 : Math.sin(t * 0.8) * 0.012 + Math.sin(t * 1.9) * 0.006;
    c.strokeStyle = govde; c.lineCap = 'round';
    (function dal(x, y, a, n, i, uz) {
      const g = Math.min(1, v - n); if (g <= 0) return;
      const s = uz * g, x2 = x + Math.cos(a) * s, y2 = y + Math.sin(a) * s, kal = Math.max(1, (v - n) * u * 0.021);
      c.lineWidth = kal; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a + 0.15 * (i % 2 ? 1 : -1)) * s * 0.5, y + Math.sin(a) * s * 0.5, x2, y2); c.stroke();
      if (n >= 1) yap.push([x2, y2, a, i, g]);
      if (n >= 2 && g > 0.6 && rasgele(i + 77) < 0.55) cic.push([x2, y2, i]);
      const r = rasgele(i), e = eg * (n + 1);
      dal(x2, y2, a - 0.36 - r * 0.22 + e, n + 1, i * 2 + 1, uz * (0.74 + rasgele(i + 9) * 0.1));
      dal(x2, y2, a + 0.34 + (1 - r) * 0.24 + e, n + 1, i * 2 + 2, uz * (0.72 + rasgele(i + 5) * 0.12));
      if (n < 2) dal(x2, y2, a + (r - 0.5) * 0.3 + e, n + 1, i * 2 + 300, uz * 0.78);
    })(x0, y0 + 4, -Math.PI / 2, 0, 1, u);
    const ko = new Path2D(), ac = new Path2D(), k = Math.max(5, u * 0.115);
    yap.forEach(([x, y, a, i, g]) => { for (let j = 0; j < 3; j++) { const q = a + (j - 1) * 0.9 + (rasgele(i + j * 31) - 0.5), l = k * (0.8 + rasgele(i + j) * 0.7) * g, X = x + Math.cos(q) * l * 2, Z = y + Math.sin(q) * l * 2, w = (rasgele(i + j * 7) < 0.5 ? ko : ac); w.moveTo(x, y); w.quadraticCurveTo(x + Math.cos(q - 0.7) * l * 1.3, y + Math.sin(q - 0.7) * l * 1.3, X, Z); w.quadraticCurveTo(x + Math.cos(q + 0.7) * l * 1.3, y + Math.sin(q + 0.7) * l * 1.3, x, y); } });
    c.fillStyle = '#1f7a49'; c.fill(ko); c.fillStyle = '#48a86b'; c.fill(ac);
    if (d.soz) cic.forEach(([x, y, i], n) => { const s = Math.min(1, Math.max(0, p * 2 - rasgele(i) * 1)); if (s) cicekCiz(x, y, k * 0.42 * s * (1 + 0.25 * Math.sin(Math.min(1, s) * 3.14)), SOZLER[d.soz], i); });
  }
  function ciz(ms) {
    const t = ms / 1000, dt = Math.min(0.05, (ms - once) / 1000); once = ms; simdi = ms;
    if (tohum) { const p = (ms - tohum) / 1000; if (p > 1 && !d.ekildi) { d = { ...BOS, cicek: [], ekildi: bugun() }; sakla(); document.body.classList.remove('gece'); setTimeout(metin, azalt.matches ? 0 : 2600); } }
    if (d.ekildi) { safak = azalt.matches ? 1 : Math.min(1, safak + dt / 2.6); if (safak > 0.35) boy = azalt.matches ? 1 : boy + (1 - boy) * (1 - Math.exp(-dt * 1.15)); }
    const s = safak * safak * (3 - 2 * safak), ara = Math.sin(s * Math.PI);
    const g = c.createLinearGradient(0, 0, 0, Y); g.addColorStop(0, kar(kar('#0a1333', '#3a4fa8', ara), '#c4efeb', s)); g.addColorStop(0.85, kar(kar('#1a2656', '#ff9f90', Math.min(1, ara * 1.4)), '#fdfefd', s)); c.fillStyle = g; c.fillRect(0, 0, G, Y);
    if (s < 1) { c.fillStyle = '#fff'; yildiz.forEach(([x, y, r, f]) => { c.globalAlpha = (1 - s) * (azalt.matches ? 0.7 : 0.45 + 0.4 * Math.sin(t * 1.3 + f)); c.beginPath(); c.arc(x * G, y * Y, r, 0, 7); c.fill(); }); c.globalAlpha = 1; }
    const [kx, ky] = kok();
    if (s > 0) { c.fillStyle = kar('#ff7f6b', '#ffd9cc', s); c.beginPath(); c.arc(kx + (genis() ? G * 0.06 : G * 0.1), ky + Y * 0.12 - s * Y * (genis() ? 0.5 : 0.34), Math.min(G, Y) * 0.17, 0, 7); c.fill(); }
    // uzak tepe, sonra toprak
    for (const [o, r1, r2] of [[0.055, '#0f1a42', '#a9dcb9'], [0, '#060b20', '#5cb27a']]) { c.fillStyle = kar(r1, r2, s); c.beginPath(); c.moveTo(0, Y); for (let x = 0; x <= G + 20; x += 20) c.lineTo(x, o ? yer(x) - Y * o * (0.6 + 0.5 * Math.sin(x / G * 7 + 1)) : yer(x)); c.lineTo(G, Y); c.fill(); }
    if (boy > 0.02) {
      const gv = new Path2D(), yp = new Path2D(), n = Math.round(G / 9);
      for (let i = 0; i < n; i++) { const x = rasgele(i + 60) * G, q = Math.min(1, Math.max(0, boy * 1.9 - Math.abs(x - kx) / G * 1.2)); if (!q) continue; const b = (8 + rasgele(i) * 11) * q; window.filizEkle(gv, yp, x, yer(x) + 3 + rasgele(i + 8) * (Y - yer(x)) * 0.82, b, azalt.matches ? 0 : Math.sin(t * 1.2 - x * 0.01) * 0.16); }
      c.strokeStyle = c.fillStyle = '#2c8d55'; c.lineWidth = 1.5; c.stroke(gv); c.fill(yp);
      agac(t);
    }
    const RL = Object.values(SOZLER);
    d.cicek.forEach(([x, y, r], i) => { const X = x * G, zemin = yer(X), Z = zemin + 6 + y * (Y - zemin - 10), q = yeni[i] ? Math.min(1, (ms - yeni[i]) / 500) : 1, b = (14 + (i * 37 % 10)) * q, e = azalt.matches ? 0 : Math.sin(t * 1.3 + i) * 0.12; c.strokeStyle = '#1f7a49'; c.lineWidth = 2; c.beginPath(); c.moveTo(X, Z); c.lineTo(X + e * b, Z - b); c.stroke(); cicekCiz(X + e * b, Z - b, 4.6 * q, RL[r % RL.length], i); });
    if (!d.ekildi) { const p = tohum ? Math.min(1, (ms - tohum) / 900) : 0, y = ky - 90 * (1 - p * p) + (tohum || azalt.matches ? 0 : Math.sin(t * 1.6) * 6); const h = c.createRadialGradient(kx, y, 2, kx, y, 70); h.addColorStop(0, '#ffb59fcc'); h.addColorStop(1, '#ffb59f00'); c.fillStyle = h; c.fillRect(kx - 70, y - 70, 140, 140); c.fillStyle = '#ffe3d9'; c.beginPath(); c.ellipse(kx, y, 7, 10, 0.4, 0, 7); c.fill(); }
    toz = toz.filter((z) => (z.t -= dt) > 0); toz.forEach((z) => { z.vy += 40 * dt; z.x += (z.vx + Math.sin(t * 3 + z.t * 5) * 30) * dt; z.y += z.vy * dt; c.globalAlpha = Math.min(1, z.t); c.fillStyle = z.r; c.beginPath(); c.ellipse(z.x, z.y, 5, 3, z.t * 3, 0, 7); c.fill(); }); c.globalAlpha = 1;
    requestAnimationFrame(ciz);
  }
  tuval.addEventListener('click', (e) => {
    const k = tuval.getBoundingClientRect(), x = e.clientX - k.left, y = e.clientY - k.top;
    if (!d.ekildi) { ek(); return; }
    if (!d.soz || y < yer(x) - 14 || d.cicek.length >= 300) return;
    const z = yer(x); yeni[d.cicek.length] = simdi;
    d.cicek.push([+(x / G).toFixed(4), +Math.min(1, Math.max(0, (y - z) / (Y - z))).toFixed(3), d.cicek.length % 6]); sakla();
    const s = el('soz').querySelector('.kucuk'); if (s) s.textContent = `Bahçende ${d.cicek.length} çiçek var. Toprağa dokun, çiçek ek.`;
  });
  const sayac = () => { const k = Math.max(0, SON - Date.now()), s = Math.floor(k / 1000); el('kalan').textContent = `${Math.floor(s / 86400)} gün ${iki(Math.floor(s / 3600) % 24)}:${iki(Math.floor(s / 60) % 60)}:${iki(s % 60)}`; };
  new ResizeObserver(olc).observe(tuval); olc(); metin(); sayac(); setInterval(sayac, 1000); requestAnimationFrame(ciz);
})();
