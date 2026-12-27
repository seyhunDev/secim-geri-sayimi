// Aday düellosu: sahne iki adayın rengine bölünür, sınır çizgisi anket ortalamasıdır.
// Üstteki sınır "şimdi"yi gösterir, geçmiş aylar aşağı doğru akar.
window.yarisKur = (kutu, veri) => {
  const HIZ = 2200, SATIR = 46, NS = 'http://www.w3.org/2000/svg'; // bir ayın süresi (ms), geçmişte bir ayın yüksekliği (px)
  const azHareket = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const kacis = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const yuv = (n) => Math.round((n + 1e-9) * 10) / 10;
  const sayi = (n) => yuv(Math.abs(n)).toFixed(1).replace('.', ',');
  const ort = (l) => l.reduce((x, y) => x + y, 0) / l.length;
  const sinirla = (x, a, b) => Math.max(a, Math.min(b, x));
  const yumusak = (x) => 1 - (1 - x) ** 3;
  const ayAdi = (ay, uzun = true) => new Intl.DateTimeFormat('tr-TR', { month: uzun ? 'long' : 'short', year: uzun ? 'numeric' : '2-digit', timeZone: 'UTC' }).format(new Date(ay + '-15T00:00:00Z'));
  const aday = Object.fromEntries(veri.adaylar.map((a) => [a.id, a]));
  const cift = (x, y) => veri.anketler.filter((k) => (k.a === x && k.b === y) || (k.a === y && k.b === x));
  const $ = (s) => kutu.querySelector(s);

  // İkilinin en yeni anketi ve x'in oradaki oranı. Gösterilen bütün sonuçlar buna dayanır.
  const sonAnket = (x, y) => cift(x, y).reduce((p, q) => (!p || q.bitis > p.bitis || (q.bitis === p.bitis && p.yaklasik) ? q : p), null);
  const sonOran = (x, y) => { const k = sonAnket(x, y); return k && (k.a === x ? k.aOran : 100 - k.aOran); };
  // Sol taraf iktidar, sağ taraf muhalefet. Muhalefet, ortak rakip Erdoğan'a karşı son anketteki orana göre yüksekten düşüğe sıralanır
  const ortak = veri.adaylar[0];
  const puan = (a) => (a === ortak ? 50 : sonOran(a.id, ortak.id) ?? 0);
  const sirali = [...veri.adaylar].sort((x, y) => puan(y) - puan(x));
  const TARAF = { a: 'iktidar', b: 'muhalefet' }, TARAF_AD = { a: 'İktidar', b: 'Muhalefet' };

  let taraf = { a: 'erdogan', b: 'imamoglu' }, firma = '', A, B, donemler = [], egim = [];
  let t = 0, acilis = 0, oynuyor = false, son = 0, kare = 0, gosterilen = -1, onde = null, olcu = null;

  kutu.innerHTML = `<div class="duello-giris"><h2>Kim önde?</h2><p>İktidardan ve muhalefetten birer aday seç. İkinci turda karşılaşsalardı kim öne geçerdi, gerçek anketlerle ay ay izle.</p></div>
<div class="tam-ust"><p><span>Seçime </span><strong data-v="kisa"></strong></p><button type="button" data-kaynak hidden>Kaynaklar</button><button type="button" data-kapat>Kapat</button></div>
<div class="sahne" data-kip="secim">
  <svg aria-hidden="true" data-nehir><rect data-sag width="100%" height="100%"/><path data-sol/><g data-gecmis></g><line data-orta stroke="#fff" stroke-width="1.5" stroke-dasharray="3 7" opacity=".7"/><path data-sinir fill="none" stroke="#fff" stroke-width="3"/><circle data-uc r="8" fill="#fff"/></svg>
  <div class="secim">${['a', 'b'].map((k) => `<div class="yan ${k}"><p class="taraf-ad">${TARAF_AD[k]}</p><p class="on" data-on="${k}"></p><p class="soyad" data-soyad="${k}"></p><div class="sonuc"><span class="portre" data-portre="${k}" hidden></span><p class="kars" data-kars="${k}"></p><p class="fark" data-fark="${k}"></p></div><p class="bilgi" data-bilgi="${k}"></p><div class="diger" role="group" aria-label="${TARAF_AD[k]} adayı">${sirali.filter((a) => a.taraf === TARAF[k]).map((a) => `<button type="button" data-taraf="${k}" data-aday="${a.id}">${kacis(a.kisa)} <span></span></button>`).join('')}</div></div>`).join('')}
    <p class="son-anket" data-son></p><button type="button" class="basla" data-basla>Yarışı başlat</button></div>
  <div class="yaris-ust" inert><p class="ay" data-ay></p>${['a', 'b'].map((k) => `<div class="yan ${k}" data-yan="${k}"><p class="ad" data-ad="${k}"></p><p class="oran" data-oran="${k}"></p><p class="durum" data-durumu="${k}"></p></div>`).join('')}</div>
  <div class="kumanda" inert><p class="olay" data-manset></p><button type="button" class="oynat" data-oynat aria-label="Durdur"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor"/></svg></button><input type="range" data-kaydir min="0" step="0.01" aria-label="Dönem"><span class="sec"><select data-firma aria-label="Anket firması"></select></span><button type="button" class="degis" data-degistir>Adayları değiştir</button></div>
</div>
<div class="duello-alt"><div class="beri" data-beri></div><details class="nasil"><summary>Oranlar nereden geliyor?<span class="ok" aria-hidden="true"></span></summary><p data-nasil></p></details><p data-olay role="status"></p><div data-olaylar></div><div data-liste></div><div data-pano></div><p class="yaris-not" data-not></p></div>`;

  const NOT = 'Olaylar aynı ayda yaşandığı için gösteriliyor, oy oranını değiştirdikleri kanıtlanmış değil. Varsayımsal ikinci tur yarışıdır, tahmin değildir. Sahnedeki küçük noktalar o ayın tek tek anketleridir. Her ay farklı firmalar anket yaptığı için ortalama, oylar değişmeden de oynayabilir. Henüz resmî aday yok. <a href="https://secimsayaci.com/2028-cumhurbaskani-adaylari" target="_blank" rel="noopener">Adaylık durumu</a>';
  const sahne = $('.sahne'), sol = $('[data-sol]'), sinir = $('[data-sinir]'), gecmis = $('[data-gecmis]'), uc = $('[data-uc]');

  /* ---- tam ekran ----
     Katman her cihazda pencereyi doldurur. Tarayıcı izin verirse gerçek tam ekrana da geçilir (iPhone Safari vermez). */
  let tam = false, disarida = [];
  function tamAc() {
    if (tam) return;
    tam = true;
    kutu.classList.add('tam');
    document.dispatchEvent(new CustomEvent('yaristam', { detail: true }));
    for (let e = kutu; e !== document.body; e = e.parentElement) for (const k of e.parentElement.children) if (k !== e && !k.inert) { k.inert = true; disarida.push(k); }
    kutu.requestFullscreen?.({ navigationUI: 'hide' }).then(() => { if (!tam) document.exitFullscreen(); }, () => {});
    olc(); if (donemler.length) gecmisKur(); ciz();
  }
  function tamBirak() {
    if (tam) document.dispatchEvent(new CustomEvent('yaristam', { detail: false }));
    tam = false; oynuyor = false; cancelAnimationFrame(kare);
    disarida.forEach((k) => { k.inert = false; }); disarida = [];
    document.removeEventListener('fullscreenchange', tamDegisti); document.removeEventListener('keydown', tamTus);
  }
  function tamKapat() {
    if (!tam) return;
    const yaris = sahne.dataset.kip === 'yaris';
    tamBirak(); dinle();
    if (document.fullscreenElement === kutu) document.exitFullscreen();
    // Katman sayfa akışına dönerken tarayıcı eski bölüme yeniden oturmasın
    const kok = document.documentElement, otur = kok.classList.contains('otur');
    kok.classList.remove('otur');
    kutu.scrollTop = 0; kutu.classList.remove('tam');
    if (yaris) { acilis = 1; t = Math.round(t); } else acilis = 0;
    olc(); if (donemler.length) gecmisKur(); ciz(); dugme();
    const yerine = () => sahne.scrollIntoView({ block: 'start', behavior: 'instant' });
    const son = performance.now() + 300;
    (function tut() { if (tam) return; yerine(); if (performance.now() < son) requestAnimationFrame(tut); else if (otur) kok.classList.add('otur'); })();
    $(yaris ? '[data-oynat]' : '[data-basla]').focus({ preventScroll: true });
  }
  let gercek = false;
  function tamDegisti() { const s = document.fullscreenElement === kutu; if (gercek && !s) tamKapat(); gercek = s; }
  function tamTus(e) { if (e.key === 'Escape') tamKapat(); }
  function dinle() { document.addEventListener('fullscreenchange', tamDegisti); document.addEventListener('keydown', tamTus); }
  dinle();

  /* ---- seçim ---- */
  function secimYaz() {
    A = aday[taraf.a]; B = aday[taraf.b];
    sahne.style.setProperty('--a', A.renk); sahne.style.setProperty('--b', B.renk);
    const oranA = yuv(sonOran(A.id, B.id));
    for (const [k, x, diger] of [['a', A, taraf.b], ['b', B, taraf.a]]) {
      $(`[data-on=${k}]`).textContent = x.ad.slice(0, -x.kisa.length).trim();
      $(`[data-soyad=${k}]`).textContent = x.kisa;
      $(`[data-soyad=${k}]`).classList.toggle('uzun', x.kisa.length > 9);
      const nokta = x.bilgi.indexOf('. ') + 1 || x.bilgi.length; // ilk cümle görevi, kalanı adaylık durumunu anlatır
      $(`[data-bilgi=${k}]`).innerHTML = `<strong>${kacis(x.bilgi.slice(0, nokta).replace(/\.$/, ''))}</strong><span>${kacis(x.bilgi.slice(nokta).trim())}</span>`;
      $(`[data-ad=${k}]`).textContent = x.kisa;
      const f = veri.foto?.(x.ad) || `<span aria-hidden="true">${x.ad.split(' ')[0][0] + x.kisa[0]}</span>`, portre = $(`[data-portre=${k}]`);
      if (portre.dataset.ad !== x.ad) { portre.dataset.ad = x.ad; portre.innerHTML = f; portre.hidden = !f; }
      const oran = k === 'a' ? oranA : 100 - oranA, kars = $(`[data-kars=${k}]`), yeniOran = '%' + sayi(oran);
      if (kars.textContent !== yeniOran) { kars.textContent = yeniOran; kars.classList.remove('yeni'); void kars.offsetWidth; kars.classList.add('yeni'); }
      kars.parentElement.classList.toggle('onde', oran > 50);
      $(`[data-fark=${k}]`).textContent = oran > 50 ? `${sayi(2 * oran - 100)} puan önde` : oran === 50 ? 'Başa baş' : `${sayi(100 - 2 * oran)} puan geride`;
      kutu.querySelectorAll(`[data-taraf=${k}]`).forEach((b) => {
        const id = b.dataset.aday, yok = !cift(id, diger).length;
        b.setAttribute('aria-pressed', id === x.id);
        b.disabled = yok; b.title = yok ? `${aday[diger].kisa} ile ikili anketi yok` : '';
        b.querySelector('span').innerHTML = yok ? '<em>anket </em>yok' : '%' + sayi(id === x.id ? (k === 'a' ? oranA : 100 - oranA) : sonOran(id, diger));
      });
    }
    beriYaz();
    const l = cift(A.id, B.id), ay = l.map((k) => k.ay).sort();
    $('[data-olay]').textContent = '';
    $('[data-nasil]').innerHTML = `${ay[0] === ay.at(-1) ? ayAdi(ay[0]) + ' ayında' : `${ayAdi(ay[0])} ile ${ayAdi(ay.at(-1))} arasında`} ${new Set(l.map((k) => k.firma)).size} firmanın ${l.length} anketi var. Oranlar, iki adayın birbirine karşı en son anketinin sonucudur. Muhalefet adayları, ${ortak.kisa} karşısındaki son oranlarına göre sıralı. Son anketler farklı firmalardan olabildiği için sıra kesin bir üstünlük göstermez. ${kacis(veri.ikilisiz.metin)} ${kaynak(veri.ikilisiz)}`;
  }
  function kip(yeni) {
    sahne.dataset.kip = yeni;
    const y = yeni === 'yaris';
    $('.secim').inert = y; $('.yaris-ust').inert = !y; $('.kumanda').inert = !y;
    $('[data-not]').innerHTML = y ? NOT : ''; $('[data-kaynak]').hidden = !y;
    if (!y) for (const s of ['liste', 'olaylar', 'pano']) $(`[data-${s}]`).innerHTML = '';
  }

  /* ---- son anketten bu yana ----
     Seçilen ikilinin en yeni anketinden bugüne geçen gün ve o günden sonraki olaylar. Veriye yeni anket eklenince kendiliğinden sıfırlanır. */
  const yeniden = (x, y) => y.tarih.localeCompare(x.tarih); // yeniden eskiye
  const bugun = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  function beri() {
    const son = sonAnket(A.id, B.id), b = bugun();
    const olaylar = veri.olaylar.filter((o) => o.tarih >= son.bitis && o.tarih <= b && (!o.kim.length || o.kim.includes(A.id) || o.kim.includes(B.id))).sort(yeniden);
    return { son, olaylar, gun: Math.max(0, Math.round((Date.parse(b) - Date.parse(son.bitis)) / 864e5)), olculmedi: olaylar.filter((o) => o.olculmedi).map((o) => o.olculmedi) };
  }
  function beriYaz() {
    // Geniş ekranda beş haber açık durur. Telefonda yer dar: önce önemli olanlar, kalan yere en yeniler. Sıra hep yeniden eskiye.
    const yer = matchMedia('(min-width:1000px) and (min-height:760px)').matches ? 5 : 3;
    const liste = (l) => `<ol>${l.map((o) => `<li${o.onemli ? ' class="onemli"' : ''}><strong>${gunAdi(o.tarih)}</strong><span>${kacis(o.metin)}. ${kaynak(o)}</span></li>`).join('')}</ol>`;
    const { son, olaylar, gun, olculmedi } = beri(), secilen = [...olaylar.filter((o) => o.onemli), ...olaylar.filter((o) => !o.onemli)].slice(0, yer), acik = olaylar.filter((o) => secilen.includes(o)), kalan = olaylar.filter((o) => !secilen.includes(o));
    const once = gun ? `${son.yaklasik ? 'yaklaşık ' : ''}${gun} gün önce` : 'bugün';
    $('[data-son]').textContent = `Son anket ${once}`;
    $('[data-beri]').innerHTML = `<div><h3>Son anketten bu yana</h3><p class="gun">${gun} <span>gün</span></p><p>${kacis(A.kisa)} ile ${kacis(B.kisa)} arasındaki son anket: <a href="${kacis(son.link)}" target="_blank" rel="noopener">${kacis(son.firma)}</a>, ${kacis(son.tarih)}.${son.yaklasik ? ' Kesin günü açıklanmadığı için ay sonu esas alındı.' : ''} Yeni sonuç henüz yok.</p>${olculmedi.map((m) => `<p class="olculmedi">${kacis(m)}</p>`).join('')}</div><div><h4>Bu sürede yaşananlar</h4>${olaylar.length ? (olaylar.some((o) => o.onemli) ? '<p class="anahtar">Kırmızı haberler adaylığı doğrudan etkiler.</p>' : '') + liste(acik) + (kalan.length ? `<details><summary>${kalan.length} gelişme daha<span class="ok" aria-hidden="true"></span></summary>${liste(kalan)}</details>` : '') : '<p>Kayda geçen bir gelişme yok.</p>'}</div>`;
  }

  /* ---- veri ---- */
  function donemKur() {
    const l = cift(A.id, B.id).filter((k) => !firma || k.firma === firma).map((k) => ({ ...k, v: k.a === A.id ? k.aOran : 100 - k.aOran }));
    donemler = [...new Set(l.map((k) => k.ay))].sort().map((ay) => { const an = l.filter((k) => k.ay === ay).sort((x, y) => y.bitis.localeCompare(x.bitis)); return { ay, an, v: ort(an.map((k) => k.v)) }; });
    // Bu ikili için yeni anket çıkmayan son ay: son ölçüm durur, olaylar gösterilir
    const sonD = donemler.at(-1), buAy = bugun().slice(0, 7);
    const sonV = sonOran(A.id, B.id); // yarış her zaman son anketin sonucuyla biter
    if (!firma && buAy > sonD.ay) donemler.push({ ay: buAy, an: [], v: sonV, bos: sonD.ay, son: true });
    else if (!firma) Object.assign(sonD, { v: sonV, son: true });
    // eğri aylık ortalamaların dışına taşmasın diye tekdüze kübik eğimler
    const f = donemler.slice(1).map((d, i) => d.v - donemler[i].v);
    egim = donemler.map((_, i) => (i === 0 ? f[0] || 0 : i === f.length ? f[i - 1] : f[i - 1] * f[i] <= 0 ? 0 : 2 * f[i - 1] * f[i] / (f[i - 1] + f[i])));
    t = 0; gosterilen = -1; onde = null;
    $('[data-kaydir]').max = donemler.length - 1;
    gecmisKur();
  }
  function deger(p) {
    if (p <= 0) return donemler[0].v;
    const i = Math.min(Math.floor(p), donemler.length - 2);
    if (i < 0 || p >= donemler.length - 1) return donemler.at(-1).v;
    const x = p - i, x2 = x * x, x3 = x2 * x;
    return (2 * x3 - 3 * x2 + 1) * donemler[i].v + (x3 - 2 * x2 + x) * egim[i] + (3 * x2 - 2 * x3) * donemler[i + 1].v + (x3 - x2) * egim[i + 1];
  }
  const gecis = (i) => i > 0 && (donemler[i].v >= 50) !== (donemler[i - 1].v >= 50);

  /* ---- çizim ---- */
  function olc() {
    const w = sahne.clientWidth, h = sahne.clientHeight, k = $('.kumanda').offsetHeight, dar = w < 700, ay = $('.ay'), yanlar = [...kutu.querySelectorAll('.yaris-ust .yan')];
    olcu = { w, h: h - k, ust: ay.offsetTop + ay.offsetHeight + 8, bas: Math.max(...yanlar.map((y) => y.offsetTop + y.offsetHeight)) + 28, kenar: dar ? 20 : Math.max(32, w * 0.06) };
    const o = $('[data-orta]');
    o.setAttribute('x1', w / 2); o.setAttribute('x2', w / 2); o.setAttribute('y1', olcu.ust); o.setAttribute('y2', olcu.h);
  }
  function gecmisKur() {
    gecmis.replaceChildren(...donemler.map((d, i) => {
      const g = document.createElementNS(NS, 'g'), x = (v) => v / 100 * olcu.w;
      g.innerHTML = `<text x="${olcu.kenar}" y="5" fill="#fff" font-size="14">${ayAdi(d.ay, false)}</text>${d.an.map((k) => `<circle cx="${x(k.v).toFixed(1)}" r="4" fill="#fff" opacity=".55"/>`).join('')}${d.bos ? `<text x="${olcu.w - olcu.kenar}" y="5" fill="#fff" font-size="15" text-anchor="end">${beri().gun} gündür anket yok</text>` : ''}${gecis(i) ? `<text x="${olcu.w - olcu.kenar}" y="5" fill="#fff" font-size="15" font-weight="700" text-anchor="end">${kacis((d.v >= 50 ? A : B).kisa)} öne geçti</text>` : ''}`;
      return g;
    }));
  }
  function ciz() {
    const { w, h, ust, bas } = olcu, yaris = sahne.dataset.kip === 'yaris', x = (v) => (50 + (v - 50) * acilis) / 100 * w;
    const p = azHareket ? Math.round(t) : t;
    if (!yaris && acilis === 0) {
      sol.setAttribute('d', `M0 0H${w / 2}V${h + 2000}H0Z`); sinir.setAttribute('d', ''); uc.setAttribute('cy', -50); gecmis.style.display = 'none';
      return;
    }
    gecmis.style.display = '';
    const v = deger(p); let d = `${x(v).toFixed(1)} ${ust}V${bas}`;
    for (let y = bas; y <= h + 8; y += 6) d += `L${x(deger(p - (y - bas) / SATIR)).toFixed(1)} ${y.toFixed(0)}`;
    sol.setAttribute('d', `M0 0H${x(v).toFixed(1)}L${d}L0 ${h + 200}Z`); sinir.setAttribute('d', 'M' + d);
    uc.setAttribute('cx', x(v)); uc.setAttribute('cy', bas);
    [...gecmis.children].forEach((g, i) => {
      const y = bas + (p - i) * SATIR, gor = i <= p + 0.3 && y < h + 10;
      g.style.display = gor ? '' : 'none';
      if (gor) { g.setAttribute('transform', `translate(0 ${y.toFixed(1)})`); g.style.opacity = acilis * sinirla((h - y) / 60, 0, 1) * sinirla((p - i) / 0.3 + 1, 0, 1); }
    });
    const gorunen = yuv(50 + (v - 50) * acilis);
    $('[data-oran=a]').textContent = '%' + sayi(gorunen); $('[data-oran=b]').textContent = '%' + sayi(100 - gorunen);
    if (document.activeElement !== $('[data-kaydir]') || oynuyor) $('[data-kaydir]').value = p;
    $('[data-kaydir]').style.setProperty('--dolu', (donemler.length > 1 ? p / (donemler.length - 1) * 100 : 100) + '%');
    const i = Math.round(p);
    const lider = Math.abs(v - 50) < 0.03 ? onde : v >= 50 ? 'a' : 'b';
    if (lider !== onde || i !== gosterilen) durumYaz(lider, i);
  }
  // Geride kalanın önde çıktığı en yeni anket, o aya kadar
  function ondeOldugu(k, i) {
    for (let j = i; j >= 0; j--) {
      const m = donemler[j].an.filter((x) => (k === 'a' ? x.v > 50 : x.v < 50)).sort((x, y) => (k === 'a' ? y.v - x.v : x.v - y.v))[0];
      if (m) return `Önde: %${sayi(k === 'a' ? m.v : 100 - m.v)} ${m.firma}, ${ayAdi(m.ay, false)}`;
    }
    return '';
  }
  const kaynak = (x) => `<a href="${kacis(x.link)}" target="_blank" rel="noopener">${kacis(x.kaynak)}</a>`;
  const gunAdi = (t) => new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(t + 'T00:00:00Z'));
  function olaylariYaz({ ay, bos }) {
    if (bos) {
      const b = beri(), o = b.olaylar.find((x) => x.olculmedi) || b.olaylar[0];
      $('[data-olaylar]').innerHTML = '';
      $('[data-manset]').innerHTML = `<strong>${b.gun} gündür yeni anket yok</strong> ${o ? `<button type="button" data-tumu>${b.olaylar.length} gelişme</button> <span${o.onemli ? ' class="onemli"' : ''}>${kacis(o.olculmedi || o.metin + '.')}</span>` : ''}`;
      return;
    }
    const l = veri.olaylar.filter((o) => o.tarih.startsWith(ay)), ilgi = (o) => (o.kim.some((k) => k === A.id || k === B.id) ? 0 : o.kim.length ? 2 : 1);
    l.sort((x, y) => ilgi(x) - ilgi(y) || !!y.onemli - !!x.onemli || yeniden(x, y));
    $('[data-manset]').innerHTML = l.length ? `<span${l[0].onemli ? ' class="onemli"' : ''}><strong>${gunAdi(l[0].tarih)}</strong> ${kacis(l[0].metin)}. ${kaynak(l[0])}</span>` : '';
    $('[data-olaylar]').innerHTML = l.length ? `<h3>${ayAdi(ay)} ayında öne çıkan olaylar</h3><ul>${[...l].sort(yeniden).map((o) => `<li${o.onemli ? ' class="onemli"' : ''}><strong>${gunAdi(o.tarih)}</strong> ${kacis(o.metin)}. ${kaynak(o)}</li>`).join('')}</ul>` : '';
  }
  function panoYaz() {
    const hepsi = cift(A.id, B.id), firmalar = [...new Set(hepsi.map((k) => k.firma))];
    const sonuclar = firmalar.map((f) => { const k = hepsi.filter((x) => x.firma === f).sort((x, y) => y.ay.localeCompare(x.ay))[0]; return { f, ay: k.ay, bitis: k.bitis, link: k.link, v: k.a === A.id ? k.aOran : 100 - k.aOran }; });
    const blok = (x, sol) => {
      const l = sonuclar.map((s) => ({ ...s, v: sol ? s.v : 100 - s.v })).filter((s) => s.v > 50).sort((p, q) => q.bitis.localeCompare(p.bitis)), e = veri.etkenler[x.id];
      const madde = (m) => `<li>${kacis(m.metin)} ${kaynak(m)}</li>`;
      return `<section style="--renk:${x.renk}"><h3>${kacis(x.kisa)}</h3><h4>Nerede önde</h4><ul>${l.length ? `<li>Son ölçümünde onu önde gösteren firmalar: ${l.map((s) => `<a href="${kacis(s.link)}" target="_blank" rel="noopener">${kacis(s.f)}</a> %${sayi(s.v)} (${ayAdi(s.ay)})`).join(', ')}.</li>` : '<li>Bu ikilide firmaların son ölçümlerinde önde değil.</li>'}${e.guclu.map(madde).join('')}</ul><h4>Onu zorlayan etkenler</h4><ul>${e.zor.map(madde).join('')}</ul></section>`;
    };
    $('[data-pano]').innerHTML = `<div class="pano">${blok(A, true)}${blok(B, false)}</div><p class="tercih">Geride görünmek kaybetmek demek değil, tercih seçmenin. Aralık 2026’da kararsızlar, oy kullanmayacaklar ve cevap vermeyenler toplam %31,8’di (ASAL). <a href="https://www.gazeteemek.net/secim-anketinde-dikkat-ceken-sonuc-kararsizlarin-orani-yuzde-318" target="_blank" rel="noopener">Gazete Emek</a></p>`;
  }
  function durumYaz(lider, i) {
    const degisti = onde && lider !== onde;
    onde = lider;
    for (const k of ['a', 'b']) {
      const y = $(`[data-yan=${k}]`), e = $(`[data-durumu=${k}]`);
      y.classList.toggle('onde', k === lider);
      if (k !== lider) { e.textContent = ondeOldugu(k, i); y.classList.remove('gecti'); }
      else if (degisti) { y.classList.remove('gecti'); void y.offsetWidth; y.classList.add('gecti'); e.textContent = 'Öne geçti'; }
      else if (!y.classList.contains('gecti') || !gecis(i)) { y.classList.remove('gecti'); e.textContent = `${donemler[i].son ? 'Son anket: ' : ''}${sayi(2 * donemler[i].v - 100)} puan önde`; }
    }
    if (i !== gosterilen) { gosterilen = i; $('[data-ay]').textContent = ayAdi(donemler[i].ay); $('[data-kaydir]').setAttribute('aria-valuetext', ayAdi(donemler[i].ay)); ayrintiYaz(i); olaylariYaz(donemler[i]); }
  }
  function bosYaz(d) {
    const e = $('[data-olay]'), it = veri.ilkTur, b = beri();
    e.setAttribute('aria-live', oynuyor ? 'off' : 'polite');
    e.textContent = `${ayAdi(d.ay)}: ${A.kisa} ile ${B.kisa} arasında yeni ikili anket sonucu yok. Sahnede son anketin sonucu duruyor: ${b.son.firma}, ${b.son.tarih}.`;
    const l = [A, B].filter((x) => it.oranlar[x.id]);
    if (it.bitis <= b.son.bitis || !l.length) { $('[data-liste]').innerHTML = ''; return; }
    const satir = (x) => { const [o, s] = it.oranlar[x.id]; return `<tr><th scope="row">${kacis(x.kisa)}</th><td>%${sayi(o)}</td><td>%${sayi(s)}</td><td>${s < o ? '−' : '+'}${sayi(s - o)}</td></tr>`; };
    $('[data-liste]').innerHTML = `<h3>Bu arada yapılan ilk tur anketi</h3><table class="yaris-tablo"><thead><tr><th scope="col">Aday</th><th scope="col">${it.onceki}</th><th scope="col">${it.simdi}</th><th scope="col">Değişim</th></tr></thead><tbody>${l.map(satir).join('')}</tbody></table><p class="yaris-not">${kacis(it.firma)}, ${kacis(it.tarih)}, ${kacis(it.kisi)} kişi, hata payı ±${kacis(it.hataPayi)} puan. Dokuz adaylı soru, ikili yarışla karşılaştırılamaz. ${kaynak(it)}</p>`;
  }
  function ayrintiYaz(i) {
    const d = donemler[i], o = donemler[i - 1];
    if (d.bos) { bosYaz(d); return; }
    const fark = Math.abs(2 * d.v - 100), lider = (d.v >= 50 ? A : B).kisa;
    let olay = fark < 0.05 ? `${ayAdi(d.ay)}: iki aday eşit.` : `${ayAdi(d.ay)}: ${lider} ${gecis(i) ? 'öne geçti' : 'önde'}, fark ${sayi(fark)} puan.`;
    if (o) {
      const ara = (Date.parse(d.ay + '-15') - Date.parse(o.ay + '-15')) / 864e5, ortak = d.an.filter((k) => o.an.some((m) => m.firma === k.firma));
      if (ara > 45) olay += ` Bir önceki anket ${ayAdi(o.ay)} tarihli.`;
      if (!ortak.length) olay += ' Önceki dönemle ortak firma yok, değişim firma farkından gelebilir.';
      else if (!firma) {
        const f = ort(ortak.map((k) => k.v - ort(o.an.filter((m) => m.firma === k.firma).map((m) => m.v))));
        olay += Math.abs(f) < 0.05 ? ' Aynı firmalarda değişim yok.' : ` Yalnızca aynı firmalara bakınca değişim: ${(f > 0 ? A : B).kisa} +${sayi(f)} puan.`;
      }
    }
    const e = $('[data-olay]'); e.setAttribute('aria-live', oynuyor ? 'off' : 'polite'); e.textContent = olay;
    $('[data-liste]').innerHTML = `<table class="yaris-tablo"><thead><tr><th scope="col">Anket</th><th scope="col">${kacis(A.kisa)}</th><th scope="col">${kacis(B.kisa)}</th></tr></thead><tbody>${d.an.map((k) => `<tr><th scope="row"><a href="${kacis(k.link)}" target="_blank" rel="noopener">${kacis(k.firma)}</a><span>${kacis(k.tarih)}, ${k.kisi ? k.kisi.toLocaleString('tr-TR') + ' kişi' : 'kişi sayısı yok'}</span></th><td>%${sayi(k.v)}</td><td>%${sayi(100 - yuv(k.v))}</td></tr>`).join('')}</tbody></table>`;
  }

  /* ---- hareket ---- */
  function canlandir(sure, adim, bitis) {
    cancelAnimationFrame(kare);
    if (azHareket) { adim(1); ciz(); bitis?.(); return; }
    let bas = null;
    const f = (an) => {
      if (!kutu.isConnected) return;
      bas ??= an;
      const x = sinirla((an - bas) / sure, 0, 1);
      adim(yumusak(x)); ciz();
      if (x < 1) kare = requestAnimationFrame(f); else bitis?.();
    };
    kare = requestAnimationFrame(f);
  }
  function dugme() {
    const biten = t >= donemler.length - 1, b = $('[data-oynat]');
    b.setAttribute('aria-label', oynuyor ? 'Durdur' : biten ? 'Baştan oynat' : 'Oynat');
    b.querySelector('path').setAttribute('d', oynuyor ? 'M6 4h4v16H6zM14 4h4v16h-4z' : biten ? 'M12 4a8 8 0 1 0 8 8h-2.6A5.4 5.4 0 1 1 12 6.6V10l5.5-4.7L12 .6z' : 'M7 4v16l13-8z');
  }
  function oynat() {
    if (donemler.length < 2) { oynuyor = false; dugme(); return; }
    if (t >= donemler.length - 1) { t = 0; onde = null; }
    oynuyor = true; son = 0; dugme(); cancelAnimationFrame(kare); kare = requestAnimationFrame(akis);
  }
  function akis(an) {
    if (!oynuyor || !kutu.isConnected) return;
    const gecen = son ? sinirla(an - son, 0, 100) : 0; son = an;
    const i = Math.ceil(t), yavas = i < donemler.length && gecis(i) ? 0.45 : 1; // öne geçiş anı ağır çekim
    t = Math.min(donemler.length - 1, t + gecen / HIZ * yavas);
    ciz();
    if (t >= donemler.length - 1) { oynuyor = false; dugme(); } else kare = requestAnimationFrame(akis);
  }
  function git(n) {
    oynuyor = false;
    const ilk = t, hedef = sinirla(Math.round(n), 0, donemler.length - 1);
    canlandir(260, (x) => { t = x === 1 ? hedef : ilk + (hedef - ilk) * x; }, dugme); dugme();
  }
  function basla() {
    tamAc();
    firma = '';
    const f = [...new Set(cift(A.id, B.id).map((k) => k.firma))].sort((x, y) => x.localeCompare(y, 'tr'));
    $('[data-firma]').innerHTML = '<option value="">Bütün firmalar</option>' + f.map((x) => `<option>${kacis(x)}</option>`).join('');
    kip('yaris'); panoYaz(); olc(); donemKur(); acilis = 0; oynuyor = true; dugme();
    $('[data-oynat]').focus({ preventScroll: true });
    canlandir(1100, (x) => { acilis = x; }, oynat);
  }

  $('[data-basla]').addEventListener('click', basla);
  $('[data-oynat]').addEventListener('click', () => { if (oynuyor) { acilis = 1; git(t); } else { tamAc(); acilis = 1; oynat(); } });
  $('[data-manset]').addEventListener('click', (e) => { if (e.target.closest('[data-tumu]')) { oynuyor = false; dugme(); if (tam) kutu.scrollTo({ top: sahne.offsetHeight, behavior: azHareket ? 'auto' : 'smooth' }); else $('[data-beri]').scrollIntoView(); } });
  $('[data-kapat]').addEventListener('click', tamKapat);
  $('[data-kaynak]').addEventListener('click', () => kutu.scrollTo({ top: kutu.scrollTop > 40 ? 0 : sahne.offsetHeight, behavior: azHareket ? 'auto' : 'smooth' }));
  kutu.addEventListener('scroll', () => { $('[data-kaynak]').textContent = kutu.scrollTop > 40 ? 'Yarışa dön' : 'Kaynaklar'; });
  $('[data-degistir]').addEventListener('click', () => { oynuyor = false; kip('secim'); secimYaz(); canlandir(500, (x) => { acilis = Math.min(acilis, 1 - x); }); $('[data-basla]').focus({ preventScroll: true }); });
  $('[data-firma]').addEventListener('change', (e) => { firma = e.target.value; donemKur(); acilis = 1; ciz(); oynat(); });
  const kay = $('[data-kaydir]');
  kay.addEventListener('input', () => { oynuyor = false; cancelAnimationFrame(kare); acilis = 1; t = Number(kay.value); ciz(); dugme(); });
  kay.addEventListener('change', () => git(Number(kay.value)));
  kay.addEventListener('keydown', (e) => {
    const y = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key];
    if (y) { e.preventDefault(); acilis = 1; t = sinirla(Math.round(t) + y, 0, donemler.length - 1); oynuyor = false; cancelAnimationFrame(kare); kay.value = t; ciz(); dugme(); }
  });
  kutu.querySelectorAll('[data-taraf]').forEach((b) => b.addEventListener('click', () => {
    taraf[b.dataset.taraf] = b.dataset.aday;
    secimYaz(); tamAc();
  }));
  if (window.ResizeObserver) {
    const ro = new ResizeObserver(() => {
      if (!kutu.isConnected) { ro.disconnect(); tamBirak(); return; }
      if (olcu && sahne.clientWidth === olcu.w && sahne.clientHeight - $('.kumanda').offsetHeight === olcu.h) return;
      olc(); if (donemler.length) gecmisKur(); ciz();
    });
    ro.observe(sahne);
  }
  kip('secim'); secimYaz(); olc(); ciz();
};
