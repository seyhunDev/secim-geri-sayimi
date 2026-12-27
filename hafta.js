// Haftanın özeti: tam ekran, bölüm bölüm oynayan kısa film. Bütün bölümler veri dosyalarından kurulur,
// veri/olaylar.json içindeki sonKontrol gününe kadarki son 7 günü anlatır. Veri yenilenince film de yenilenir.
(async () => {
  const kok = document.documentElement.dataset.kok || './', GUN = 864e5;
  const [ayar, anket, ikili, olay, kararsiz, foto] = await Promise.all(['ayar', 'anketler', 'ikili-anketler', 'olaylar', 'kararsizlar', 'fotograflar'].map(async (n) => (await fetch(`${kok}veri/${n}.json`)).json()));
  const kacis = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const say1 = (n) => (Math.round((n + 1e-9) * 10) / 10).toFixed(1).replace('.', ',');
  const gunu = (g, s) => new Intl.DateTimeFormat('tr-TR', { timeZone: 'UTC', ...s }).format(Date.parse(g + 'T00:00:00Z'));
  const kelime = (m, bas = 0) => m.split(' ').map((k, i) => `<span class="kl"><i style="animation-delay:${(bas + i * 0.055).toFixed(3)}s">${kacis(k)}</i></span>`).join(' ');
  const kisiYaz = (k) => (k ? `${typeof k === 'number' ? k.toLocaleString('tr-TR') : k} kişi` : 'kişi sayısı açıklanmadı');
  const kaynak = (yazi, link) => `<p class="f-kaynak">${kacis(yazi)}${link ? `. <a href="${kacis(link)}" target="_blank" rel="noopener">Kaynak</a>` : ''}</p>`;

  const son = olay.sonKontrol, bas = new Date(Date.parse(son + 'T00:00:00Z') - 6 * GUN).toISOString().slice(0, 10);
  const ayni = bas.slice(0, 7) === son.slice(0, 7);
  const aralik = `${gunu(bas, ayni ? { day: 'numeric' } : { day: 'numeric', month: 'long' })}${ayni ? '–' : ' – '}${gunu(son, { day: 'numeric', month: 'long', year: 'numeric' })}`;
  const { secim } = ayar;
  const kalanGun = () => Math.max(0, Math.floor((Date.parse(`${secim.gun}T${secim.acilis}:00${secim.utc}`) - Date.now()) / GUN));

  // Her bölüm: süre (sn), zemin, içerik. data-say="hedef|başlangıç|ondalık" sayıları canlandırır.
  function bolumler() {
    const l = [], g = kalanGun();
    l.push({ s: 4.2, z: '#5fd3ca', y: '#0a1333', h: `<div class="f-ic f-acilis"><p class="f-ust">${kelime('Haftanın özeti')}</p><p class="f-dev" data-say="${g}|${g + 7}|0">${g + 7}</p><p class="f-alt">${kelime('gün kaldı', 0.5)}</p><p class="f-hafta">${kelime(aralik, 0.8)}</p></div>` });

    const hafta = olay.olaylar.filter((o) => o.tarih >= bas && o.tarih <= son).sort((a, b) => !!b.onemli - !!a.onemli || (a.tarih < b.tarih ? 1 : -1)).slice(0, 3).sort((a, b) => (a.tarih < b.tarih ? 1 : -1));
    hafta.forEach((o, i) => l.push({ s: 4.6, z: o.onemli ? '#cf2418' : i % 2 ? '#e9edf6' : '#0a1333', y: !o.onemli && i % 2 ? '#0a1333' : '#fff',
      h: `<div class="f-ic f-haber"><p class="f-gun"><b>${gunu(o.tarih, { day: 'numeric' })}</b> ${gunu(o.tarih, { month: 'long' })}</p><p class="f-soz${o.metin.length > 70 ? ' uzun' : ''}">${kelime(o.metin, 0.25)}</p></div>${kaynak(o.kaynak, o.link)}` }));

    const p = anket.anketler[0], [x, y] = Object.entries(p.oranlar).sort((a, b) => b[1] - a[1]), enc = x[1] * 1.12;
    const renk = { 'AK Parti': '#1536b5', 'YENİ Parti': '#cf2418' };
    l.push({ s: 5, z: '#fff', y: '#0a1333', h: `<div class="f-ic f-sutun"><p class="f-baslik">${kelime('Son parti anketi')}</p><div class="f-cift">${[x, y].map(([ad, o], i) => `<div style="--h:${(o / enc * 100).toFixed(2)}%;--r:${renk[ad] || '#33415f'};--g:${0.35 + i * 0.18}s"><span class="cubuk"></span><p><strong>%<span data-say="${o}|0|1">0,0</span></strong>${kacis(ad)}</p></div>`).join('')}</div></div>${kaynak(`${p.firma}, ${p.tarih}, ${kisiYaz(p.kisi)}`, p.link)}` });

    const onde = {};
    anket.anketler.forEach((a) => { const [ad] = Object.entries(a.oranlar).sort((m, n) => n[1] - m[1])[0]; (onde[ad] ||= []).push(a); });
    const sira = Object.entries(onde).sort((a, b) => b[1].length - a[1].length);
    if (sira.length > 1) l.push({ s: 5, z: '#0a1333', y: '#fff', h: `<div class="f-ic f-firma"><p class="f-baslik">${kelime(`${anket.anketler.length} firmanın son anketinde kim önde?`)}</p><div class="f-kare">${sira.flatMap(([ad, a]) => a.map((k) => [ad, k.firma])).map(([ad, f], i) => `<span style="--r:${renk[ad] || '#55627f'};animation-delay:${(0.45 + i * 0.09).toFixed(2)}s">${kacis(f)}</span>`).join('')}</div><p class="f-skor">${sira.map(([ad, a]) => `<span style="--r:${renk[ad] || '#55627f'}"><b>${a.length}</b> ${kacis(ad)}</span>`).join('')}</p></div>${kaynak(`${anket.anketler.length} firmanın en yeni anketleri, ayrıntılar Anketler bölümünde`)}` });

    const ay = kararsiz.aylar, k = ay.at(-1), ko = ay.at(-2), n = Math.round(k.kararsiz);
    l.push({ s: 5, z: '#ff9f90', y: '#0a1333', h: `<div class="f-ic f-karar"><div><p class="f-baslik">${kelime('Kararsız seçmen')}</p><p class="f-dev">%<span data-say="${k.kararsiz}|${ko.kararsiz}|1">${say1(ko.kararsiz)}</span></p><p class="f-alt">${kelime(`${ko.ay} ayında %${say1(ko.kararsiz)} idi`, 0.6)}</p></div><div class="f-nokta" role="img" aria-label="Her 100 kişiden ${n} kararsız">${Array.from({ length: 100 }, (_, i) => `<i class="${i < n ? 'd' : ''}" style="animation-delay:${(0.3 + (i % 10 + Math.floor(i / 10)) * 0.045).toFixed(2)}s"></i>`).join('')}</div></div>${kaynak(`ASAL, ${k.tarih}`, k.link)}` });

    const cift = ikili.anketler.filter((a) => a.a === 'erdogan' && a.b === 'imamoglu').sort((a, b) => (a.bitis < b.bitis ? 1 : -1))[0];
    if (cift) {
      const kisi = (id) => ikili.adaylar.find((a) => a.id === id), A = kisi(cift.a), B = kisi(cift.b), bo = 100 - cift.aOran;
      const yuz = (a) => { const f = foto.kisiler[a.ad]; return f ? `<img src="${kok}${kacis(f.dosya)}" alt="">` : ''; };
      l.push({ s: 5.4, z: '#0a1333', y: '#fff', h: `<div class="f-duello" style="--a:${A.renk};--b:${B.renk};--x:${cift.aOran}%"><span class="a"></span><span class="b"></span></div><div class="f-ic f-ikili"><p class="f-baslik">${kelime('Yarışta son durum')}</p><div class="f-iki">${[[A, cift.aOran], [B, bo]].map(([a, o], i) => `<div class="${i ? 'b' : 'a'}">${yuz(a)}<p>${kacis(a.kisa)}</p><strong${o > 50 ? ' class="onde"' : ''}>%<span data-say="${o}|50|1">50,0</span></strong></div>`).join('')}</div></div>${kaynak(`${cift.firma}, ${cift.tarih}, ${kisiYaz(cift.kisi)}. Varsayımsal ikinci tur, tahmin değildir`, cift.link)}` });
    }
    l.push({ s: 5, z: '#5fd3ca', y: '#0a1333', son: true, h: `<div class="f-ic f-son"><p class="f-soz">${kelime(gunu(secim.gun, { day: 'numeric', month: 'long', year: 'numeric' }))}</p><p class="f-alt">${kelime(`${gunu(secim.gun, { weekday: 'long' })}, sandıklar ${secim.acilis.replace(':', '.')}’de açılıyor`, 0.4)}</p><p class="f-son-dugme"><button type="button" data-bastan>Yeniden izle</button><button type="button" data-cik>Siteye dön</button></p></div>` });
    return l;
  }

  let film, liste, no = 0, gecen = 0, onceki = 0, kare, durdu = false, oncekiOdak, disarida = [];
  const azalt = matchMedia('(prefers-reduced-motion:reduce)');

  function goster(i) {
    no = Math.max(0, Math.min(liste.length - 1, i)); gecen = 0;
    const b = liste[no], e = document.createElement('section'), sahne = film.querySelector('.f-sahne');
    e.className = 'f-bolum'; e.dataset.yon = no % 4;
    e.style.cssText = `background:${b.z};color:${b.y}`; e.innerHTML = b.h;
    [...sahne.children].slice(0, -1).forEach((x) => x.remove());
    const eski = sahne.lastElementChild;
    if (eski) { eski.inert = true; eski.classList.add('eski'); }
    sahne.append(e);
    film.style.color = b.y;
    film.querySelectorAll('.f-cizgi button').forEach((d, n) => { d.style.setProperty('--p', n < no ? 1 : 0); d.setAttribute('aria-current', n === no); });
    sayilar(0);
  }
  function sayilar(t) {
    const p = azalt.matches ? 1 : Math.min(1, Math.max(0, (t - 0.45) / 1.5)), y = 1 - (1 - p) ** 4;
    film.querySelectorAll('.f-bolum:last-child [data-say]').forEach((x) => { const [h, b, o] = x.dataset.say.split('|').map(Number), v = b + (h - b) * y; x.textContent = o ? say1(p === 1 ? h : v) : Math.round(v); });
  }
  function adim(t) {
    kare = requestAnimationFrame(adim);
    const d = Math.min(0.1, (t - onceki) / 1000); onceki = t;
    if (durdu || document.hidden) return;
    const b = liste[no]; gecen += d; sayilar(gecen);
    film.querySelectorAll('.f-cizgi button')[no].style.setProperty('--p', Math.min(1, gecen / b.s));
    if (gecen >= b.s && !b.son) goster(no + 1);
  }
  function durdur(v) { durdu = v; film.classList.toggle('durdu', v); const d = film.querySelector('[data-dur]'); d.textContent = v ? 'Devam et' : 'Durdur'; }

  function ac() {
    if (film) return;
    liste = bolumler(); oncekiOdak = document.activeElement;
    film = document.createElement('div');
    film.className = 'film'; film.setAttribute('role', 'dialog'); film.setAttribute('aria-modal', 'true'); film.setAttribute('aria-label', 'Haftanın özeti');
    film.innerHTML = `<div class="f-sahne"></div><div class="f-ust-cubuk"><div class="f-cizgi">${liste.map((_, i) => `<button type="button" aria-label="Bölüm ${i + 1}"></button>`).join('')}</div><div class="f-kumanda"><button type="button" data-dur>Durdur</button><button type="button" data-cik>Kapat</button></div></div>`;
    disarida = [...document.body.children].filter((e) => !e.inert && !e.matches('.muzik,.muzik-ekran,script'));
    disarida.forEach((e) => { e.inert = true; });
    document.body.append(film); document.documentElement.classList.add('film-acik');
    film.addEventListener('click', tikla); document.addEventListener('keydown', tus);
    document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {});
    document.dispatchEvent(new CustomEvent('film', { detail: true }));
    durdur(false); goster(0); film.querySelector('[data-dur]').focus({ preventScroll: true });
    onceki = performance.now(); kare = requestAnimationFrame(adim);
  }
  function kapat() {
    if (!film) return;
    cancelAnimationFrame(kare); document.removeEventListener('keydown', tus);
    film.remove(); film = null; document.documentElement.classList.remove('film-acik');
    disarida.forEach((e) => { e.inert = false; });
    if (document.fullscreenElement === document.documentElement) document.exitFullscreen();
    document.dispatchEvent(new CustomEvent('film', { detail: false }));
    oncekiOdak?.focus({ preventScroll: true });
  }
  function tikla(e) {
    const d = e.target.closest('button');
    if (e.target.closest('a')) { durdur(true); return; }
    if (!d) { goster(no + (e.clientX < innerWidth * 0.3 ? -1 : 1)); return; }
    if ('cik' in d.dataset) kapat();
    else if ('bastan' in d.dataset) { goster(0); durdur(false); }
    else if ('dur' in d.dataset) durdur(!durdu);
    else goster([...d.parentElement.children].indexOf(d));
  }
  function tus(e) {
    if (e.key === 'Escape') kapat();
    else if (e.key === 'ArrowRight') goster(no + 1);
    else if (e.key === 'ArrowLeft') goster(no - 1);
    else if (e.key === ' ' && !e.target.closest('button,a')) { e.preventDefault(); durdur(!durdu); }
  }

  // Düğme açılış ekranında durur. Sayfa dönem değişince yeniden çizildiği için gözetlenir.
  function dugmeKoy() {
    const h = document.querySelector('#sayfa header .secim-tarihi');
    if (!h || h.parentElement.querySelector('button.film-ac')) return;
    h.parentElement.insertAdjacentHTML('beforeend', '<button type="button" class="film-ac" aria-label="Haftanın özetini izle"><span class="uzun">Haftanın özetini izle</span><span class="kisa">Özet</span></button>');
    h.parentElement.lastElementChild.addEventListener('click', ac);
  }
  new MutationObserver(dugmeKoy).observe(document.getElementById('sayfa'), { childList: true });
  dugmeKoy();
})();
