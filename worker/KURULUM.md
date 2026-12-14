# Akış bildirim servisi — kurulum

Görevin saati gelince, Akış kapalı olsa bile telefona bildirim gönderir.
`akis-bildirim.js` bir Cloudflare Worker'dır: her dakika çalışır, Firestore'dan
okur, Firebase Cloud Messaging (FCM) ile bildirim yollar. `akis/{uid}` belgesine
yazmaz; yalnızca `akisPush/{uid}` içindeki gönderim işaretlerini günceller.

## 1. Firebase (proje: planlayici-e5f62)

1. **Web Push anahtarı:** Proje ayarları → Cloud Messaging → *Web yapılandırması* →
   *Web Push sertifikaları* → **Anahtar çifti oluştur**. Çıkan açık anahtar
   `src/cloud.jsx` içindeki `VAPID` sabitine yazılır (gizli değildir). ✅ yapıldı
2. **Firestore kuralı:** ✅ yayınlandı (14 Aralık). Eklenen kural:

   ```
   match /akisPush/{userId} {
     allow read, write: if request.auth != null && request.auth.uid == userId;
   }
   ```
3. **Servis hesabı anahtarı:** Proje ayarları → Hizmet hesapları →
   **Yeni özel anahtar oluştur**. İnen JSON dosyası gizlidir: GitHub'a ya da
   koda koyma, yalnızca 2. adımdaki Cloudflare gizli alanına yapıştır.

## 2. Cloudflare (ücretsiz plan yeterli)

1. dash.cloudflare.com → **Workers & Pages** → **Create** → *Hello World* şablonu →
   ad: `akis-bildirim` → **Deploy**.
2. **Edit code** → içeriği sil, `akis-bildirim.js` dosyasının tamamını yapıştır → **Deploy**.
3. **Settings → Variables and Secrets → Add** → tür: *Secret*, ad: `FIREBASE_SA`,
   değer: servis hesabı JSON dosyasının tüm içeriği → **Deploy**.
4. **Settings → Trigger events → Cron Triggers → Add** → `* * * * *` (her dakika).
5. Kontrol: `https://akis-bildirim.<hesabın>.workers.dev/durum` adresi
   `{"kullanici": …}` gibi bir yanıt döndürmeli (gönderim yapmadan dener).

## 3. Telefonda

Akış → Ayarlar → Hatırlatmalar → **Uygulama kapalıyken de bildir**'i aç, izin ver.
iPhone'da önce Akış'ı ana ekrana ekleyip oradan açman gerekir (iOS 16.4+).
