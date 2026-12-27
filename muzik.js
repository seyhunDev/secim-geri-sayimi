// Arka plan müziği (yalnız deneme). İlk dokunuşta kısık başlar, yavaşça yükselir, tek düğmeyle kapanır.
// veri/ayar.json > muzik: { "dosya": "muzik/umut.mp3", "ses": 0-100, "yukselme": sn, "dongu": [baş, son] }
// "dongu" dosyanın dikişsiz dönen aralığıdır; yazılmazsa dosya baştan sona döner. Dosyanın kullanım hakkı alınmış olmalı.
(async () => {
  if (window !== parent) return; // ana sayfanın içinde açılan umut sayfasında müzik zaten çalıyor
  const kok = document.documentElement.dataset.kok || './';
  const m = (await (await fetch(kok + 'veri/ayar.json')).json()).muzik;
  const Ses = window.AudioContext || window.webkitAudioContext;
  if (!Ses || !m || !/^muzik\/[\w-]+\.(mp3|m4a|ogg)$/.test(m.dosya || '')) return;
  const hedef = Math.min(100, m.ses ?? 35) / 100, sure = m.yukselme ?? 12;
  const oku = () => { try { return localStorage.getItem('secim.muzik') !== 'kapali'; } catch { return true; } };
  const yaz = (v) => { try { localStorage.setItem('secim.muzik', v ? 'acik' : 'kapali'); } catch { /* depolama kapalı olabilir */ } };

  const kutu = document.createElement('div');
  kutu.className = 'muzik bekliyor ustte';
  kutu.innerHTML = '<button type="button" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V5l11-2v13" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="6.5" cy="18" r="2.8" fill="currentColor"/><circle cx="17.5" cy="16" r="2.8" fill="currentColor"/><path class="cizik" d="M4 3 21 21" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg><span>Müziği aç</span></button>';
  document.body.append(kutu);
  const dugme = kutu.querySelector('button'), yazi = dugme.querySelector('span');
  // İlk çalana dek düğme belirgin; yazısı yalnız sayfanın başında görünür
  const ust = () => kutu.classList.toggle('ustte', scrollY < innerHeight / 3);
  addEventListener('scroll', ust, { passive: true });
  let c, kol, hazirlik, acik = false, dur;

  // Ses tarayıcının ses motorundan geçer: iPhone'da da yavaşça yükselir, dönüşte boşluk olmaz
  function kur() {
    c = new Ses(); kol = c.createGain(); kol.gain.value = 0; kol.connect(c.destination);
    return fetch(kok + m.dosya).then((y) => { if (!y.ok) throw new Error('müzik ' + y.status); return y.arrayBuffer(); }).then((b) => new Promise((ok, hata) => c.decodeAudioData(b, ok, hata))).then((b) => {
      const s = c.createBufferSource(), [bas, son] = m.dongu || [0, 0];
      s.buffer = b; s.loop = true; s.loopStart = bas; s.loopEnd = son; s.connect(kol); s.start(0, bas);
    });
  }
  function git(v, sn) {
    const t = c.currentTime, g = kol.gain, su = g.value;
    g.cancelScheduledValues(t); g.setValueAtTime(su, t); g.linearRampToValueAtTime(v, t + sn);
  }
  const boya = () => { dugme.setAttribute('aria-pressed', acik); dugme.title = yazi.textContent = acik ? 'Müziği kapat' : 'Müziği aç'; };
  const cal = () => { if (acik && !document.hidden) { git(hedef * 0.3, sure * 0.55); kol.gain.linearRampToValueAtTime(hedef, c.currentTime + sure); } };
  function ac() {
    acik = true; kutu.classList.remove('bekliyor'); removeEventListener('scroll', ust); boya(); clearTimeout(dur);
    hazirlik ||= kur();
    c.resume();
    hazirlik.then(cal, () => { hazirlik = null; acik = false; boya(); });
  }
  function sus() { git(0, 0.6); clearTimeout(dur); dur = setTimeout(() => c.suspend(), 700); }
  function kapat() { acik = false; boya(); sus(); }
  dugme.addEventListener('click', () => { birak(); if (acik) kapat(); else ac(); yaz(acik); });

  // Tarayıcılar sesi ancak ilk tıklama, dokunma ya da tuştan sonra açar
  const OLAY = ['click', 'touchend', 'keydown'];
  const ilk = (e) => { if (e.target instanceof Node && kutu.contains(e.target) || navigator.userActivation && !navigator.userActivation.hasBeenActive) return; birak(); ac(); };
  function birak() { OLAY.forEach((o) => removeEventListener(o, ilk)); }
  if (oku()) OLAY.forEach((o) => addEventListener(o, ilk));
  document.addEventListener('visibilitychange', () => { if (!acik || !c) return; if (document.hidden) sus(); else { clearTimeout(dur); c.resume(); hazirlik.then(() => acik && git(hedef, 2)); } });
})();
