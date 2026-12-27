// Arka plan müziği (yalnız deneme sayfası). İlk dokunuşta kısık başlar, yavaşça yükselir, tek düğmeyle kapanır.
// veri/ayar.json > muzik: { "youtube": "video kimliği" } ya da { "dosya": "muzik/parca.mp3" }, ayrıca "ses" (0-100) ve "yukselme" (sn).
// YouTube oynatıcısı görünür yerde başlamalı (en az 200x200, üstü örtülmez). Bulunulan ekrana konur, sayfayla birlikte kayar. Ses dosyasında yalnız düğme görünür.
(async () => {
  const kok = document.documentElement.dataset.kok || './';
  const m = (await (await fetch(kok + 'veri/ayar.json')).json()).muzik;
  const yt = m && /^[\w-]{11}$/.test(m.youtube || '') ? m.youtube : '', dosya = m && /^muzik\/[\w-]+\.(mp3|m4a|ogg)$/.test(m.dosya || '') ? kok + m.dosya : '';
  if (!yt && !dosya) return;
  const hedef = Math.min(100, m.ses ?? 35), sure = (m.yukselme ?? 12) * 1000, YT = 'https://www.youtube-nocookie.com';
  const oku = () => { try { return localStorage.getItem('secim.muzik') !== 'kapali'; } catch { return true; } };
  const yaz = (v) => { try { localStorage.setItem('secim.muzik', v ? 'acik' : 'kapali'); } catch { /* depolama kapalı olabilir */ } };

  const kutu = document.createElement('div');
  kutu.className = 'muzik';
  kutu.innerHTML = '<button type="button" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V5l11-2v13" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="6.5" cy="18" r="2.8" fill="currentColor"/><circle cx="17.5" cy="16" r="2.8" fill="currentColor"/></svg><span>Müziği aç</span></button>';
  const ekran = document.createElement('div');
  ekran.className = 'muzik-ekran'; ekran.hidden = true;
  document.body.append(ekran, kutu);
  const dugme = kutu.querySelector('button'), yazi = dugme.querySelector('span');
  let calar, cerceve, hazir = false, acik = false, ara = false, sayac, dinle;

  const komut = (func, ...args) => cerceve?.contentWindow.postMessage(JSON.stringify({ event: 'command', func, args }), YT);
  const ses = (v) => { if (calar) calar.volume = v / 100; else komut('setVolume', Math.round(v)); };
  function yuksel() {
    clearInterval(sayac);
    const t0 = Date.now();
    ses(0);
    sayac = setInterval(() => { const p = Math.min(1, (Date.now() - t0) / sure); ses(hedef * p * p); if (p === 1) clearInterval(sayac); }, 200);
  }
  let filmde = false;
  const gorunur = () => { const k = ekran.getBoundingClientRect(); return !ekran.hidden && k.bottom > 0 && k.top < innerHeight; };
  function yerlestir() {
    ekran.hidden = false;
    if (filmde) { ekran.classList.add('filmde'); return; }
    if (ekran.style.top && gorunur()) return;
    ekran.style.top = `${scrollY + innerHeight - 200 - (innerWidth > 700 ? 72 : 16)}px`;
  }
  function cal() {
    if (dosya) {
      calar ||= Object.assign(new Audio(dosya), { loop: true });
      calar.volume = 0;
      calar.play().then(yuksel, kapat);
      return;
    }
    yerlestir();
    if (cerceve) { komut('playVideo'); yuksel(); return; }
    cerceve = document.createElement('iframe');
    Object.assign(cerceve, { title: 'Müzik, YouTube', allow: 'autoplay; encrypted-media', referrerPolicy: 'strict-origin-when-cross-origin', width: 200, height: 200 });
    cerceve.src = `${YT}/embed/${yt}?enablejsapi=1&playsinline=1&rel=0&loop=1&playlist=${yt}&origin=${encodeURIComponent(location.origin)}`;
    cerceve.addEventListener('load', () => { clearInterval(dinle); dinle = setInterval(() => (hazir ? clearInterval(dinle) : cerceve.contentWindow.postMessage('{"event":"listening","id":"muzik"}', YT)), 250); });
    ekran.append(cerceve);
  }
  addEventListener('message', (e) => {
    if (e.origin !== YT || e.source !== cerceve?.contentWindow || hazir) return;
    let d; try { d = JSON.parse(e.data); } catch { return; }
    if (d.event !== 'onReady' && d.event !== 'initialDelivery') return;
    hazir = true;
    if (acik && !ara) { ses(0); komut('playVideo'); yuksel(); }
  });
  function sus() { clearInterval(sayac); if (calar) calar.pause(); else if (hazir) komut('pauseVideo'); }
  const boya = () => { dugme.setAttribute('aria-pressed', acik); yazi.textContent = acik ? 'Müziği kapat' : 'Müziği aç'; };
  function ac() { acik = true; boya(); if (!ara) cal(); }
  function kapat() { acik = false; sus(); ekran.hidden = true; boya(); }
  dugme.addEventListener('click', () => { birak(); if (acik) kapat(); else ac(); yaz(acik); });

  // Tarayıcılar sesi ancak ilk tıklama, dokunma ya da tuştan sonra açar
  const OLAY = ['click', 'touchend', 'keydown'];
  // YouTube penceresi kullanılan listeyi ya da düğmeyi örtmesin: kendiliğinden yalnız açılış ekranında ve film açılınca başlar
  const yeriVar = () => { const h = document.querySelector('#sayfa header'); return !!dosya || filmde || !!h && h.getBoundingClientRect().bottom > innerHeight * 0.6; };
  const ilk = (e) => { if (e.target instanceof Node && kutu.contains(e.target) || navigator.userActivation && !navigator.userActivation.hasBeenActive || !yeriVar()) return; birak(); ac(); };
  function birak() { OLAY.forEach((o) => removeEventListener(o, ilk)); }
  if (oku()) OLAY.forEach((o) => addEventListener(o, ilk));
  // Tam ekran yarış oynatıcıyı örtecekse müzik susar, dönünce sürer. Ses dosyası sekme gizlenince de susar.
  function duraklat(v) { if (ara === v) return; ara = v; if (!acik) return; if (v) sus(); else cal(); }
  let gizli = false, ortulu = false, bekle;
  document.addEventListener('visibilitychange', () => { gizli = !!dosya && document.hidden; duraklat(gizli || ortulu); });
  // Başladığı bölümü örtmesin: ekrandan çıkınca açılış ekranındaki yerine taşınır, geri dönünce liste ya da yazı açıktadır
  new IntersectionObserver((l) => {
    const h = document.querySelector('#sayfa header');
    if (l.at(-1).isIntersecting || ekran.hidden || filmde || !h) return;
    const alt = h.getBoundingClientRect().bottom + scrollY;
    ekran.style.top = `${Math.min(alt, innerHeight) - 200 - (innerWidth > 700 ? 72 : 16)}px`;
  }).observe(ekran);
  // Haftanın özeti açıkken oynatıcı görünüyorsa filmin üstünde, köşede durur
  document.addEventListener('film', (e) => {
    filmde = e.detail;
    if (filmde) ekran.classList.toggle('filmde', acik && gorunur());
    else if (ekran.classList.contains('filmde')) { ekran.classList.remove('filmde'); if (acik) yerlestir(); }
  });
  document.addEventListener('yaristam', (e) => { 
    clearTimeout(bekle);
    // Yarış kapanınca sayfa yerine otursun, oynatıcı ondan sonra görünür yere konsun
    if (!e.detail) bekle = setTimeout(() => { ortulu = false; duraklat(gizli); }, 700);
    else { ortulu = !dosya && (!acik || gorunur()); duraklat(gizli || ortulu); }
  });
})();
