// "Seçimi kazan": üç adım. 1) son ikili anketlerde rakiplerini geçen aday, 2) 100 seçmenle sonucu ziyaretçi değiştirir, 3) ziyaretçinin ilk üç işi ve kartı.
// Sonuç her açılışta veriden hesaplanır.
// Kural: her ikilinin yalnız en son anketi sayılır. En az yenilen, eşitlikte en çok rakibi geçen, sonra en zor rakibine karşı oyu yüksek olan kazanır.
(async () => {
  const kok = document.documentElement.dataset.kok || './';
  const [ikili, olay, foto, ayar] = await Promise.all(['ikili-anketler', 'olaylar', 'fotograflar', 'ayar'].map(async (n) => (await fetch(`${kok}veri/${n}.json`)).json()));
  const kacis = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const ayYaz = (ay) => new Intl.DateTimeFormat('tr-TR', { timeZone: 'UTC', month: 'short', year: 'numeric' }).format(Date.parse(ay + '-01'));
  const yuzde = (n) => '%' + (Math.round((n + 1e-9) * 10) / 10).toFixed(1).replace('.', ',');
  const EK = { erdogan: 'a', bayraktar: 'a', imamoglu: 'na', yavas: 'a', ozel: 'e', babacan: 'a', kilicdaroglu: 'na' };
  const aday = (id) => ikili.adaylar.find((a) => a.id === id), azalt = matchMedia('(prefers-reduced-motion:reduce)');

  const son = new Map(), cift = (a, b) => [a, b].sort().join();
  ikili.anketler.forEach((q) => { const k = cift(q.a, q.b), p = son.get(k); if (!p || q.bitis > p.bitis || (q.bitis === p.bitis && p.yaklasik)) son.set(k, q); });
  function hesapla() {
    const l = ikili.adaylar.map((a) => {
      const mac = [...son.values()].filter((q) => q.a === a.id || q.b === a.id).map((q) => ({ q, rakip: aday(q.a === a.id ? q.b : q.a), oy: q.a === a.id ? q.aOran : 100 - q.aOran })).sort((x, y) => x.oy - y.oy);
      return { a, mac, galip: mac.filter((m) => m.oy > 50).length, maglup: mac.filter((m) => m.oy < 50).length };
    }).filter((x) => x.mac.length);
    return l.sort((x, y) => x.maglup - y.maglup || y.galip - x.galip || y.mac[0].oy - x.mac[0].oy)[0];
  }

  let film, zaman = [], disarida = [], odak, adim = 0;
  const sonra = (f, ms) => zaman.push(setTimeout(f, ms));
  function oynat() {
    zaman.forEach(clearTimeout); zaman = [];
    const k = hesapla(), [enZor] = k.mac, f = foto.kisiler[k.a.ad], s = film.querySelector('.f-sahne');
    const it = olay.ilkTur, ilk = it && Object.entries(it.oranlar).sort((x, y) => y[1][1] - x[1][1])[0], ilkAday = ilk && aday(ilk[0]);
    const goster = () => {
      film.style.color = '#fff';
      s.innerHTML = `<section class="f-bolum k-kazanan" data-yon="2" style="background:${k.a.renk};color:#fff"><div class="f-ic"><div class="k-kisi">${f ? `<img src="${kok}${kacis(f.dosya)}" alt="">` : ''}<div><p class="k-ust">Son anketlerde kazanan</p><p class="k-ad">${kacis(k.a.kisa)}</p></div></div><p class="f-dev">${yuzde(enZor.oy)}</p><ul>${k.mac.map((m, i) => `<li style="animation-delay:${0.7 + i * 0.14}s"><span>${kacis(m.rakip.kisa)}’${EK[m.rakip.id] || 'a'} karşı <a href="${kacis(m.q.link)}" target="_blank" rel="noopener">${kacis(m.q.firma)}, ${kacis(ayYaz(m.q.ay))}</a></span><b>${yuzde(m.oy)}</b><i style="--o:${m.oy}%"></i></li>`).join('')}</ul>${ilkAday && ilkAday.id !== k.a.id ? `<p class="k-ilk">İlk tur sorusunda ise ${kacis(ilkAday.kisa)} ${yuzde(ilk[1][1])} ile önde.</p>` : ''}</div><p class="f-kaynak">Her ikilinin en son anketi sayıldı${ilkAday && ilkAday.id !== k.a.id ? `. İlk tur: <a href="${kacis(it.link)}" target="_blank" rel="noopener">${kacis(it.firma)}</a>` : ''}. Tahmin değildir</p><div class="k-kagit" aria-hidden="true">${azalt.matches ? '' : Array.from({ length: 70 }, (_, i) => `<i style="left:${Math.random() * 100}%;background:${['#fff', '#5fd3ca', '#ff9f90', '#0a1333'][i % 4]};animation-delay:${(Math.random() * 1.1).toFixed(2)}s;animation-duration:${(2.2 + Math.random() * 2).toFixed(2)}s;--s:${Math.round(Math.random() * 120 - 60)}px"></i>`).join('')}</div></section>`;
    };
    if (azalt.matches) { goster(); return; }
    // Adaylar gittikçe yavaşlayarak geçer
    film.style.color = '#fff';
    s.innerHTML = '<section class="k-secim"><p></p></section>';
    const p = s.querySelector('p'), sira = ikili.adaylar.filter((a) => a.id !== k.a.id);
    let t = 0;
    for (let i = 0; i < 17; i++) { sonra(() => { const a = sira[i % sira.length]; p.textContent = a.kisa; p.parentElement.style.background = a.renk; }, t); t += 65 + i * i * 1.25; }
    sonra(goster, t + 60);
  }
  // 2. adım: 100 seçmen. Başlangıç son ankettir, her kişi dokununca ya da üstünden geçince taraf değiştirir.
  const IK = ikili.adaylar.filter((a) => a.taraf === 'iktidar'), MU = ikili.adaylar.filter((a) => a.taraf !== 'iktidar');
  let sol, sag;
  function degistir() {
    if (!sol) {
      const k = hesapla(), karsi = k.mac.find((m) => m.rakip.taraf !== k.a.taraf)?.rakip || k.mac[0].rakip;
      [sol, sag] = k.a.taraf === 'iktidar' ? [k.a, karsi] : [karsi, k.a];
    }
    const s = film.querySelector('.f-sahne'), sec = (l, a, yon) => `<select data-yon="${yon}" aria-label="${yon === 'sol' ? 'İktidar' : 'Muhalefet'} adayı">${l.map((x) => `<option value="${x.id}"${x === a ? ' selected' : ''}>${kacis(x.kisa)}</option>`).join('')}</select>`;
    film.style.color = '#0a1333';
    s.innerHTML = `<section class="f-bolum k-degis" data-yon="1"><div class="f-ic"><h2 class="f-baslik" tabindex="-1">Sonucu sen değiştir</h2><div class="k-iki"><div class="a">${sec(IK, sol, 'sol')}<strong></strong></div><div class="b">${sec(MU, sag, 'sag')}<strong></strong></div></div><div class="k-alan" aria-hidden="true">${'<i></i>'.repeat(100)}</div><input type="range" min="0" max="100"><p class="k-hukum" role="status"></p></div><p class="f-kaynak"></p></section>`;
    const q = (x) => s.querySelector(x), alan = q('.k-alan'), kisi = [...alan.children], kol = q('input'), [so, sa] = s.querySelectorAll('strong');
    let bas, tarafi = [], boya = null;
    const n = () => tarafi.filter(Boolean).length;
    function yaz() {
      const a = n(), b = 100 - a, onde = a > b ? sol : sag, geri = a > b ? sag : sol, fark = Math.abs(a - bas);
      kisi.forEach((e, i) => e.classList.toggle('a', tarafi[i]));
      so.textContent = a; sa.textContent = b; kol.value = a;
      kol.setAttribute('aria-valuetext', `${sol.kisa} ${a}, ${sag.kisa} ${b}`);
      q('.k-iki .a').classList.toggle('geri', a < b); q('.k-iki .b').classList.toggle('geri', b < a);
      q('.k-hukum').innerHTML = a === b ? '<b>Berabere.</b> Sonucu tek bir oy belirler.' : `<b>${kacis(onde.kisa)} kazanıyor.</b> ${fark ? `${fark} kişinin oyunu değiştirdin.` : `${Math.floor(Math.abs(a - b) / 2) + 1} kişi oyunu değiştirirse ${kacis(geri.kisa)} kazanır.`}`;
    }
    // Sıra soldan sağa sütun sütun dolar; ekran dar ya da geniş olsun sınır düz kalsın diye sütun sayısı ölçülür
    const sutunSira = () => { const w = kisi.map((e) => [e.offsetLeft, e.offsetTop]); return kisi.map((_, i) => i).sort((x, y) => w[x][0] - w[y][0] || w[x][1] - w[y][1]); };
    function kur() {
      const m = son.get(cift(sol.id, sag.id)), oran = m.a === sol.id ? m.aOran : 100 - m.aOran;
      bas = Math.round(oran); tarafi = [];
      s.querySelectorAll('option').forEach((o) => { const solda = o.parentElement.dataset.yon === 'sol'; o.disabled = !son.has(solda ? cift(o.value, sag.id) : cift(sol.id, o.value)); });
      sutunSira().forEach((i, k) => { tarafi[i] = k < bas; kisi[i].style.transitionDelay = `${k * 6}ms`; });
      sonra(() => kisi.forEach((e) => { e.style.transitionDelay = ''; }), 1000);
      s.firstChild.style.setProperty('--a', sol.renk); s.firstChild.style.setProperty('--b', sag.renk);
      kol.setAttribute('aria-label', `100 seçmenden ${sol.kisa} diyenler`);
      q('.f-kaynak').innerHTML = `Başlangıç: <a href="${kacis(m.link)}" target="_blank" rel="noopener">${kacis(m.firma)}, ${kacis(ayYaz(m.ay))}</a>, 100 kişiye yuvarlandı. Tahmin değildir`;
      yaz();
    }
    s.querySelectorAll('select').forEach((e) => e.addEventListener('change', () => { if (e.dataset.yon === 'sol') sol = aday(e.value); else sag = aday(e.value); kur(); }));
    kol.addEventListener('input', () => {
      const h = +kol.value, sira = sutunSira();
      for (let f = h - n(); f > 0; f--) tarafi[sira.find((i) => !tarafi[i])] = true;
      for (let f = n() - h; f > 0; f--) tarafi[sira.findLast((i) => tarafi[i])] = false;
      yaz();
    });
    const degdi = (e) => { const i = kisi.indexOf(document.elementFromPoint(e.clientX, e.clientY)); if (i < 0) return; if (boya === null) boya = !tarafi[i]; if (tarafi[i] !== boya) { tarafi[i] = boya; yaz(); } };
    alan.addEventListener('pointerdown', (e) => { e.preventDefault(); boya = null; alan.setPointerCapture(e.pointerId); degdi(e); alan.onpointermove = degdi; });
    ['pointerup', 'pointercancel'].forEach((o) => alan.addEventListener(o, () => { alan.onpointermove = null; }));
    kur();
  }

  // 3. adım: ziyaretçinin ilk üç işi. Seçimler yalnız bu tarayıcıda kalır, kart da burada çizilir.
  const ISLER = ['Adil mahkemeler', 'Düşen fiyatlar', 'İyi okullar', 'Ödenebilir kira', 'Gençlere iş', 'Rahat emeklilik', 'Özgür basın', 'Temiz doğa', 'Güvenli sokaklar', 'Kolay sağlık'];
  let isler = [];
  try { isler = JSON.parse(localStorage.getItem('secim.isler') || '[]').filter((x) => ISLER.includes(x)).slice(0, 3); } catch { /* depolama kapalı olabilir */ }
  function kart(c) {
    const x = c.getContext('2d'), W = 1080, H = 1350, F = 'Archivo, Arial, sans-serif', { gun, acilis, utc } = ayar.secim;
    const kalan = Math.max(0, Math.floor((Date.parse(`${gun}T${acilis}:00${utc}`) - Date.now()) / 864e5));
    c.width = W; c.height = H;
    x.fillStyle = '#0a1333'; x.fillRect(0, 0, W, H);
    x.fillStyle = '#fff'; x.letterSpacing = '-3px'; x.font = `750 92px ${F}`;
    x.fillText('Seçimi ben', 80, 170); x.fillText('kazansam', 80, 268);
    [0, 1, 2].forEach((i) => {
      const y = 460 + i * 190, dolu = isler[i];
      x.fillStyle = ['#ff9f90', '#5fd3ca', '#fff'][i]; x.globalAlpha = dolu ? 1 : 0.22;
      x.font = `800 150px ${F}`; x.fillText(i + 1, 80, y + 52);
      if (dolu) { x.font = `700 84px ${F}`; x.fillText(dolu, 210, y + 28, W - 280); } else x.fillRect(210, y + 18, 560, 8);
      x.globalAlpha = 1;
    });
    x.fillStyle = '#fff'; x.font = `800 170px ${F}`; x.fillText(kalan, 72, 1250);
    const w = x.measureText(kalan).width; x.letterSpacing = '-1px'; x.font = `600 46px ${F}`;
    x.fillText('gün sonra sandıkta', 104 + w, 1190); x.fillText(new Intl.DateTimeFormat('tr-TR', { timeZone: 'UTC', dateStyle: 'long' }).format(Date.parse(gun)), 104 + w, 1248);
    c.setAttribute('aria-label', `Kart: Seçimi ben kazansam. ${isler.join(', ') || 'Henüz seçim yok'}. ${kalan} gün sonra sandıkta.`);
  }
  // Önce seçim, üçüncü iş seçilince kart. Karttan siteye dönülür; kart sorulmadan kapanmaz.
  let kartta = false;
  function benim() {
    kartta = isler.length === 3;
    film.style.color = '#0a1333';
    film.querySelector('.f-sahne').innerHTML = `<section class="f-bolum k-benim" data-yon="3"><div class="f-ic"></div><p class="f-kaynak">Seçtiklerin yalnız bu cihazda kalır</p></section>`;
    if (kartta) kartGoster(); else sor();
    document.fonts?.load('800 100px Archivo', 'Seçimğışö').then(() => { const c = film?.querySelector('.k-benim canvas'); if (c) kart(c); });
  }
  function sor() {
    kartta = false;
    film.querySelector('.f-ic').innerHTML = `<div class="k-sol"><h2 class="f-baslik" tabindex="-1">Seçimi sen kazansan ilk üç işin ne olurdu?</h2><p class="k-kac" role="status"></p><div class="k-isler">${ISLER.map((i) => `<button type="button" data-is="${i}">${i}</button>`).join('')}</div></div>`;
    boyaIs();
  }
  function boyaIs() {
    film.querySelectorAll('[data-is]').forEach((b) => { const i = isler.indexOf(b.dataset.is); b.setAttribute('aria-pressed', i >= 0); b.disabled = i < 0 && isler.length === 3; });
    film.querySelector('.k-kac').textContent = isler.length ? `${isler.length} / 3 seçildi` : 'Üç tane seç, kartın hazırlansın.';
    const d = film.querySelector('.k-ileri');
    d.textContent = 'Kartımı göster'; d.disabled = !isler.length;
  }
  function kartGoster() {
    kartta = true;
    film.querySelector('.f-ic').innerHTML = `<div class="k-sol"><h2 class="f-baslik" tabindex="-1">Kartın hazır</h2><p class="k-kac">Sakla ya da paylaş. Sandık günü hatırlarsın.</p><div class="k-isler"><button type="button" data-kart>${paylasir ? 'Kartı paylaş' : 'Kartı indir'}</button><button type="button" data-degis>Seçimlerimi değiştir</button></div></div><canvas role="img"></canvas>`;
    kart(film.querySelector('canvas'));
    const d = film.querySelector('.k-ileri');
    d.textContent = 'Siteye devam et'; d.disabled = false;
    film.querySelector('h2').focus({ preventScroll: true });
  }
  // Kapanınca kaldığı yere değil, yarıştan sonraki bölüme iner
  function devam() {
    kapat();
    const l = [...document.querySelectorAll('.sahne,.duello-alt,.ekran')].filter((e) => e.offsetHeight);
    (l[l.findIndex((e) => e.matches('.sahne')) + 1])?.scrollIntoView({ behavior: azalt.matches ? 'instant' : 'smooth', block: 'start' });
  }
  const dosyaYap = (b) => new File([b], 'secimi-ben-kazansam.png', { type: 'image/png' });
  const paylasir = matchMedia('(pointer:coarse)').matches && !!navigator.canShare?.({ files: [dosyaYap(new Blob(['x']))] });
  function kartVer() {
    film.querySelector('canvas').toBlob((b) => {
      if (paylasir) { navigator.share({ files: [dosyaYap(b)] }).catch(() => {}); return; }
      const a = document.createElement('a');
      a.href = URL.createObjectURL(b); a.download = 'secimi-ben-kazansam.png'; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    }, 'image/png');
  }

  function git(i, odakla) {
    zaman.forEach(clearTimeout); zaman = []; adim = i;
    film.querySelector('.f-sahne').setAttribute('aria-live', i ? 'off' : 'polite');
    film.querySelectorAll('.f-cizgi button').forEach((b, k) => { b.style.setProperty('--p', k <= i ? 1 : 0); b.toggleAttribute('aria-current', k === i); });
    const d = film.querySelector('.k-ileri');
    d.disabled = false; d.textContent = ['Sonucu sen değiştir', 'Sen kazansan?', ''][i];
    [oynat, degistir, benim][i]();
    if (odakla) film.querySelector('h2')?.focus({ preventScroll: true });
  }
  function ac() {
    if (film) return;
    odak = document.activeElement;
    film = document.createElement('div');
    film.className = 'film kazan'; film.setAttribute('role', 'dialog'); film.setAttribute('aria-modal', 'true'); film.setAttribute('aria-label', 'Seçimi kazan');
    film.innerHTML = `<div class="f-sahne" aria-live="polite"></div><div class="f-ust-cubuk"><div class="f-cizgi">${['Kazanan', 'Sonucu değiştir', 'Senin işlerin'].map((x, i) => `<button type="button" data-git="${i}" aria-label="${x}"></button>`).join('')}</div><div class="f-kumanda"><button type="button" data-yine>Yeniden</button><button type="button" data-cik>Kapat</button></div></div><button type="button" class="k-ileri"></button>`;
    disarida = [...document.body.children].filter((e) => !e.inert && !e.matches('.muzik,script'));
    disarida.forEach((e) => { e.inert = true; });
    document.body.append(film); document.documentElement.classList.add('film-acik');
    document.dispatchEvent(new CustomEvent('film', { detail: true }));
    film.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return;
      if ('cik' in b.dataset) kapat();
      else if (b.dataset.git) git(+b.dataset.git, true);
      else if (b.dataset.is) { const x = b.dataset.is; isler = isler.includes(x) ? isler.filter((y) => y !== x) : [...isler, x]; try { localStorage.setItem('secim.isler', JSON.stringify(isler)); } catch { /* depolama kapalı olabilir */ } boyaIs(); zaman.forEach(clearTimeout); if (isler.length === 3) sonra(kartGoster, 650); }
      else if ('kart' in b.dataset) kartVer();
      else if ('degis' in b.dataset) { sor(); film.querySelector('h2').focus({ preventScroll: true }); }
      else if ('yine' in b.dataset) { if (adim === 2) isler = []; git(adim); }
      else if (adim === 2) { if (kartta) devam(); else kartGoster(); }
      else git(adim + 1, true);
    });
    document.addEventListener('keydown', tus);
    film.querySelector('[data-cik]').focus({ preventScroll: true });
    git(0);
  }
  function kapat() {
    if (!film) return;
    zaman.forEach(clearTimeout); document.removeEventListener('keydown', tus);
    film.remove(); film = null; document.documentElement.classList.remove('film-acik');
    disarida.forEach((e) => { e.inert = false; });
    document.dispatchEvent(new CustomEvent('film', { detail: false }));
    odak?.focus({ preventScroll: true });
  }
  const tus = (e) => { if (e.key === 'Escape') kapat(); };

  function dugmeKoy() {
    const b = document.querySelector('#sayfa [data-basla]');
    if (!b || b.parentElement.querySelector('.kazan-ac')) return;
    b.insertAdjacentHTML('afterend', '<button type="button" class="kazan-ac">Seçimi kazan</button>');
    b.nextElementSibling.addEventListener('click', ac);
  }
  new MutationObserver(dugmeKoy).observe(document.getElementById('sayfa'), { childList: true, subtree: true });
  dugmeKoy();
})();
