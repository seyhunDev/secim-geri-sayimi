// "Seçimi kazan": son ikili anketlerde rakiplerini geçen adayı gösterir. Sonuç her açılışta veriden hesaplanır.
// Kural: her ikilinin yalnız en son anketi sayılır. En az yenilen, eşitlikte en çok rakibi geçen, sonra en zor rakibine karşı oyu yüksek olan kazanır.
(async () => {
  const kok = document.documentElement.dataset.kok || './';
  const [ikili, olay, foto] = await Promise.all(['ikili-anketler', 'olaylar', 'fotograflar'].map(async (n) => (await fetch(`${kok}veri/${n}.json`)).json()));
  const kacis = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const ayYaz = (ay) => new Intl.DateTimeFormat('tr-TR', { timeZone: 'UTC', month: 'short', year: 'numeric' }).format(Date.parse(ay + '-01'));
  const yuzde = (n) => '%' + (Math.round((n + 1e-9) * 10) / 10).toFixed(1).replace('.', ',');
  const EK = { erdogan: 'a', bayraktar: 'a', imamoglu: 'na', yavas: 'a', ozel: 'e', babacan: 'a', kilicdaroglu: 'na' };
  const aday = (id) => ikili.adaylar.find((a) => a.id === id), azalt = matchMedia('(prefers-reduced-motion:reduce)');

  function hesapla() {
    const son = new Map();
    ikili.anketler.forEach((q) => { const k = [q.a, q.b].sort().join(), p = son.get(k); if (!p || q.bitis > p.bitis || (q.bitis === p.bitis && p.yaklasik)) son.set(k, q); });
    const l = ikili.adaylar.map((a) => {
      const mac = [...son.values()].filter((q) => q.a === a.id || q.b === a.id).map((q) => ({ q, rakip: aday(q.a === a.id ? q.b : q.a), oy: q.a === a.id ? q.aOran : 100 - q.aOran })).sort((x, y) => x.oy - y.oy);
      return { a, mac, galip: mac.filter((m) => m.oy > 50).length, maglup: mac.filter((m) => m.oy < 50).length };
    }).filter((x) => x.mac.length);
    return l.sort((x, y) => x.maglup - y.maglup || y.galip - x.galip || y.mac[0].oy - x.mac[0].oy)[0];
  }

  let film, zaman = [], disarida = [], odak;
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
  function ac() {
    if (film) return;
    odak = document.activeElement;
    film = document.createElement('div');
    film.className = 'film kazan'; film.setAttribute('role', 'dialog'); film.setAttribute('aria-modal', 'true'); film.setAttribute('aria-label', 'Son anketlerde kazanan');
    film.innerHTML = '<div class="f-sahne" aria-live="polite"></div><div class="f-ust-cubuk"><div class="f-kumanda"><button type="button" data-yine>Yeniden</button><button type="button" data-cik>Kapat</button></div></div>';
    disarida = [...document.body.children].filter((e) => !e.inert && !e.matches('.muzik,.muzik-ekran,script'));
    disarida.forEach((e) => { e.inert = true; });
    document.body.append(film); document.documentElement.classList.add('film-acik');
    document.dispatchEvent(new CustomEvent('film', { detail: true }));
    film.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) ('cik' in b.dataset ? kapat : oynat)(); });
    document.addEventListener('keydown', tus);
    film.querySelector('[data-cik]').focus({ preventScroll: true });
    oynat();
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
