# FI Servis — Etkileşimli demo 0.1

Bu çalışma ilk ürün akışını gösteren, kurgu veriler kullanan tarayıcı demosudur. Ücretli üretim sistemi veya merkezi servis veritabanı değildir.

## Dosyalar ve yerleştirme

- `fi-servis-demo.html` → sitenin kök dizini
- `fi-servis-demo.css` → `assets/fi-servis-demo.css`
- `fi-servis-demo.js` → `assets/fi-servis-demo.js`

Üst menü `/yazilimlar.html`, pilot talebi `/fi-servis.html#demo-talep` adresine gider. Demo hiçbir harici API, font veya JavaScript bağımlılığı istemez. HTML `noindex,follow` taşır; ürün tanıtımı ayrı sayfada tutulmalıdır.

## Çalışan akışlar

- Dört durum: Yeni, Planlandı, İşlemde, Tamamlandı.
- Arama, durum/teknisyen filtreleri; durum kartına tıklayarak filtreleme.
- Yeni kayıt oluşturma, mevcut kaydı düzenleme, teknisyen/tarih/öncelik atama.
- Parça adı, adet, birim maliyet ve KDV hariç parça toplamı.
- Aynı müşteri ve seri numarasındaki iş emirlerinden birleşik cihaz geçmişi.
- Yedek indirme ve onaydan sonra yedek yükleme.
- Onaylı örnek veri sıfırlama.
- `localStorage` ile yalnızca bu tarayıcıda kalıcılık; engelli/dolu/geçersiz depolamada açık uyarı.

## Demo sınırları

Yalnızca örnek bilgiler girilmelidir. Gerçek müşteriler, kişisel bilgiler ve servis belgeleri bu demoya girilmemelidir. Tarayıcı verileri silinirse kayıtlar kaybolur; JSON yedekleme kullanılabilir.

En fazla 300 iş emri, iş emri başına 100 parça, iş emri başına son 100 geçmiş olayı; en fazla 2 MB içe aktarma. Adet ve birim maliyet alanları en fazla iki ondalık destekler. Parça maliyeti işçilik, vergi, kâr veya satış fiyatını kapsamaz. Teknisyen alanı serbest metindir; kullanıcı hesabı değildir. Bildirim veya fiilî servis atama mesajı gönderilmez. Çok sekmeli eşzamanlı düzenleme/merkezi senkronizasyon yoktur.

İçe aktarma bütün alanları, numaraların tekilliğini, tarihleri, sayısal sınırları ve şemayı doğrular; birleştirme yerine mevcut demo verilerini açık onayla değiştirir. Kullanıcı verileri `textContent` ve DOM alanlarıyla çizilir; HTML olarak yorumlanmaz.

## Ücretli pilot için sonraki geliştirmeler

1. Firmalara ayrılmış sunucu veritabanı, oturum açma, yönetici/teknisyen yetkileri ve sunucuda kayıt sahipliği kontrolleri.
2. Cihaz kartları, müşteri kayıtları, gerçek QR ile cihaz kimliği ve yetkili cihaz geçmişi.
3. Sunucuda değişmez işlem kayıtları, kayıt sürümü/çakışma kontrolü ve yetkiye göre durum geçişleri.
4. Otomatik yedekleme, geri yükleme testi, veri dışa aktarma ve saklama politikası.
5. Saha bağlantı kesintisi için yerel kuyruk ve güvenli yeniden eşitleme.
6. Firma/kullanıcı/şube limitleri, lisanslama, faturalama ve abonelik yönetimi.
7. Onaylı bakım hatırlatmaları, servis formu/PDF ve müşteri onay akışı.
8. Pilot işletmeyle gerçek senaryo kabul testleri, erişim testleri ve operasyonel destek kapsamı.

Bu aşamalar tamamlanmadan çok kullanıcılı veya üretime hazır olarak tanıtılmamalıdır.
