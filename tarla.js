// İlk ekranın tarlası: 14 Mayıs 2023 seçiminden bu yana geçen her gün bir filiz, seçime kalan her gün bir tohum.
// Tek filizle açılır, yayılarak bugüne gelir, sonra hafif rüzgârda salınır.
(async () => {
  const kok = document.documentElement.dataset.kok || './', GUN = 864e5;
  const { secim } = await (await fetch(kok + 'veri/ayar.json')).json();
  const ILK = Date.parse('2023-05-14T08:00:00+03:00'), SON = Date.parse(`${secim.gun}T${secim.acilis}:00${secim.utc}`), TOPLAM = Math.round((SON - ILK) / GUN);
  const gecenGun = () => Math.max(0, Math.min(TOPLAM, TOPLAM - Math.floor((SON - Date.now()) / GUN))); // sayaçtaki kalan günle hep uyumlu
  const azalt = matchMedia('(prefers-reduced-motion:reduce)'), sayi = (n) => n.toLocaleString('tr-TR');
  const rasgele = (i) => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
  let tuval, c, G, Y, filizler = [], kare, basla, gorunur = false, son = 0, imlec = -1e4;

  function diz() {
    const h = tuval.parentElement, s = h.querySelector('[data-sayac]').getBoundingClientRect(), k = h.getBoundingClientRect(), not = h.querySelector('.tarla-not');
    const kalan = k.bottom - s.bottom, o = Math.min(2, devicePixelRatio);
    not.hidden = kalan < 150;
    G = k.width; Y = Math.max(70, kalan - (not.hidden ? 10 : not.offsetHeight + 34));
    tuval.style.height = Y + 'px'; tuval.width = G * o; tuval.height = Y * o; c.setTransform(o, 0, 0, o, 0, 0);
    // Arkadan öne büyüyen sıralar, toplam gün sayısı kadar yer
    const sira = Math.max(7, Math.min(22, Math.round(Math.sqrt(TOPLAM * Y / G * 1.5)))), agirlik = Array.from({ length: sira }, (_, r) => 1.7 - r / sira), top = agirlik.reduce((a, b) => a + b);
    let n = 0; filizler = [];
    agirlik.forEach((w, r) => {
      const adet = r === sira - 1 ? TOPLAM - n : Math.round(TOPLAM * w / top), d = r / (sira - 1);
      const boy = Math.min(46, Math.max(9, Y * 0.2)) * (0.3 + 0.7 * d);
      for (let i = 0; i < adet; i++, n++) filizler.push({ r, d, x: (i + 0.5 + (rasgele(n) - 0.5) * 0.8) / adet * G, y: Y * 0.2 + (Y * 0.77) * d ** 1.25 + (rasgele(n + 5e3) - 0.5) * Y / sira * 0.5, b: boy * (0.75 + rasgele(n + 9e3) * 0.5), f: rasgele(n + 3e3) * 6.3 });
    });
    const mx = G * 0.3, my = Y * 0.72;
    filizler.forEach((f) => { f.u = Math.hypot(f.x - mx, (f.y - my) * 2.2) * (0.86 + rasgele(f.x + f.y) * 0.28); });
    [...filizler].sort((a, b) => a.u - b.u).forEach((f, i) => { f.no = i; });
  }
  function ciz(t) {
    const gecen = gecenGun(), p = azalt.matches ? 1 : Math.min(1, Math.max(0, (t - basla - 700) / 5200));
    const acik = 1 + (gecen - 1) * p ** 2.6, dalga = azalt.matches ? 0 : t / 1000;
    c.clearRect(0, 0, G, Y);
    let r = -1, g, y, toh, bugun;
    const bas = () => { if (r < 0) return; const d = r.d; c.fillStyle = `rgba(10,19,51,${0.16 + 0.2 * d})`; c.fill(toh); c.strokeStyle = c.fillStyle = `rgb(${Math.round(150 - 114 * d)},${Math.round(208 - 70 * d)},${Math.round(160 - 90 * d)})`; c.lineWidth = 0.7 + 1.5 * d; c.stroke(g); c.fill(y); };
    for (const f of filizler) {
      if (f.r !== r.r) { bas(); r = f; g = new Path2D(); y = new Path2D(); toh = new Path2D(); }
      const a = Math.min(1, (acik - f.no) / (1 + gecen * 0.05 * p));
      if (a <= 0) { const k = 0.8 + 1.4 * f.d; toh.moveTo(f.x + k, f.y); toh.ellipse(f.x, f.y, k, k * 0.6, 0, 0, 7); continue; }
      const uz = f.x - imlec, it = Math.abs(uz) < 130 ? Math.sign(uz) * (1 - Math.abs(uz) / 130) * 0.45 : 0;
      const e = (Math.sin(dalga * 0.9 - f.x * 0.011 + f.d * 2) * 0.16 + Math.sin(dalga * 2.1 + f.f) * 0.05) + it, o = 1 - (1 - a) ** 3, b = f.b * o * (f.no ? 1 : 1.5);
      if (f.no === gecen - 1) bugun = [f.x + e * b, f.y - b, f];
      window.filizEkle(g, y, f.x, f.y, b, e);
    }
    bas();
    if (bugun && p === 1) { const [x, yy, f] = bugun, k = f.b * 0.24 + 2; c.fillStyle = '#ff7f6b'; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(x + Math.cos(i * 1.257) * k, yy + Math.sin(i * 1.257) * k, k * 0.72, 0, 7); c.fill(); } c.fillStyle = '#fff'; c.beginPath(); c.arc(x, yy, k * 0.6, 0, 7); c.fill(); }
    return p;
  }
  function don(t) {
    kare = 0;
    if (!tuval?.isConnected || !gorunur || document.hidden) return;
    basla ??= t;
    if (t - son > 30) { son = t; if (ciz(t) === 1 && azalt.matches) return; }
    kare = requestAnimationFrame(don);
  }
  const uyan = () => { if (!kare) kare = requestAnimationFrame(don); };
  const goz = new IntersectionObserver((l) => { gorunur = l.at(-1).isIntersecting; if (gorunur) uyan(); });
  const boyut = new ResizeObserver(() => { if (tuval?.isConnected) { diz(); uyan(); } });

  function kur() {
    const h = document.querySelector('#sayfa header'), s = h?.querySelector('[data-sayac]');
    if (!s || h.querySelector('.tarla') || !document.querySelector('#sayfa [data-bilesen=yaris]')) return;
    const gecen = gecenGun();
    h.classList.add('tarlali');
    h.querySelector('.secim-tarihi').insertAdjacentHTML('afterend', '<a class="film-ac umut-ac" href="umut/">Umut yeşert</a>');
    h.querySelector('.umut-ac').addEventListener('click', (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); umutAc(e.currentTarget); });
    s.insertAdjacentHTML('afterend', `<p class="tarla-not">2023 seçiminden bu yana geçen her gün bir filiz: ${sayi(gecen)} filiz yeşerdi, ${sayi(TOPLAM - gecen)} tohum sırasını bekliyor.</p>`);
    tuval = document.createElement('canvas'); tuval.className = 'tarla'; tuval.setAttribute('aria-hidden', 'true');
    h.append(tuval); c = tuval.getContext('2d'); basla = undefined; imlec = -1e4;
    h.addEventListener('pointermove', (e) => { imlec = e.clientX - h.getBoundingClientRect().left; });
    h.addEventListener('pointerleave', () => { imlec = -1e4; });
    goz.disconnect(); boyut.disconnect(); diz(); goz.observe(tuval); boyut.observe(h);
  }
  document.addEventListener('visibilitychange', uyan);
  new MutationObserver(kur).observe(document.getElementById('sayfa'), { childList: true });
  document.fonts.ready.then(kur);

  // Umut sayfası buranın üstünde açılır; ayrı sayfaya gidilseydi müzik kesilirdi
  function umutAc(odak) {
    const f = document.createElement('div');
    f.className = 'film umut-film'; f.setAttribute('role', 'dialog'); f.setAttribute('aria-modal', 'true'); f.setAttribute('aria-label', 'Umut yeşert');
    f.innerHTML = '<iframe src="umut/" title="Umut yeşert"></iframe>';
    const disarida = [...document.body.children].filter((e) => !e.inert && !e.matches('.muzik,script'));
    disarida.forEach((e) => { e.inert = true; });
    document.body.append(f); document.documentElement.classList.add('film-acik');
    document.dispatchEvent(new CustomEvent('film', { detail: true }));
    const cer = f.firstChild;
    cer.addEventListener('load', () => cer.contentWindow.focus());
    const mesaj = (e) => { if (e.origin === location.origin && e.source === cer.contentWindow && e.data === 'umut-kapat') kapat(); };
    const tus = (e) => { if (e.key === 'Escape') kapat(); };
    function kapat() {
      removeEventListener('message', mesaj); document.removeEventListener('keydown', tus);
      f.remove(); document.documentElement.classList.remove('film-acik');
      disarida.forEach((e) => { e.inert = false; });
      document.dispatchEvent(new CustomEvent('film', { detail: false }));
      odak.focus({ preventScroll: true });
    }
    addEventListener('message', mesaj); document.addEventListener('keydown', tus);
  }
})();
