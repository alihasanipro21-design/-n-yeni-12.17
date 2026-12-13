# Hikmətin Bərbəri Domino

Azərbaycan 101 dominosu. Onlayn, 2/3/4 nəfərlik (4 nəfərdə 2-2 para).

## İmkanlar
- **Ana səhifə:** ⚡ tez oyun (rəqib tapılmasa 20 san sonra botlar qoşulur), 🤖 botlarla məşq (asan/orta/usta), 👥 dost masası (PİN, hədəf xal 51/101/151/201, gediş taymeri, açıq/gizli), 🌐 açıq masalar siyahısı, PİN ilə qoşulma, profil (avatar + ad), qələbə statistikası, qaydalar.
- **Bazar:** ekranda görünür, sayı yazılır; gediş yoxdursa üstünə toxunub daş götürürsən (2-3 nəfərdə).
- **Animasiyalar və səs effektləri:** paylama, daşın əldən lövhəyə uçması, bazardan daş çəkmə, son gedişin parıltısı, konfeti, taymer; hamısı üçün sintez olunmuş səslər (söndürmək olar).
- **Daş kimin qoyduğu bəlli olur:** hər oyunçunun öz rəngi var, daşın kənarı həmin rəngdədir.
- **Səsli danışıq:** danışanın paneli yanıb-sönür.
- **Reaksiyalar** (😂👏🔥…) və yazılı çat.
- Oyun gedərkən çıxan oyunçunun yerinə bot qoşulur, oyun dayanmır.

## Yeniliklər
- **Yeni ana səhifə** (tünd yaşıl fon) və ayrı pəncərələr: Oyna, Masalar, Mağaza, Dostlar, Profil, Qaydalar, Ayarlar. Alt menyudan keçid olur.
- **Ayarlar:** dil (az/en/ru/tr), səs, ad dəyişmə, şifrə dəyişmə, hesabdan çıxış, hesabı silmə.
- **Standart daş rəngi:** Qədim sümük. Mağazada yeni daşlar, masa görünüşləri, avatarlar və pulsuz bonus var; oyun bitəndə manat qazanılır.
- **Daşı kimin qoyduğu:** hər daşın qırağında oyunçunun rəngli nöqtəsi və kənarı, lövhənin altında rəng izahı var.
- **Ədalətli paylama** (`game.js`, `dealFair`): kriptoqrafik qarışdırma; həddindən artıq qoşalı və ya xalları çox qeyri-bərabər əllər təkrar paylanır.

## Qaydalar
- 28 daş, hər kəsə 7 daş. 2 və 3 nəfərdə qalanlar bazardadır.
- Gedişi olmayan bazardan götürür, bazar boşdursa keçir.
- Raund bitir: biri bütün daşlarını qoyanda (domino) və ya heç kim oynaya bilməyəndə (balıq).
- Qalib raundda rəqiblərin əlində qalan daşların xalını alır.
- **Ağ qoşa (0-0) əldə tək qalanda 10 xal sayılır.**
- **Hədəf xala (standart 101) ilk çatan qalib olur.**
- **Yeni oyunun ilk əli qoşa ilə başlayır** (1|1, o yoxdursa növbəti ən kiçik qoşa). Sonrakı əllərdə başlayan istənilən daşla başlaya bilər. 101-dən sonra yeni oyun başlayanda ilk əl yenə qoşa ilə olur.
- Balıqda ən az xalı olan qalib olur. Bərabərlikdə xal yazılmır.

Qayda sabitləri `game.js`-in yuxarısındadır (`TARGET`, `WHITE_DOUBLE_ALONE`).

## İşə salmaq
```
node server.js        # http://localhost:3000
```
Heç bir paket quraşdırmaq lazım deyil (Node 20+).

## Sayta yükləmək (pulsuz, 5 dəqiqə)
1. Bu qovluğu GitHub-da yeni repoya yüklə.
2. render.com-da qeydiyyatdan keç → **New → Blueprint** → repoNu seç (`render.yaml` hər şeyi özü quracaq).
3. Bir neçə dəqiqədən sonra `https://hikmetin-berberi-domino.onrender.com` kimi link verəcək. Onu dostlara göndər.
Pulsuz planda 15 dəqiqə boş qalanda sayt yatır, ilk açılış ~30 san çəkir.

## Telefondan oynamaq üçün
Səsli danışıq üçün sayt **https://** ilə açılmalıdır (brauzer başqa cür mikrofona icazə vermir).
Serveri Render, Railway, Fly.io kimi bir yerə yüklə (Start command: `node server.js`), onlar https verir.

## Google / Apple ilə giriş
Render-də **Environment** bölməsinə yaz (sayt ünvanı https olmalıdır):
- `GOOGLE_CLIENT_ID`: console.cloud.google.com → Credentials → OAuth client ID (Web). "Authorized JavaScript origins"-ə sayt ünvanını əlavə et. Pulsuzdur.
- `APPLE_CLIENT_ID`: developer.apple.com → Services ID → Sign in with Apple. Domen: sayt, Return URL: `https://SAYT/`. Apple Developer üzvlüyü ödənişlidir (ildə 99$).

## Səs hər şəbəkədə işləsin (TURN)
Bəzi mobil şəbəkələrdə birbaşa bağlantı alınmır. TURN xidmətindən (məs. Metered, Cloudflare) məlumat götürüb `TURN_URLS` (vergüllə), `TURN_USER`, `TURN_PASS` yaz.

## Hesablar itməsin (vacib)
Render-in pulsuz planında server yenidən başlayanda diskdəki fayllar silinir. upstash.com-da pulsuz Redis bazası aç, `UPSTASH_REDIS_REST_URL` və `UPSTASH_REDIS_REST_TOKEN` dəyərlərini Render-də Environment bölməsinə yaz.

## Testlər
```
node test.js    # qaydalar: minlərlə oyun simulyasiyası
node itest.js   # server: masa, çat, səs siqnalı, yenidən qoşulma, botlar, tez oyun, açıq masalar, tam oyun
```

## Fayllar
- `game.js` oyun qaydaları və ədalətli paylama
- `catalog.js` mağaza kataloqu və pul kisəsi məntiqi
- `i18n.js` dillər
- `home.js`, `shop.js`, `social-ui.js` ana səhifə pəncərələri
- `bot.js` bot oyunçu (asan/orta/usta)
- `server.js` masalar, PİN, çat, səs siqnalı
- `index.html` telefon ekranı (oyun və səs)
