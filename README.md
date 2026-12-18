# Akış

Türkçe, macOS tarzında kişisel ajanda ve planlayıcı. Tek bir `index.html` dosyası; kurulum gerektirmez.e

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

## Google Takvim (salt okuma) kurulumu
Akış, Google Takvim etkinliklerini Takvim ve Bugün sayfalarında gösterebilir (Ayarlar → Bağlantılar → Google Takvim → Bağla). Google tarafında bir kez şunlar gerekir:
1. console.cloud.google.com → proje **planlayici-e5f62** → **APIs & Services → Library** → "Google Calendar API" → **Enable**.
2. **APIs & Services → OAuth consent screen** (Google Auth Platform → Data Access) → **Add or remove scopes** → `.../auth/calendar.readonly` ekle → Save.
3. Uygulama "Testing" durumundaysa **Audience → Test users** bölümüne Google hesaplarını ekle (en çok 100 kişi). Herkese açmak için uygulamanın Google tarafından doğrulanması gerekir; doğrulanmadan önce kullanıcılar "Google bu uygulamayı doğrulamadı" uyarısı görür.

Erişim anahtarı yaklaşık 1 saat geçerlidir; süre dolunca son çekilen etkinlikler görünmeye devam eder, "Yenile" ile yeniden alınır. Etkinlikler yalnızca cihazda tutulur, Firestore'a yazılmaz.
