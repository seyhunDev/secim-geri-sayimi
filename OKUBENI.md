# Seçim geri sayımı

Derleme gerektirmez. Yerelde çalıştırmak için bu klasörde `python3 -m http.server 8000` yaz ve `http://localhost:8000` adresini aç. Deneme sayfası `/deneme/` altındadır.

- `veri/ayar.json`: seçim tarihi, saatler ve her aşamanın bileşenleri
- `veri/anketler.json`: anketler ve kaynakları
- `veri/ikili-anketler.json`: iki adaylı ikinci tur anketleri. `aOran` ilk adayın oranıdır, ikincininki 100'e tamamlar
- `veri/ikili-anketler.json` içindeki `bitis`: anketin son günü. “Son anketten bu yana” bölümü buradan hesaplanır, yeni anket eklenince sıfırlanır
- `veri/olaylar.json`: yarışta aylara göre gösterilen olaylar, adayların önde olduğu konular ve onları zorlayan etkenler, hepsi kaynak bağlantılı
- `veri/olaylar.json` içindeki `onemli`: adaylığı doğrudan etkileyen haber, kırmızı gösterilir
- `veri/kararsizlar.json`: henüz karar vermeyenlerin anketlere göre oranı
- `yaris.js`: aday seçimi ve yarış animasyonu
- `asamalar/`: altı aşamanın sayfaları
- `paketle.py`: siteyi tek HTML dosyasına toplar

- `veri/ikili-anketler.json` içindeki `taraf`: adayın `iktidar` ya da `muhalefet` tarafı. Seçimde sol taraf iktidar, sağ taraf muhalefettir

Seçim tarihi, 6271 sayılı Kanun'un 3. maddesindeki normal seçim günüdür (7 Mayıs 2028). Meclis erken seçim kararı alırsa `veri/ayar.json` güncellenir. Sonuçlar aşaması 2023 seçiminin kesin sonuçlarını gösterir ve yalnızca deneme sayfasında görünür. 2028 sonuç bağlantısı kurulunca `sonucBagli` açılır.

## Kararsızlar ve parti değiştirenler
- `veri/kararsizlar.json`: `anketler` (firma firma), `aylar` (aynı firmanın aylık ölçümleri), `hesap` (kaydırma çubuğunun ham oranları). Yeni ay gelince üçü de güncellenir.
- `veri/gecenler.json`: `kisiler` (`tur`: baskan, meclis, vekil), `onde` (eleştiri ve kendi açıklaması birlikte), `kaynaklar`. Sayılar listeden hesaplanır.

## Fotoğraflar
- `veri/fotograflar.json`: anahtar kişinin tam adı, değer `dosya` (`foto/ad-soyad.jpg`), `sahibi`, `lisans`, `link`, isteğe bağlı `odak`. Dosyayı aynı adla değiştirmek fotoğrafı değiştirir, kaydı silmek baş harflere döndürür.
- Yönetim ekranı bu kaydı yazacak. Yalnız kullanım izni olan fotoğraflar eklenmeli.

## Müzik (yalnız deneme)
- `veri/ayar.json` içinde `muzik`. Parça `muzik/umut.mp3` bu site için üretildi, hazır kayıt içermez, telif sorunu yok. Değiştirmek için kullanım hakkı alınmış dosyayı `muzik/` klasörüne koyup `dosya` alanını güncelle, `dongu` alanını sil.

## Haftanın özeti (yalnız deneme)
- `hafta.js` ve `hafta.css`. Film veri dosyalarından kendiliğinden kurulur, `veri/olaylar.json` içindeki `sonKontrol` gününe kadarki son 7 günü anlatır. Yenilemek için verileri ve bu tarihi güncellemek yeterli.

## Yeşeren tarla ve bekleme sayfası (yalnız deneme)
- `tarla.js`, `tarla.css`: ilk ekranda 14 Mayıs 2023'ten bu yana geçen her gün bir filiz, kalan her gün bir tohum. Sayılar sayaçla uyumludur.
- `deneme/umut/`, `umut.js`, `umut.css`: ziyaretçinin kendi ağacı. Günlük küçük işler `ISLER` listesinde. Kayıt yalnız ziyaretçinin tarayıcısında durur.

## Seçimi kazan (yalnız deneme)
- Üç adım: kazanan; "Sonucu sen değiştir" (100 seçmen, başlangıç ikilinin son anketi, dokunulan kişi taraf değiştirir); "Sen kazansan ilk üç işin" (kart tarayıcıda çizilir, seçimler `secim.isler` olarak yalnız o cihazda kalır).
- `kazan.js`, `kazan.css`. Her ikilinin en son anketinden, hiç yenilmeyen (yoksa en az yenilen) adayı bulur. Rakibe karşı en düşük oyu büyük yazılır, ilk tur birincisi farklıysa ayrıca belirtilir.

## Kaydırma
- `site.js`, `oturKur`: kaydırma durunca, gidilen yöndeki bölüm yarıyı geçtiyse yerine oturur. CSS scroll-snap kullanma, yavaş kaydıranı geri çekip sayfayı kilitliyor. Test: otur-dene.cjs.

## Ortak kurallar (özet, umut, kazanan)
- Hepsi ana sayfanın üstünde açılır (`.film`), müzik kesilmez. Umut sayfası iframe ile açılır, `/deneme/umut/` tek başına da çalışır.
- Çıkış sağ üstte "Kapat", son adımda "Siteye devam et". Müzik düğmesi her ekranda sol altta aynı yerde.

## Geçişlerin oranı (yalnız deneme)
- `veri/gecis-oranlari.json`: `gruplar` (kaçta kaçı) ve `meclisler` (önce ve şimdi sandalye dağılımı). Yüzdeler sitede hesaplanır. Kaynaksız toplam yazılmaz; yeni meclis eklemek için iki dağılım, tarih ve kaynak gerekir.
