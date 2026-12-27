// Aday yarışı: iki aday seçilir, ikili anketlerin aylık ortalaması dönem dönem oynatılır.
window.yarisKur = (kutu, veri) => {
  const AY = 1700, GECIS = 0.55; // bir ayın süresi (ms) ve bunun hareketli kısmı
  const NS = 'http://www.w3.org/2000/svg';
  const azHareket = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const kacis = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const sayi = (n) => (Math.round((Math.abs(n) + 1e-9) * 10) / 10).toFixed(1).replace('.', ',');
  const ort = (l) => l.reduce((x, y) => x + y, 0) / l.length;
  const ayAdi = (ay, uzun = true) => new Intl.DateTimeFormat('tr-TR', { month: uzun ? 'long' : 'short', year: uzun ? 'numeric' : '2-digit', timeZone: 'UTC' }).format(new Date(ay + '-15T00:00:00Z'));
  const aday = Object.fromEntries(veri.adaylar.map((a) => [a.id, a]));
  const cift = (x, y) => veri.anketler.filter((k) => (k.a === x && k.b === y) || (k.a === y && k.b === x));

  let secili = ['erdogan', 'imamoglu'], firma = '', A, B, donemler, t = 0, oynuyor = false, son = 0, kare = 0, gosterilen = -1, siraA = null;
  const $ = (s) => kutu.querySelector(s);

  function secimEkrani() {
    dur();
    kutu.innerHTML = `<h2>Kim yarışsın?</h2><p class="yaris-alt">İki aday seç. İkisi ikinci turda karşılaşsaydı anketlere göre kim öndeydi, ay ay izle.</p>
<div class="yaris-adaylar" role="group" aria-label="Adaylar">${veri.adaylar.map((a) => `<button type="button" data-aday="${a.id}" style="--r:${a.renk}"><strong>${kacis(a.ad)}</strong><span>${kacis(a.bilgi)}</span></button>`).join('')}</div>
<p class="yaris-bilgi" data-durum role="status"></p>
<div class="yaris-basla"><button type="button" class="yaris-ana" data-basla>Sonuçları göster</button></div>`;
    const boya = () => {
      kutu.querySelectorAll('[data-aday]').forEach((b) => b.setAttribute('aria-pressed', secili.includes(b.dataset.aday)));
      const l = secili.length === 2 ? cift(...secili) : [], ay = l.map((k) => k.ay).sort();
      $('[data-basla]').disabled = !l.length;
      $('[data-durum]').textContent = secili.length < 2 ? 'Bir aday daha seç.' : !l.length ? 'Bu iki aday için listede ikili anket yok. Başka bir aday seç.'
        : `${ayAdi(ay[0])} ile ${ayAdi(ay.at(-1))} arasında ${new Set(l.map((k) => k.firma)).size} firmanın ${l.length} anketi var. Oranlar o ayın ortalamasıdır. Firmaların sonuçları birbirinden çok farklı çıkabilir, bu bir seçim tahmini değildir.`;
    };
    kutu.querySelectorAll('[data-aday]').forEach((b) => b.addEventListener('click', () => {
      const id = b.dataset.aday;
      secili = secili.includes(id) ? secili.filter((x) => x !== id) : [...secili.slice(-1), id];
      boya();
    }));
    $('[data-basla]').addEventListener('click', () => { firma = ''; yarisEkrani(); oynat(); $('[data-oynat]').focus({ preventScroll: true }); kutu.scrollIntoView({ block: 'start' }); });
    boya();
  }

  function donemKur() {
    const l = cift(A.id, B.id).filter((k) => !firma || k.firma === firma).map((k) => ({ ...k, v: k.a === A.id ? k.aOran : 100 - k.aOran }));
    donemler = [...new Set(l.map((k) => k.ay))].sort().map((ay) => { const an = l.filter((k) => k.ay === ay); return { ay, an, v: ort(an.map((k) => k.v)) }; });
    t = 0; gosterilen = -1; siraA = null;
  }

  function yarisEkrani() {
    [A, B] = veri.adaylar.filter((a) => secili.includes(a.id));
    donemKur();
    const firmalar = [...new Set(cift(A.id, B.id).map((k) => k.firma))].sort((x, y) => x.localeCompare(y, 'tr'));
    const satir = (a, k) => `<div class="yaris-satir" data-satir="${k}" style="--r:${a.renk}"><div class="yaris-ad"><span><span class="uzun">${kacis(a.ad)}</span><span class="kisa">${kacis(a.kisa)}</span></span><strong data-oran="${k}"></strong></div><div class="yaris-yol"><div data-cubuk="${k}"></div></div></div>`;
    kutu.innerHTML = `<div class="yaris-bas"><div><h2 data-ay></h2><p class="yaris-alt" data-olay role="status"></p></div><button type="button" data-degistir>Adayları değiştir</button></div>
<div class="yaris-pist"><i aria-hidden="true"><b>%50</b></i>${satir(A, 'a')}${satir(B, 'b')}</div>
<svg data-grafik role="img" aria-label="${kacis(A.kisa)} ve ${kacis(B.kisa)} için aylık anket ortalamaları"></svg>
<div class="yaris-kumanda"><button type="button" class="yaris-ana" data-oynat></button><button type="button" data-adim="-1" aria-label="Önceki dönem">←</button><button type="button" data-adim="1" aria-label="Sonraki dönem">→</button><input type="range" data-kaydir min="0" step="1" aria-label="Dönem"></div>
<label class="yaris-firma">Anket firması <select data-firma><option value="">Hepsinin ortalaması</option>${firmalar.map((f) => `<option>${kacis(f)}</option>`).join('')}</select></label>
<div data-liste></div>
<p class="yaris-not">Varsayımsal ikinci tur yarışıdır, tahmin değildir. Her ay farklı firmalar anket yaptığı için ortalama, oylar değişmeden de oynayabilir. Henüz resmî aday yok. İmamoğlu tutuklu ve diploma kararı ile davaları adaylığını etkileyebilir. <a href="https://secimsayaci.com/2028-cumhurbaskani-adaylari" target="_blank" rel="noopener">Adaylık durumu</a></p>`;
    $('[data-degistir]').addEventListener('click', () => { secimEkrani(); $('[data-aday]').focus({ preventScroll: true }); });
    $('[data-oynat]').addEventListener('click', () => (oynuyor ? dur() : oynat()));
    kutu.querySelectorAll('[data-adim]').forEach((b) => b.addEventListener('click', () => git(Math.round(t) + Number(b.dataset.adim))));
    $('[data-kaydir]').addEventListener('input', (e) => git(Number(e.target.value)));
    $('[data-firma]').addEventListener('change', (e) => { firma = e.target.value; dur(); donemKur(); hazirla(); oynat(); });
    hazirla();
  }

  function hazirla() { $('[data-kaydir]').max = donemler.length - 1; grafik(); ciz(); dugme(); }
  function dugme() { const b = $('[data-oynat]'); if (b) b.textContent = oynuyor ? 'Durdur' : t >= donemler.length - 1 ? 'Baştan oynat' : 'Oynat'; }
  function git(n) { dur(); t = Math.max(0, Math.min(donemler.length - 1, n)); ciz(); dugme(); }
  function dur() { oynuyor = false; cancelAnimationFrame(kare); if (donemler) dugme(); }
  function oynat() {
    if (t >= donemler.length - 1) t = 0;
    oynuyor = donemler.length > 1; son = performance.now(); dugme(); ciz();
    if (oynuyor) kare = requestAnimationFrame(adim);
  }
  function adim(an) {
    if (!oynuyor || !kutu.isConnected) return;
    t = Math.min(donemler.length - 1, t + Math.max(0, Math.min(an - son, 100)) / AY); son = an;
    ciz();
    if (t >= donemler.length - 1) dur(); else kare = requestAnimationFrame(adim);
  }

  // t tam sayıyken o ayda durur, ardından sonraki aya yumuşak geçer
  function konum() {
    const i = Math.floor(t), k = t - i;
    if (azHareket) return i;
    const x = Math.max(0, (k - (1 - GECIS)) / GECIS);
    return i + x * x * (3 - 2 * x);
  }
  function deger(p) { const i = Math.floor(p), s = donemler[Math.min(i + 1, donemler.length - 1)]; return donemler[i].v + (s.v - donemler[i].v) * (p - i); }

  let g;
  function grafik() {
    const svg = $('[data-grafik]'), w = Math.max(280, svg.clientWidth), h = w < 600 ? 220 : 300, son_ = donemler.length - 1;
    const tum = donemler.flatMap((d) => d.an.flatMap((k) => [k.v, 100 - k.v])), uc = Math.max(10, Math.ceil((Math.max(...tum) - 50) / 5) * 5);
    const x = (i) => 8 + (son_ ? i / son_ : 0.5) * (w - 16), y = (v) => 12 + (50 + uc - v) / (2 * uc) * (h - 44);
    const yol = (f) => donemler.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(f(d.v)).toFixed(1)}`).join('');
    const nokta = (d, i, f, r) => d.an.map((k) => `<circle cx="${x(i).toFixed(1)}" cy="${y(f(k.v)).toFixed(1)}" r="3.5" fill="${r}" opacity=".4"/>`).join('');
    const her = Math.ceil(donemler.length / (w < 600 ? 4 : 8));
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`); svg.style.height = h + 'px';
    svg.innerHTML = `<line x1="0" x2="${w}" y1="${y(50)}" y2="${y(50)}" stroke="#0a1333" stroke-dasharray="5 5" opacity=".5"/>
${donemler.map((d, i) => (i % her && i !== son_) || (i !== son_ && son_ - i < her) ? '' : `<text x="${x(i)}" y="${h - 6}" font-size="13" fill="#0a1333" text-anchor="${i === 0 ? 'start' : i === son_ ? 'end' : 'middle'}">${ayAdi(d.ay, false)}</text>`).join('')}
<defs><clipPath id="yaris-kirp"><rect x="0" y="0" width="0" height="${h}"/></clipPath></defs>
<g clip-path="url(#yaris-kirp)">${donemler.map((d, i) => nokta(d, i, (v) => v, A.renk) + nokta(d, i, (v) => 100 - v, B.renk)).join('')}
<path d="${yol((v) => v)}" fill="none" stroke="${A.renk}" stroke-width="4" stroke-linejoin="round"/><path d="${yol((v) => 100 - v)}" fill="none" stroke="${B.renk}" stroke-width="4" stroke-linejoin="round"/></g>
<circle data-uc="a" r="8" fill="${A.renk}" stroke="#fff" stroke-width="2"/><circle data-uc="b" r="8" fill="${B.renk}" stroke="#fff" stroke-width="2"/>`;
    g = { x, y, w, kirp: svg.querySelector('clipPath rect'), a: svg.querySelector('[data-uc=a]'), b: svg.querySelector('[data-uc=b]') };
  }

  function ciz() {
    const p = konum(), v = deger(p), i = Math.round(p);
    const yuv = Math.round((v + 1e-9) * 10) / 10; // iki oran yuvarlanınca da 100 etsin
    for (const [k, n] of [['a', v], ['b', 100 - v]]) {
      $(`[data-oran=${k}]`).textContent = '%' + sayi(k === 'a' ? yuv : 100 - yuv);
      $(`[data-cubuk=${k}]`).style.width = n + '%';
      g[k].setAttribute('cx', g.x(p)); g[k].setAttribute('cy', g.y(n));
    }
    g.kirp.setAttribute('width', g.x(p) + 5);
    const once = v >= 50;
    if (once !== siraA) { siraA = once; $('[data-satir=a]').style.transform = once ? '' : 'translateY(100%)'; $('[data-satir=b]').style.transform = once ? '' : 'translateY(-100%)'; }
    if (i !== gosterilen) { gosterilen = i; donemYaz(i); }
  }

  function donemYaz(i) {
    const d = donemler[i], o = donemler[i - 1], onde = d.v >= 50 ? A : B, fark = Math.abs(2 * d.v - 100);
    $('[data-ay]').textContent = ayAdi(d.ay);
    $('[data-kaydir]').value = i; $('[data-kaydir]').setAttribute('aria-valuetext', ayAdi(d.ay));
    const gecti = o && (o.v >= 50) !== (d.v >= 50);
    let olay = fark < 0.05 ? 'İki aday eşit.' : `${onde.kisa} ${gecti ? 'öne geçti' : 'önde'}, fark ${sayi(fark)} puan.`;
    if (o) {
      const ortak = d.an.filter((k) => o.an.some((m) => m.firma === k.firma));
      if (!ortak.length) olay += ' Önceki dönemle ortak firma yok.';
      else if (!firma) {
        const f = ort(ortak.map((k) => k.v - ort(o.an.filter((m) => m.firma === k.firma).map((m) => m.v))));
        olay += Math.abs(f) < 0.05 ? ' Aynı firmalarda değişim yok.' : ` Aynı firmalarda ${(f > 0 ? A : B).kisa} +${sayi(f)} puan.`;
      }
    }
    const e = $('[data-olay]'); e.textContent = olay; e.classList.toggle('gecti', Boolean(gecti));
    $('[data-liste]').innerHTML = `<table class="yaris-tablo"><thead><tr><th scope="col">Anket</th><th scope="col">${kacis(A.kisa)}</th><th scope="col">${kacis(B.kisa)}</th></tr></thead><tbody>${d.an.map((k) => `<tr><th scope="row"><a href="${kacis(k.link)}" target="_blank" rel="noopener">${kacis(k.firma)}</a><span>${kacis(k.tarih)}, ${k.kisi ? k.kisi.toLocaleString('tr-TR') + ' kişi' : 'kişi sayısı yok'}</span></th><td>%${sayi(k.v)}</td><td>%${sayi(100 - Math.round((k.v + 1e-9) * 10) / 10)}</td></tr>`).join('')}</tbody></table>`;
  }

  if (window.ResizeObserver) {
    let w = 0;
    const ro = new ResizeObserver(() => {
      if (!kutu.isConnected) { ro.disconnect(); return; }
      if (kutu.clientWidth !== w) { w = kutu.clientWidth; if ($('[data-grafik]')) { grafik(); ciz(); } }
    });
    ro.observe(kutu);
  }
  secimEkrani();
};
