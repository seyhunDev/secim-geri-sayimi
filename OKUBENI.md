# Seçim geri sayımı

Derleme gerektirmez. Yerelde çalıştırmak için bu klasörde `python3 -m http.server 8000` yaz ve `http://localhost:8000` adresini aç. Deneme sayfası `/deneme/` altındadır.

- `veri/ayar.json`: seçim tarihi, saatler ve her aşamanın bileşenleri
- `veri/anketler.json`: anketler ve kaynakları
- `veri/ikili-anketler.json`: iki adaylı ikinci tur anketleri. `aOran` ilk adayın oranıdır, ikincininki 100'e tamamlar
- `veri/ikili-anketler.json` içindeki `bitis`: anketin son günü. “Son anketten bu yana” bölümü buradan hesaplanır, yeni anket eklenince sıfırlanır
- `veri/olaylar.json`: yarışta aylara göre gösterilen olaylar, adayların önde olduğu konular ve onları zorlayan etkenler, hepsi kaynak bağlantılı
- `veri/kararsizlar.json`: henüz karar vermeyenlerin anketlere göre oranı
- `yaris.js`: aday seçimi ve yarış animasyonu
- `asamalar/`: altı aşamanın sayfaları
- `paketle.py`: siteyi tek HTML dosyasına toplar

Seçim tarihi ve sonuçlar örnektir. `sonuclarOrnek` açıkken örnek sonuçlar yalnızca deneme sayfasında görünür. Gerçek sonuç bağlantısı henüz yoktur.
