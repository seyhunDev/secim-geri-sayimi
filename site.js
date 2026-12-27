// Seçim geri sayımı. Aşamayı seçim tarihinden hesaplar, deneme sayfasında elle seçtirir.
(() => {
  const GUN = 864e5, SAAT = 36e5, DK = 6e4;
  const DILIM = 'Europe/Istanbul';
  const ADLAR = {
    yaris: 'Aday yarışı', kararsiz: 'Kararsızlar', gecenler: 'Parti değiştirenler', neden: 'Neden önemli', kitle: 'Seçmen kitlesi', anket: 'Anketler', sistem: 'Seçim sistemi', takvim: 'Takvim',
    hazirlik: 'Hazırlık listesi', adimlar: 'Oy verme adımları', saatler: 'Oy verme saatleri', saatSaat: 'Saat saat son gün',
    akis: 'Günün akışı', sira: 'Sırada bekleyenler', ilerleme: 'Sayım ilerlemesi', iller: 'İl sonuçları', sonra: 'Bundan sonra',
  };
  const DONEMLER = [['genel', 'Genel'], ['son10', 'Son 10 gün'], ['son5', 'Son 5 gün'], ['son1', 'Son 1 gün'], ['secim', 'Seçim anı'], ['kapandi', 'Sandıklar kapandı'], ['sonuc', 'Sonuçlar']];
  const RENK = { son10: '#5fd3ca', son1: '#5fd3ca' };
  const G = window.GOMULU; // tek dosyalık sürümde veriler sayfanın içinde gelir
  const KOK = document.documentElement.dataset.kok || './';
  let deneme = document.documentElement.dataset.mod === 'deneme';

  const el = (id) => document.getElementById(id);
  const iki = (n) => String(n).padStart(2, '0');
  const yaz = (secenek, t) => new Intl.DateTimeFormat('tr-TR', { timeZone: DILIM, ...secenek }).format(t);
  const saatYaz = (t) => yaz({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }, t).replace(':', '.');
  const gunAy = (t) => yaz({ day: 'numeric', month: 'long' }, t);
  const gunAdi = (t) => yaz({ weekday: 'long' }, t);
  const kacis = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const yuzde = (n) => '%' + (Math.round((n + 1e-9) * 10) / 10).toFixed(1).replace('.', ',');
  const oku = (k, yedek) => { try { return JSON.parse(localStorage.getItem('secim.' + k)) ?? yedek; } catch { return yedek; } };
  const sakla = (k, v) => { try { localStorage.setItem('secim.' + k, JSON.stringify(v)); } catch { /* depolama kapalı olabilir */ } };

  async function getir(yol, tur) {
    if (G) return G[yol];
    const y = await fetch(KOK + yol);
    if (!y.ok) throw new Error(yol + ' ' + y.status);
    return y[tur]();
  }

  let ayar, anketler, ikili, kararsizlar, gecenler, gecisOran, fotograflar, sayfalar, secim, donem = 'genel', kayma = 0, cizilen = '', kapali;

  function secimHesapla(s) {
    const an = (saat) => Date.parse(`${s.gun}T${saat}:00${s.utc}`);
    const acilis = an(s.acilis);
    return { acilis, kapanis: an(s.kapanis), yayin: an(s.yayin), ikinci: acilis + 14 * GUN };
  }
  function asamaBul(t) {
    if (t >= secim.yayin) return 'sonuc';
    if (t >= secim.acilis) return 'secim';
    const kalan = secim.acilis - t;
    return kalan <= GUN ? 'son1' : kalan <= 5 * GUN ? 'son5' : kalan <= 10 * GUN ? 'son10' : 'genel';
  }
  // Deneme sayfasında her dönem için o döneme düşen örnek bir an
  function ornekAn(d) {
    const a = secim.acilis;
    return {
      genel: Math.min(Date.now(), a - 11 * GUN), son10: a - 9 * GUN - 14 * SAAT, son5: a - 4 * GUN - 11 * SAAT - 20 * DK,
      son1: a - 14 * SAAT - 20 * DK, secim: a + (secim.kapanis - a) * 0.38, kapandi: secim.kapanis + (secim.yayin - secim.kapanis) / 2,
      sonuc: secim.yayin + 40 * DK,
    }[d];
  }
  const simdi = () => Date.now() + (deneme ? kayma : 0);

  function anketCiz(kutu) {
    const { partiler, anketler: liste } = anketler, ust = 40;
    const satir = partiler.map((p) => {
      const v = liste.map((a) => a.oranlar[p]).filter((x) => x != null), o = v.reduce((x, y) => x + y, 0) / v.length;
      const nokta = v.map((x) => `<span style="position:absolute;left:${x / ust * 100}%;top:50%;width:9px;height:9px;margin:-4.5px 0 0 -4.5px;border-radius:50%;background:currentColor;opacity:.45"></span>`).join('');
      return `<div style="display:grid;grid-template-columns:92px minmax(0,1fr) 58px;align-items:center;gap:12px;font-size:17px"><span>${kacis(p)}</span><div aria-hidden="true" style="position:relative;height:28px"><div style="position:absolute;left:0;right:0;top:13.5px;height:1px;background:#0a133333"></div>${nokta}<span style="position:absolute;left:${o / ust * 100}%;top:2px;width:4px;height:24px;margin-left:-2px;background:currentColor"></span></div><strong style="text-align:right;font-weight:650;font-variant-numeric:tabular-nums">${yuzde(o)}</strong></div>`;
    }).join('');
    const tablo = (it) => '<dl style="margin:0;flex:1 1 200px;min-width:0">' + it.map(([a, b]) => `<div style="display:flex;justify-content:space-between;gap:12px;padding:5px 0;font-size:15px;line-height:1.4"><dt>${kacis(a)}</dt><dd style="margin:0;font-weight:600;text-align:right;font-variant-numeric:tabular-nums">${kacis(b)}</dd></div>`).join('') + '</dl>';
    const ayrinti = liste.map((a, i) => {
      const oran = partiler.filter((p) => a.oranlar[p] != null).map((p) => [p, yuzde(a.oranlar[p])]);
      const diger = 100 - Object.values(a.oranlar).reduce((x, y) => x + y, 0);
      const link = /^https:\/\//.test(a.link) ? `<a href="${kacis(a.link)}" target="_blank" rel="noopener" style="color:#1536b5;font-size:15px;display:inline-flex;align-items:center;min-height:44px">Kaynağı aç: ${kacis(a.kaynak)}</a>` : '';
      return `<details style="border-top:1px solid #0a133326"><summary style="min-height:52px;display:flex;align-items:center;justify-content:space-between;gap:12px;cursor:pointer;font-size:17px;list-style:none"><strong style="font-weight:650">${kacis(a.firma)}</strong><span style="font-size:15px;display:flex;align-items:center;gap:12px">${kacis(a.tarih)}<span class="ok" aria-hidden="true"></span></span></summary><div style="padding:2px 0 20px"><div style="display:flex;flex-wrap:wrap;gap:8px 32px">${tablo([...oran, ['Diğer partiler', yuzde(diger)]])}${tablo([['Görüşülen', /^\d/.test(a.kisi) ? a.kisi + ' kişi' : a.kisi], ['Kapsam', a.kapsam], ['Yöntem', a.yontem], ['Hata payı', a.hataPayi]])}</div>${link}</div></details>`;
    });
    const kalan = ayrinti.slice(3); // en yeni üç anket açıkta, eskiler tek satırda
    kutu.innerHTML = satir + '<div>' + ayrinti.slice(0, 3).join('') + (kalan.length ? `<details style="border-top:1px solid #0a133326"><summary style="min-height:52px;display:flex;align-items:center;justify-content:space-between;gap:12px;cursor:pointer;font-size:17px;font-weight:650;list-style:none">${kalan.length} anket daha<span class="ok" aria-hidden="true"></span></summary>${kalan.join('')}</details>` : '') + '</div>';
  }

  // Kişinin fotoğrafı. Kayıt veri/fotograflar.json içinde, dosya foto/ klasöründe; değiştirmek için ikisinden biri yeter.
  function foto(ad) {
    const f = fotograflar.kisiler[ad];
    if (!f || !/^foto\/[\w-]+\.(jpe?g|png|webp)$/.test(f.dosya)) return '';
    const yol = G ? G[f.dosya] : KOK + f.dosya;
    return yol ? `<img src="${kacis(yol)}" alt="${kacis(ad)}" loading="lazy" decoding="async"${f.odak ? ` style="object-position:${kacis(f.odak)}"` : ''}>` : '';
  }
  const basHarf = (ad) => { const p = ad.split(' '); return p[0][0] + p.at(-1)[0]; };
  const portre = (ad) => `<span class="portre">${foto(ad) || `<span aria-hidden="true">${kacis(basHarf(ad))}</span>`}</span>`;

  function kararsizCiz(kutu) {
    const TUR = [['kararsiz', 'Kararsız'], ['oyVermez', 'Oy kullanmayacak'], ['protesto', 'Protesto oyu'], ['cevapsiz', 'Fikri yok, cevap yok']];
    const l = kararsizlar.anketler, toplam = (a) => TUR.reduce((t, [k]) => t + (a[k] || 0), 0), ilk = l[0];
    // 100 nokta, 100 seçmen: ilk anketteki her grup kendi sayısı kadar nokta alır
    const nokta = TUR.flatMap(([k]) => Array(Math.round(ilk[k] || 0)).fill(k)), n = nokta.length;
    const adlar = (a) => TUR.filter(([k]) => a[k] != null).map(([k, ad]) => `<span class="${k}"><b>${yuzde(a[k])}</b> ${ad}</span>`).join('');
    const aylar = kararsizlar.aylar, fark = toplam(aylar[0]) - toplam(aylar.at(-1));
    const kaynak = (x) => `<a href="${kacis(x.link)}" target="_blank" rel="noopener">${kacis(x.kaynak)}</a>`;
    kutu.innerHTML = `<div class="ekran iki" data-gir><div class="ozet"><h2>Kararsızlar sonucu değiştirebilir</h2><p class="buyuk" aria-label="${yuzde(toplam(ilk))}"><span aria-hidden="true" data-say="${toplam(ilk)}">${yuzde(toplam(ilk))}</span></p><p>Her 100 seçmenden ${n}’si bir parti tercihi belirtmedi. ${kacis(ilk.firma)}, ${kacis(ilk.tarih)}, ${kacis(ilk.kisi)} kişi. ${kaynak(ilk)}</p></div>
<div class="yuz"><div class="noktalar" role="img" aria-label="100 seçmenden ${n} kişi tercih belirtmedi">${Array.from({ length: 100 }, (_, i) => `<i class="${nokta[i] || ''}" style="--s:${i}"></i>`).join('')}</div><p class="turler">${adlar(ilk)}</p></div>
</div><div class="ekran hesap" data-hesap></div>
<div class="ekran iki" data-gir><div><h2>Tercih belirtmeyenler ${yuzde(Math.abs(fark)).slice(1)} puan ${fark > 0 ? 'azaldı' : 'arttı'}</h2><p>${kacis(aylar[0].ay)} – ${kacis(aylar.at(-1).ay)} 2026, ASAL’ın aynı soruyla yaptığı ölçümler. Her sütunun içi o ayın dağılımını gösterir.</p><p class="turler">${TUR.filter(([k]) => aylar[0][k] != null).map(([k, ad]) => `<span class="${k}">${ad}</span>`).join('')}</p></div>
<div class="sutunlar">${aylar.map((a, i) => `<div><strong>${yuzde(toplam(a))}</strong><div class="sutun" style="height:calc(var(--boy) * ${toplam(a) / 40});--s:${i}">${TUR.filter(([k]) => a[k]).reverse().map(([k]) => `<i class="${k}" style="flex:${a[k]}">${yuzde(a[k])}</i>`).join('')}</div><span>${kacis(a.ay)}</span>${kaynak(a)}</div>`).join('')}</div>
</div><div class="ekran" data-gir><h2>Diğer anketlerde kararsızlar</h2><ul>${l.slice(1).map((a) => `<li><span><strong>${kacis(a.firma)}</strong> ${kacis(a.tarih)}, ${kacis(a.kisi)} kişi. ${kacis(a.soru)}. ${kaynak(a)}</span><strong class="top" data-say="${toplam(a)}">${yuzde(toplam(a))}</strong><span class="cubuk" aria-hidden="true">${TUR.map(([k]) => (a[k] ? `<i class="${k}" style="width:${a[k]}%"></i>` : '')).join('')}</span><span class="turler">${adlar(a)}</span></li>`).join('')}</ul></div>`;
    hesapCiz(kutu.querySelector('[data-hesap]'), kaynak);
    girisKur(kutu);
  }

  const sakin = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Bölüm ekrana ilk geldiğinde çizimler bir kez canlanır
  function gorunce(e, is) {
    if (sakin() || !window.IntersectionObserver) return;
    e.classList.add('bekliyor');
    new IntersectionObserver((k, g) => { if (k.some((x) => x.isIntersecting)) { g.disconnect(); e.classList.remove('bekliyor'); is?.(); } }, { threshold: 0.35 }).observe(e);
  }
  function yurut(sure, adim) {
    const t0 = performance.now(), kare = (t) => { const p = Math.min(1, Math.max(0, (t - t0) / sure)); if (adim(1 - (1 - p) ** 3) !== false && p < 1) requestAnimationFrame(kare); };
    requestAnimationFrame(kare);
  }
  function girisKur(kutu) {
    kutu.querySelectorAll('[data-gir]').forEach((e) => gorunce(e, () => {
      const s = [...e.querySelectorAll('[data-say]')];
      if (s.length) yurut(1400, (p) => { for (const x of s) x.textContent = yuzde(x.dataset.say * p); });
    }));
  }

  // Kararsızlar iki taraf arasında bölünürse sıra değişir mi: ham oranlarla hesap
  function hesapCiz(kutu, kaynak) {
    const l = kararsizlar.hesap, esik = (h) => (Math.max(h.aOran, h.bOran) + h.kararsiz - Math.min(h.aOran, h.bOran)) / (2 * h.kararsiz) * 100;
    let h = l[0], dokundu = false;
    kutu.innerHTML = `<div class="hesap-ust"><h2>Kararsızlar kime giderse ne olur?</h2><div class="secim-dugme" role="group" aria-label="Anket">${l.map((x, i) => `<button type="button" data-h="${i}">${kacis(x.ad)}</button>`).join('')}</div></div>
<div class="terazi" aria-hidden="true">${['a', 'b'].map((k) => `<div data-k="${k}"><span></span><strong></strong><div class="yol"><i></i><i class="ek"></i></div></div>`).join('')}</div>
<p class="hukum" aria-live="polite"></p>
<div class="kol"><label for="hesapKol">Çubuğu sürükle, 100 kararsızı sen paylaştır</label><div class="pay" data-bolum></div>
<div class="kol-yol"><input id="hesapKol" type="range" min="0" max="100" step="1"><span class="esik" aria-hidden="true"></span></div>
<div class="kol-uc"><button type="button" data-it="5"></button><button type="button" data-orta-al>Ortaya al</button><button type="button" data-it="-5"></button></div></div><p class="dip"></p>`;
    const kol = kutu.querySelector('input'), $ = (q) => kutu.querySelector(q);
    const boya = () => {
      kutu.style.setProperty('--ra', h.aRenk); kutu.style.setProperty('--rb', h.bRenk);
      const s = 1 - kol.value / 100, ekA = h.kararsiz * (1 - s), ekB = h.kararsiz * s, tA = h.aOran + ekA, tB = h.bOran + ekB, ust = Math.max(h.aOran, h.bOran) + h.kararsiz;
      for (const [k, ad, ham, ek, renk, ileri] of [['a', h.a, h.aOran, ekA, h.aRenk, tA > tB], ['b', h.b, h.bOran, ekB, h.bRenk, tB > tA]]) {
        const e = $(`[data-k=${k}]`), [i1, i2] = e.querySelectorAll('i');
        e.style.setProperty('--renk', renk); e.classList.toggle('ileri', ileri);
        e.querySelector('span').textContent = ad; e.querySelector('strong').textContent = yuzde(ham + ek);
        i1.style.width = ham / ust * 100 + '%'; i2.style.width = ek / ust * 100 + '%';
      }
      const yuzB = 100 - Math.round(kol.value);
      $('[data-bolum]').innerHTML = `<span>${kacis(h.a)} <b>${100 - yuzB}</b></span><span><b>${yuzB}</b> ${kacis(h.b)}</span>`;
      kol.setAttribute('aria-valuetext', `${100 - yuzB} ${h.a}, ${yuzB} ${h.b}`);
      kol.style.setProperty('--dolu', kol.value + '%');
      const f = tB - tA, onde = f > 0 ? h.b : h.a;
      $('.hukum').innerHTML = Math.abs(f) < 0.05 ? 'Bu dağılımda <strong>başa baş</strong>' : `Bu dağılımda <strong>${kacis(onde)} ${yuzde(Math.abs(f)).slice(1)} puan önde</strong>`;
    };
    const sec = (i) => {
      h = l[i];
      kutu.querySelectorAll('[data-h]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.h === i));
      const e = esik(h), aGeri = h.aOran < h.bOran, geri = aGeri ? h.a : h.b, sinir = Math.floor(e) + 1; // sıranın değiştiği ilk tam sayı
      const es = $('.esik');
      es.hidden = e > 100;
      if (e <= 100) { es.style.left = `calc(22px + (100% - 44px) * ${(aGeri ? sinir : 100 - sinir) / 100})`; es.textContent = 'Sıra burada değişir'; }
      $('[data-it="5"]').textContent = `+5 ${h.a}`; $('[data-it="-5"]').textContent = `+5 ${h.b}`;
      const kural = e <= 100 ? `Her 100 kararsızdan en az ${sinir} kişi ${kacis(geri)} derse sıra değişir.` : `Kararsızların tamamı ${kacis(geri)} dese bile sıra değişmez.`;
      $('.dip').innerHTML = `<strong>${kural}</strong> Tahmin değil, hesap: kararsızların hepsi bu ikisinden birini seçerse. Ham oranlar ${kacis(h.a)} ${yuzde(h.aOran)}, ${kacis(h.b)} ${yuzde(h.bOran)}, kararsız ${yuzde(h.kararsiz)}. ${kacis(h.firma)}, ${kacis(h.tarih)}, ${kacis(h.kisi)} kişi. ${kaynak(h)}`;
      kol.value = 50; dokundu = false; boya();
    };
    // Bölüm açılınca çubuk iki yana hafifçe oynar ve ortaya döner: oynatılabildiği görünsün diye
    const ipucu = () => yurut(1800, (p) => { if (dokundu || !kutu.isConnected) return false; const x = 1 - Math.cbrt(1 - p); kol.value = x >= 1 ? 50 : 50 + 12 * Math.sin(x * 2 * Math.PI); boya(); });
    kol.addEventListener('pointerdown', () => { dokundu = true; });
    kol.addEventListener('input', () => { dokundu = true; boya(); });
    kutu.addEventListener('click', (o) => {
      const b = o.target.closest('button');
      if (!b) return;
      if (b.dataset.h) sec(+b.dataset.h); else kol.value = b.dataset.it ? +kol.value + +b.dataset.it : 50;
      dokundu = true; boya();
    });
    sec(0);
    gorunce(kutu, () => setTimeout(ipucu, 500));
  }

  function fotoKaynak() {
    const l = Object.entries(fotograflar.kisiler).filter(([ad]) => foto(ad));
    return l.length ? `<details class="foto-kaynak"><summary>Fotoğraf kaynakları<span class="ok" aria-hidden="true"></span></summary><p>${l.map(([ad, f]) => `${kacis(ad)}: <a href="${kacis(f.link)}" target="_blank" rel="noopener">${kacis(f.sahibi)}</a>, ${kacis(f.lisans)}`).join('. ')}.</p></details>` : '';
  }

  function gecenlerCiz(kutu) {
    const g = gecenler, TUR = { baskan: 'Belediye başkanı', meclis: 'Meclis üyesi', vekil: 'Milletvekili' };
    const sayi = (t) => g.kisiler.filter((k) => k.tur === t).length, bul = (ad) => g.kisiler.find((k) => k.ad === ad);
    const link = (x, ad) => `<a href="${kacis(x.link)}" target="_blank" rel="noopener">${kacis(ad || x.kaynak)}</a>`;
    const dar = () => matchMedia('(max-width:859px)').matches;
    const tarih = (k) => k.tarihYazi || yaz({ day: 'numeric', month: 'short', year: 'numeric' }, Date.parse(k.tarih + 'T12:00:00Z'));
    kutu.innerHTML = `<div class="ekran" data-gir><h2>Muhalefetten AK Parti’ye geçenler</h2><dl class="gec-sayi">${Object.entries(TUR).map(([t, ad]) => `<div><dd>${sayi(t)}</dd><dt>${ad.toLocaleLowerCase('tr')}</dt></div>`).join('')}</dl>
<div class="gec-one">${g.onde.map((o, i) => { const k = bul(o.ad); return `<details${i && dar() ? '' : ' open'}><summary>${portre(o.ad)}<div><h3>${kacis(o.ad)}</h3><span>${kacis(k.yer)}, ${tarih(k)}</span></div></summary><p><b>Eleştiri</b> ${kacis(o.elestiri.metin)} ${link(o.elestiri)}</p><p><b>Kendi açıklaması</b> ${kacis(o.yanit.metin)} ${link(o.yanit)}</p></details>`; }).join('')}</div>${fotoKaynak()}</div>${deneme ? '<div class="ekran gec-oran" data-gecis-oran></div><div class="ekran gec-oran" data-gecis-meclis></div>' : ''}
<div class="ekran gec-liste"><div class="gec-ust"><h2>Tam liste</h2><input type="search" placeholder="Ad veya yer ara" aria-label="Ad veya yer ara" autocomplete="off"></div><div class="secim-dugme" role="group" aria-label="Görev">${[['', 'Hepsi'], ...Object.entries(TUR)].map(([t, ad]) => `<button type="button" data-t="${t}">${ad}</button>`).join('')}</div><ol></ol><div class="gec-alt"><button type="button" data-git-sayfa="-1">Önceki</button><span aria-live="polite"></span><button type="button" data-git-sayfa="1">Sonraki</button></div><p class="dip">Liste eksik: Kasım 2026’ya dek 117 başkan ve başkanvekili geçti. YENİ Parti’ye geçenler muhalefette sayıldı. Son kontrol ${yaz({ day: 'numeric', month: 'long', year: 'numeric' }, Date.parse(g.sonKontrol + 'T12:00:00Z'))}.</p></div>`;
    const $ = (q) => kutu.querySelector(q), ol = $('ol'), duz = (x) => x.toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, ''); // “cercioglu” da bulur
    let tur = '', sayfa = 0, adet, genislik = 0;
    const satirlar = new Map(), sakin = matchMedia('(prefers-reduced-motion:reduce)');
    const satir = (k) => {
      if (!satirlar.has(k)) { const a = g.kaynaklar[k.kaynak], li = document.createElement('li'); li.innerHTML = `${portre(k.ad)}<strong>${kacis(k.ad)}</strong><span class="tar">${tarih(k)}</span><span>${kacis(k.yer)}, ${TUR[k.tur].toLocaleLowerCase('tr')}${k.vekil ? ' vekili' : ''}</span><span class="nereden">${kacis(k.onceki)}, ${link(a, a.ad)}</span>`; satirlar.set(k, li); }
      return satirlar.get(k);
    };
    const bos = document.createElement('li'); bos.textContent = 'Bu aramada kimse yok.';
    // Bütün satırlar en uzun satır kadar yer tutar, liste hep aynı boydadır: altındaki düğmeler yerinden oynamaz
    function olc() {
      ol.style.gridAutoRows = ol.style.minHeight = ''; ol.replaceChildren(...g.kisiler.map(satir));
      const boy = Math.ceil(Math.max(...[...ol.children].map((li) => li.getBoundingClientRect().height)));
      ol.replaceChildren(); ol.style.gridAutoRows = boy + 'px'; ol.style.minHeight = boy * Math.ceil(adet / (dar() ? 1 : 2)) + 'px';
    }
    // Satırlar silinip yeniden çizilmez: kalanlar yeni yerine kayar, gelenler belirir
    function dizil(yeni) {
      const eski = [...ol.children], yer = new Map(eski.map((li) => [li, li.getBoundingClientRect()]));
      if (yeni.length === eski.length && yeni.every((li, i) => li === eski[i])) return;
      ol.replaceChildren(...yeni);
      if (sakin.matches || !eski.length) return;
      yeni.forEach((li) => {
        li.getAnimations().forEach((a) => a.cancel());
        const e = yer.get(li), y = li.getBoundingClientRect();
        if (!e) li.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 260, delay: 60, easing: 'ease-out', fill: 'backwards' });
        else if (e.left !== y.left || e.top !== y.top) li.animate([{ transform: `translate(${e.left - y.left}px,${e.top - y.top}px)` }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,.8,.2,1)' });
      });
    }
    const boya = () => {
      // Satır sayısı yalnız genişlik değişince hesaplanır: telefonda klavye açılınca liste değişmesin
      if (genislik !== innerWidth) { genislik = innerWidth; adet = dar() ? (innerHeight < 900 ? 3 : 4) : innerHeight < 760 ? 8 : 12; olc(); }
      const ara = duz($('input').value.trim());
      const l = g.kisiler.filter((k) => (!tur || k.tur === tur) && (!ara || duz(k.ad + ' ' + k.yer + ' ' + k.onceki).includes(ara))), son = Math.max(0, Math.ceil(l.length / adet) - 1);
      sayfa = Math.min(son, Math.max(0, sayfa));
      dizil(l.length ? l.slice(sayfa * adet, (sayfa + 1) * adet).map(satir) : [bos]);
      $('.gec-alt span').innerHTML = `${l.length} kişi, <i>sayfa </i>${sayfa + 1}/${son + 1}`;
      $('[data-git-sayfa="-1"]').disabled = sayfa === 0; $('[data-git-sayfa="1"]').disabled = sayfa === son;
      kutu.querySelectorAll('[data-t]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.t === tur));
    };
    kutu.addEventListener('click', (e) => {
      const t = e.target.closest('[data-t]'), s = e.target.closest('[data-git-sayfa]');
      if (t) { tur = t.dataset.t; sayfa = 0; } else if (s) sayfa += +s.dataset.gitSayfa; else return;
      boya();
    });
    $('input').addEventListener('input', () => { sayfa = 0; boya(); });
    boya(); girisKur(kutu);
    if (deneme) { oranCiz($('[data-gecis-oran]')); meclisCiz($('[data-gecis-meclis]')); }
  }

  // Geçişlerin oranı: önceki partisinin kaçta kaçı, sonra AK Parti'nin payı (veri/gecis-oranlari.json)
  const iyelik = (n) => (n % 10 ? ['', 'i', 'si', 'ü', 'ü', 'i', 'sı', 'si', 'i', 'u'][n % 10] : ['ı', 'u', 'si', 'u', 'ı', 'si', 'ı', 'i', 'i', 'ı'][n / 10 % 10]);
  const pay = (n, t) => Math.round(n / t * 100), kaynakYaz = (l) => l.map((k) => `<a href="${kacis(k.link)}" target="_blank" rel="noopener">${kacis(k.ad)}</a>`).join(', ');
  const secenek = (l, ad) => `<div class="secim-dugme" role="group" aria-label="${ad}">${l.map((x, i) => `<button type="button" data-i="${i}">${kacis(x.ad)}</button>`).join('')}</div>`;
  function secKur(kutu, boya) {
    const sec = (i) => { kutu.querySelectorAll('[data-i]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.i === i)); boya(i); };
    kutu.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) sec(+b.dataset.i); });
    sec(0); gorunce(kutu);
  }
  function oranCiz(kutu) {
    kutu.innerHTML = `<div class="hesap-ust"><h2>Kaçta kaçı geçti?</h2>${secenek(gecisOran.gruplar, 'Görev')}</div><div class="oran-ic" aria-live="polite"></div>`;
    secKur(kutu, (i) => {
      const g = gecisOran.gruplar[i], s = g.sonuc;
      kutu.querySelector('.oran-ic').innerHTML = `<p>${kacis(g.soru)}:</p><div class="oranlar">${g.satirlar.map((x) => `<div><span><b>${kacis(x.parti)}</b> ${x.toplam} ${g.birim}den ${x.gecen}’${iyelik(x.gecen)}${x.not ? `<small>${kacis(x.not)}</small>` : ''}</span><strong>%${pay(x.gecen, x.toplam)}</strong><div class="yol"><i style="width:${x.gecen / x.toplam * 100}%"></i></div></div>`).join('')}</div>
<div class="once-simdi"><h3>${kacis(s.baslik)}</h3>${[['once', s.onceYazi], ['simdi', s.simdiYazi]].map(([k, y]) => `<div class="${k}"><span>${kacis(y)}</span><strong>${s[k]}</strong><span>${s.toplam.toLocaleString('tr-TR')} içinde %${pay(s[k], s.toplam)}</span></div>`).join('')}<p>${kacis(g.ek)}</p></div><p class="dip">${kacis(g.dip)} ${kaynakYaz(g.kaynaklar)}</p>`;
    });
  }
  function meclisCiz(kutu) {
    const { meclisler, renk, meclisNot } = gecisOran;
    kutu.innerHTML = `<div class="hesap-ust"><h2>Mecliste durum ne oldu?</h2>${secenek(meclisler, 'Belediye meclisi')}</div><div class="oran-ic" aria-live="polite"></div>`;
    const cubuk = (d) => {
      const l = Object.entries(d.dagilim), t = l.reduce((a, [, n]) => a + n, 0);
      return `<div class="meclis"><span><b>${kacis(d.yazi)}</b> ${t} üye</span><div class="yol" aria-hidden="true">${l.map(([p, n]) => `<i style="flex:${n};background:${renk[p]}">${n / t > 0.07 ? n : ''}</i>`).join('')}</div><p class="uyeler">${l.map(([p, n]) => `<span style="--r:${renk[p]}">${kacis(p)} <b>${n}</b> %${pay(n, t)}</span>`).join('')}</p></div>`;
    };
    secKur(kutu, (i) => {
      const m = meclisler[i];
      kutu.querySelector('.oran-ic').innerHTML = `<p class="hukum">${kacis(m.olay)} <strong>${kacis(m.sonuc)}</strong></p>${cubuk(m.once)}${cubuk(m.simdi)}<p class="dip">${kacis(m.dip)} ${kaynakYaz(m.kaynaklar)}. ${kacis(meclisNot)}</p>`;
    });
  }

  function hazirlikCiz(kutu, asama) {
    const isler = ayar.hazirlik[asama], anahtar = 'hazirlik.' + asama;
    let ok = oku(anahtar, []);
    kutu.innerHTML = isler.map((ad) => `<button type="button" style="appearance:none;background:transparent;border:0;border-bottom:1px solid color-mix(in srgb,currentColor 15%,transparent);color:inherit;font:inherit;text-align:left;display:flex;align-items:center;gap:14px;min-height:56px;padding:6px 0;cursor:pointer"><span aria-hidden="true" class="isaret" style="flex:none;width:26px;height:26px;box-sizing:border-box;border:2px solid currentColor;border-radius:50%;display:grid;place-items:center"><svg width="14" height="14" viewBox="0 0 18 18"><path d="M3 9.5 7.2 14 15 4.5" fill="none" stroke="#0a1333" stroke-width="3"/></svg></span><span style="font-size:17px;line-height:1.35">${kacis(ad)}</span></button>`).join('');
    const boya = () => {
      [...kutu.children].forEach((b, i) => {
        const v = ok.includes(i), im = b.querySelector('.isaret');
        b.setAttribute('aria-pressed', v); im.style.background = v ? RENK[asama] : 'transparent'; im.firstChild.style.opacity = v ? 1 : 0;
      });
      degerYaz({ tamam: ok.length, toplam: isler.length });
    };
    [...kutu.children].forEach((b, i) => b.addEventListener('click', () => { ok = ok.includes(i) ? ok.filter((x) => x !== i) : [...ok, i]; sakla(anahtar, ok); boya(); }));
    boya();
  }

  function degerYaz(d) {
    for (const [k, v] of Object.entries(d)) document.querySelectorAll(`#sayfa [data-v="${k}"]`).forEach((e) => { if (e.textContent !== String(v)) e.textContent = v; });
  }

  // Büyük sayaç görünürken üst çubuk gizli kalır; sayaç yukarı kayıp kaybolunca açılır
  let gozcu;
  function cubukKur(s) {
    const sayac = s.querySelector('[data-sayac]'), cubuk = s.querySelector('[data-ust]');
    if (!sayac || !cubuk) return;
    gozcu = new IntersectionObserver(([g]) => cubuk.classList.toggle('acik', !g.isIntersecting && g.boundingClientRect.top < 0), { rootMargin: '-52px 0px 0px' });
    gozcu.observe(sayac);
  }

  // Bölüm yerine oturma: kaydırma durunca, gidilen yöndeki bölüm yarıyı geçtiyse tamamlanır.
  // Ziyaretçi hiçbir zaman gittiği yönün tersine çekilmez (yalnız hızlı kaydırmada küçük taşma düzelir), yoksa yavaş kaydıran yerinde sayar.
  function oturKur() {
    const kok = document.documentElement, BOLUM = '#sayfa header,.ekran,.sahne,.duello-alt,#sayfa [data-bilesen]:not([data-bilesen=yaris],[data-bilesen=kararsiz],[data-bilesen=gecenler])>section';
    const azalt = matchMedia('(prefers-reduced-motion:reduce)');
    // Tekerlek olayı geldiğinde tarayıcı çoktan kaydırmış olabilir; bu yüzden başlangıç, son durulan yerdir
    let bas = scrollY, elle = false, parmak = false, saat;
    const kur = () => { clearTimeout(saat); saat = setTimeout(otur, 160); };
    function otur() {
      if (parmak) return;
      const gidilen = scrollY - bas, h = innerHeight, benim = elle; bas = scrollY; elle = false;
      if (!benim || Math.abs(gidilen) < 4 || !kok.classList.contains('otur') || kok.classList.contains('film-acik') || document.querySelector('.tam,input[type=search]:focus')) return;
      const ust = [...document.querySelectorAll(BOLUM)].filter((e) => e.offsetHeight).map((e) => e.getBoundingClientRect().top - (e.matches('header') && !e.previousElementSibling?.matches('[style*=sticky]') ? 0 : 52));
      const yon = Math.sign(gidilen), ileri = ust.filter((y) => y * yon > 1 && y * yon < h * 0.48).sort((a, b) => a * yon - b * yon)[0];
      const tasma = Math.abs(gidilen) > h * 0.5 ? ust.find((y) => y * yon < -1 && y * yon > -h * 0.15) : undefined;
      const git = tasma ?? ileri;
      if (git === undefined) return;
      bas = scrollY + git; scrollBy({ top: git, behavior: azalt.matches ? 'instant' : 'smooth' });
    }
    addEventListener('wheel', (e) => { if (!e.ctrlKey) { elle = true; kur(); } }, { passive: true });
    addEventListener('touchstart', () => { parmak = elle = true; clearTimeout(saat); }, { passive: true });
    ['touchend', 'touchcancel'].forEach((o) => addEventListener(o, (e) => { if (e.touches.length) return; parmak = false; kur(); }, { passive: true }));
    addEventListener('scroll', kur, { passive: true });
  }

  function sayfaCiz(asama) {
    const s = el('sayfa');
    gozcu?.disconnect();
    if (asama === 'sonuc' && !ayar.sonucBagli && !deneme) {
      s.innerHTML = '<div class="bekle"><h1>Sonuçlar bekleniyor</h1><p>Resmî sonuç bağlantısı kurulunca sonuçlar burada görünecek.</p></div>';
      document.body.style.background = '#fff';
      return;
    }
    s.innerHTML = sayfalar[asama];
    cubukKur(s);
    document.body.style.background = s.querySelector('[data-zemin]').dataset.zemin;
    s.querySelectorAll('[data-bilesen]').forEach((b) => {
      b.hidden = !ayar.bilesenler[asama].includes(b.dataset.bilesen) || (deneme && (kapali[asama] || []).includes(b.dataset.bilesen));
    });
    const a = s.querySelector('[data-anket]'), h = s.querySelector('[data-isler]');
    if (a) anketCiz(a);
    if (h) hazirlikCiz(h, asama);
    const kz = s.querySelector('[data-kararsiz]');
    if (kz) kararsizCiz(kz);
    const gc = s.querySelector('[data-gecenler]');
    if (gc) gecenlerCiz(gc);
    const y = s.querySelector('[data-yaris]');
    if (y && window.yarisKur) window.yarisKur(y, { ...ikili, foto });
    const { acilis, kapanis, yayin, ikinci } = secim, tarih = (t) => gunAy(t) + ', ' + saatYaz(t), gs = (t) => gunAdi(t) + ' ' + saatYaz(t);
    const onceki18 = acilis - 14 * SAAT, uzun = { day: 'numeric', month: 'long', year: 'numeric', weekday: 'long' };
    degerYaz({
      tarihYazi: yaz(uzun, acilis), ikinciTarihYazi: yaz(uzun, ikinci), ikinciTarih: tarih(ikinci),
      acilisTarih: tarih(acilis), kapanisTarih: tarih(kapanis), yayinTarih: tarih(yayin), propagandaTarih: tarih(onceki18),
      acilisSaat: saatYaz(acilis), kapanisSaat: saatYaz(kapanis), yayinSaat: saatYaz(yayin),
      acilisGun: gs(acilis), propagandaGun: gs(onceki18), alkolGun: gs(acilis - 2 * SAAT),
      anketTarih: yaz({ day: 'numeric', month: 'long', year: 'numeric' }, Date.parse(anketler.sonKontrol + 'T12:00:00Z')),
    });
  }

  function akisCiz(asama, t) {
    const s = el('sayfa'), { acilis, kapanis, yayin } = secim, kalan = acilis - t;
    const kur = (k, imza, html) => { const e = s.querySelector(k); if (e && e.dataset.imza !== imza) { e.dataset.imza = imza; e.innerHTML = html(); } return e; };
    const bugun10 = 9 - Math.floor(kalan / GUN);
    const g = kur('[data-gunler]', 'g' + bugun10, () => Array.from({ length: 10 }, (_, i) => `<div style="height:14px;border-radius:7px;background:${i <= bugun10 ? '#0a1333' : '#fff'}"></div>`).join(''));
    if (g) g.setAttribute('aria-label', `Son on günün ${bugun10 + 1}. günü`);
    const b5 = 4 - Math.floor(kalan / GUN);
    kur('[data-bes]', 'b' + b5, () => ayar.besGun.map((ad, i) => `<li${i === b5 ? ' aria-current="date"' : ''} style="flex:1 1 0;display:flex;flex-direction:column;justify-content:flex-end;gap:10px"><div style="height:${30 * (5 - i)}px;background:${i === b5 ? '#0a1333' : i < b5 ? '#0a133340' : '#fff'}"></div><span style="font-size:16px;line-height:1.35"><strong style="font-weight:750">${yaz({ weekday: 'short' }, acilis - (5 - i) * GUN)}</strong><span class="gz"> ${kacis(ad)}</span></span></li>`).join(''));
    const saat = 23 - Math.floor(kalan / SAAT);
    kur('[data-saatler]', 's' + saat, () => Array.from({ length: 24 }, (_, i) => { const n = i === 10 || i === 23; return `<div style="flex:1;height:${n ? 56 : 28}px;background:${i < saat ? '#ffffff40' : i === saat || n ? '#5fd3ca' : '#fff'}"></div>`; }).join(''));
    const il = s.querySelector('[data-ilerleme]');
    if (il) il.style.width = Math.min(100, Math.max(0, (t - acilis) / (yayin - acilis) * 100)) + '%';
    if (asama === 'secim') {
      const acik = t < kapanis;
      degerYaz(acik ? { secimBaslik: 'Sandıklar açık', secimSayac: 'Kapanışa kalan', secimKisa: 'Kapanışa' } : { secimBaslik: 'Sandıklar kapandı', secimSayac: 'Yayın yasağının bitişine kalan', secimKisa: 'Yasağın bitişine' });
      s.querySelectorAll('header a, [data-bilesen="sira"], [data-bilesen="adimlar"]').forEach((e) => { if (!acik) e.hidden = true; });
    }
  }

  function tik() {
    const t = simdi(), asama = asamaBul(t), imza = [asama, asama === 'secim' && t >= secim.kapanis, deneme].join();
    if (imza !== cizilen) { cizilen = imza; sayfaCiz(asama); }
    const hedef = asama === 'secim' ? (t < secim.kapanis ? secim.kapanis : secim.yayin) : asama === 'sonuc' ? secim.ikinci : secim.acilis;
    const s = Math.max(0, Math.ceil((hedef - t) / 1000)), gun = Math.floor(s / 86400), saat = iki(Math.floor(s / 3600) % 24), dk = iki(Math.floor(s / 60) % 60), sn = iki(s % 60);
    degerYaz({ gun, saat, dk, sn, toplamSaat: iki(Math.floor(s / 3600)), kisa: (gun ? gun + ' gün ' : '') + saat + ':' + dk + ':' + sn, simdi: saatYaz(t) });
    akisCiz(asama, t);
  }

  function panelCiz() {
    const p = el('panel'), alt = el('alt');
    if (alt) alt.innerHTML = !deneme && ayar.denemeYayini ? '<div><span></span><a data-git="deneme" href="deneme/">Deneme sayfası</a></div>' : '';
    if (!deneme) { p.className = ''; p.innerHTML = ''; return; }
    const d = ayar.secimDeneme, asama = donem === 'kapandi' ? 'secim' : donem;
    const acikti = p.querySelector('details')?.open;
    p.className = 'panel';
    p.innerHTML = `<div><div class="ust"><h2>Deneme sayfası</h2><a data-git="canli" href="../">Siteye dön</a></div>
<div class="donem" role="group" aria-label="Dönem">${DONEMLER.map(([k, ad]) => `<button type="button" data-donem="${k}" aria-pressed="${k === donem}">${ad}</button>`).join('')}</div>
<details${acikti ? ' open' : ''}><summary>Tarih ve bileşenler<span class="ok" aria-hidden="true"></span></summary>
<div class="secenek"><label>Seçim günü <input type="date" name="gun" value="${kacis(d.gun)}" required></label><label>Açılış <input type="time" name="acilis" value="${kacis(d.acilis)}" required></label><label>Kapanış <input type="time" name="kapanis" value="${kacis(d.kapanis)}" required></label></div>
<div class="secenek" role="group" aria-label="Bu sayfanın bileşenleri">${ayar.bilesenler[asama].map((b) => `<label><input type="checkbox" data-b="${b}"${(kapali[asama] || []).includes(b) ? '' : ' checked'}>${ADLAR[b]}</label>`).join('')}</div>
<p id="hata" role="alert" style="margin:0"></p><button type="button" data-sifirla>Denemeyi sıfırla</button></details></div>`;
    p.querySelector('.donem [aria-pressed=true]').scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  function donemSec(d) { donem = d; kayma = ornekAn(d) - Date.now(); cizilen = ''; sakla('donem', d); tik(); }
  function kipKur(yeni) {
    deneme = yeni; cizilen = '';
    secim = secimHesapla(deneme ? ayar.secimDeneme : ayar.secim);
    panelCiz();
    if (deneme) donemSec(donem); else tik();
  }

  function olaylar() {
    const p = el('panel');
    document.addEventListener('click', (e) => {
      const git = e.target.closest('[data-git]');
      if (git && G) { e.preventDefault(); kipKur(git.dataset.git === 'deneme'); scrollTo(0, 0); }
    });
    p.addEventListener('click', (e) => {
      const d = e.target.closest('[data-donem]');
      if (d) { donem = d.dataset.donem; panelCiz(); donemSec(donem); p.querySelector(`[data-donem="${donem}"]`).focus(); }
      if (e.target.closest('[data-sifirla]')) { kapali = {}; ayar.secimDeneme = { ...ayar.secim }; sakla('kapali', kapali); sakla('tarih', null); kipKur(true); }
    });
    p.addEventListener('change', (e) => {
      const { b } = e.target.dataset, asama = donem === 'kapandi' ? 'secim' : donem;
      if (b) {
        const l = kapali[asama] || [];
        kapali[asama] = e.target.checked ? l.filter((x) => x !== b) : [...l, b];
        sakla('kapali', kapali); cizilen = ''; tik();
      } else if (e.target.name) {
        const y = { ...ayar.secimDeneme, [e.target.name]: e.target.value }, h = secimHesapla(y);
        const hata = !(h.acilis < h.kapanis && h.kapanis < h.yayin) ? `Açılış kapanıştan, kapanış da ${y.yayin.replace(':', '.')} yayın saatinden önce olmalı.` : '';
        el('hata').textContent = hata;
        if (!hata) { ayar.secimDeneme = y; sakla('tarih', y); secim = h; donemSec(donem); }
      }
    });
  }

  async function basla() {
    const adlar = ['genel', 'son10', 'son5', 'son1', 'secim', 'sonuc'];
    try {
      const [a, k, i, o, kz, gc, go, ft, ...s] = await Promise.all([getir('veri/ayar.json', 'json'), getir('veri/anketler.json', 'json'), getir('veri/ikili-anketler.json', 'json'), getir('veri/olaylar.json', 'json'), getir('veri/kararsizlar.json', 'json'), getir('veri/gecenler.json', 'json'), getir('veri/gecis-oranlari.json', 'json'), getir('veri/fotograflar.json', 'json'), ...adlar.map((x) => getir(`asamalar/${x}.html`, 'text'))]);
      ayar = a; anketler = k; ikili = { ...i, ...o }; kararsizlar = kz; gecenler = gc; gecisOran = go; fotograflar = ft; sayfalar = Object.fromEntries(adlar.map((x, n) => [x, s[n]]));
    } catch (e) {
      console.error(e);
      el('sayfa').innerHTML = '<div class="bekle"><h1>Sayfa açılamadı</h1><p>Sayfayı yenileyip yeniden dene.</p></div>';
      return;
    }
    kapali = oku('kapali', {});
    const t = oku('tarih', null);
    ayar.secimDeneme = t && Number.isFinite(secimHesapla(t).acilis) ? t : { ...ayar.secim };
    const d = oku('donem', 'genel');
    donem = DONEMLER.some(([x]) => x === d) ? d : 'genel';
    olaylar(); kipKur(deneme); setInterval(tik, 250);
    // Bölümler yerleşmeden açılırsa tarayıcı boş sayfanın sonuna tutunur
    requestAnimationFrame(() => { document.documentElement.classList.add('otur'); oturKur(); });
  }
  basla();
})();
