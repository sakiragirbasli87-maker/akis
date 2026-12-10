# Akış

Türkçe, macOS tarzında kişisel ajanda ve planlayıcı. Tek bir `index.html` dosyası; kurulum gerektirmez.

**Canlı:** https://sakiragirbasli87-maker.github.io/akis/

## Özellikler
- **PWA:** telefona ve bilgisayara uygulama olarak kurulur, internet yokken açılır; telefonda alt sekme çubuğu
- **Bugün:** günün akış şeridi (kayan kareler, şimdiki planın etrafında dönen çerçeve), sıradaki planlar, görev tablosu
- **Doğal dille ekleme:** “yarın 14:00 diş hekimi 45 dk #iş acil”
- **Takvim:** hafta / ay görünümü, sürükle-bırak, süreyi kenardan uzatma, Türkiye resmî tatilleri
- **Görevler:** listeler, öncelik (Acil · Yüksek · Normal · Düşük), tekrarlayan görevler
- **Alışkanlıklar**, **Verimlilik** (etkinlik haritası, istatistikler), **Günlük notlar**
- Açık / koyu görünüm, vurgu rengi, klavye kısayolları (⌘K, ⌘N, ⌘Z, ⌘1–8)

Veriler önce tarayıcıda (localStorage) saklanır. Google ya da e-postayla giriş yapınca Firebase Firestore üzerinden bütün cihazlarda eşitlenir (`akis/{uid}` belgesi).

### Firestore kuralı
```
match /akis/{uid} {
  allow read, write: if request.auth != null && request.auth.uid == uid;
}
```

`src/` klasöründe React kaynak kodu ve stiller var; `index.html` bunların derlenmiş, tek dosyalık hâlidir.

## Telefona kurulum
- **iPhone (Safari):** Paylaş → Ana Ekrana Ekle
- **Android (Chrome):** menü → Uygulamayı yükle / Ana ekrana ekle
