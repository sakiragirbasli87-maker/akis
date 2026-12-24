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
     allow read, delete: if verifiedOwner(userId);
     allow create, update: if verifiedOwner(userId)
       && request.resource.data.keys().hasOnly(['tokens', 'tz', 'sent', 'duyuru', 'son'])
       && request.resource.data.get('tokens', {}) is map
       && request.resource.data.get('tokens', {}).size() <= 20;
   }
   ```
   `duyuru` ve `son` alanlarını Worker yazar. Listede olmazlarsa duyuru almış bir
   hesap telefonunu yeniden kaydedemez (izin hatası). Worker'a yeni alan eklenirse
   buraya da eklenmeli.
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

## 4. E-posta doğrulama kodu (Brevo)

Yeni üyelere 6 haneli kod e-postayla gider; kod girilmeden hesap açılmaz.

1. brevo.com'da ücretsiz hesap aç.
2. **Senders, Domains & Dedicated IPs → Senders → Add a sender**: ad `Akış`, e-posta: kendi Gmail adresin. Gelen e-postadaki bağlantıyla göndericiyi doğrula.
3. **SMTP & API → API Keys → Generate a new API key** → anahtarı kopyala.
4. Cloudflare → akis-bildirim → **Settings → Variables and Secrets → Add**:
   - Tür *Secret*, ad `BREVO_KEY`, değer: Brevo API anahtarı
   - Tür *Text*, ad `MAIL_FROM`, değer: 2. adımda doğruladığın Gmail adresi
   → **Deploy**.
5. Worker kodunu bu dosyanın güncel hâliyle değiştir (Edit code → yapıştır → Deploy).

## Durum uç noktası (isteğe bağlı)
`/durum` varsayılan olarak kapalıdır (404). Açmak için Worker → Settings → Variables and Secrets bölümüne `DURUM_KEY` adlı bir Secret ekle ve `/durum?anahtar=<değer>` ile çağır.

## Duyuru gönderme (bütün kullanıcılara tek seferlik bildirim)
1. Worker kodunu bu klasördeki `akis-bildirim.js` ile güncelle (Edit code → yapıştır → Deploy).
2. `DURUM_KEY` Secret'ı tanımlı değilse ekle (yukarıdaki "Durum uç noktası" bölümü).
3. Tarayıcıda `https://akis-bildirim.sakiragirbasli87.workers.dev/duyuru?anahtar=<DURUM_KEY>` adresini aç.
   Sayfa kaç cihaza gideceğini gösterir; başlığı ve metni düzeltebilirsin. **Gönder**'e basana kadar hiçbir şey gitmez.
   Aynı duyuru bir kullanıcıya ikinci kez gitmez (sayfayı yenilemek ya da çift tıklamak güvenli).
