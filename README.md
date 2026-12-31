# Notiva

iOS için yerel bildirimli, sade bir hatırlatıcı uygulaması.
Düz React Native CLI (Expo yok) · TypeScript · React Native 0.89 · Yeni Mimari.

<img src="assets/icon-preview.png" width="96" alt="Notiva ikonu" />

Aynı kod `react-native-web` ile tarayıcıda da çalışır; Mac olmadan geliştirme
ve önizleme tarayıcıda, iOS derlemesi GitHub Actions'ta yapılır.

## Özellikler

- Hatırlatıcı ekle, düzenle, sil: başlık, not, tarih, saat
- Tekrar: yok; gün içinde 1, 2, 3, 4, 6, 8 ya da 12 saatte bir; günlük, haftalık, aylık (aylıkta "ayın 31'i" kısa aylarda son güne sabitlenir)
- Bildirimde ve uygulamada **Tamamlandı** ve **Ertele** (10 dk, 1 saat, yarın 09:00);
  bildirim düğmeleri uygulamayı açar. Uygulama içinde erteleme yalnızca vakti gelmiş hatırlatıcıda görünür
- Tekrarlı iş tamamlanınca sıradaki tarihe geçer
- İsteğe bağlı görsel: kamera ya da galeri; dosya kalıcı klasöre kopyalanır, göreli yol saklanır
- Bölümler: Bugün, Yaklaşan, Tamamlanan; Türkçe harflere duyarsız arama
- Satırı sola kaydırarak silme (az çekince sil düğmesi, sonuna kadar çekince doğrudan siler); geri alınabilir
- Görsel detayda kırpılmadan görünür; dokununca tam ekran açılır (iOS'ta iki parmakla yakınlaşır)
- iOS 26+ tasarım dili: Liquid Glass sekme çubuğu ve düğmeler, yerel takvim, saat seçici ve menüler
- Ayarlar: tema (sistem, açık, koyu), dil (Türkçe, İngilizce), bildirim sesi, titreşim
- Güvenli alanlar, yumuşak animasyonlar, geri alma
- Sunucu, push, `aps-environment` ve ücretli Apple yetkisi **yok**; veriler cihazda (AsyncStorage)

## Kurulum

Gereken: Node.js 24 (npm 11). CI da aynı sürümü kullanır; kilit dosyası npm 10 ile uyumlu değildir.

```bash
npm install
```

### Tarayıcıda çalıştır

```bash
npm run web          # http://localhost:5173
```

Geniş ekranda uygulama telefon ölçüsünde bir çerçevede görünür. Tarayıcıda
bildirimlerin yerini, sekme açıkken çıkan uygulama içi uyarı alır; görseller
IndexedDB'de tutulur. Asıl bildirim davranışı iOS'tadır.

### Denetimler

```bash
npm test             # tekrar, erteleme, bölüm ve bildirim planı testleri
npm run typecheck
npm run lint
npm run web:build    # dist-web/ içine üretim derlemesi
```

### İkonları yeniden üret

```bash
npm run icons
```

`scripts/generate-icons.mjs` tek bir vektör tanımdan iOS uygulama ikonunu
(varsayılan, koyu, renkli), açılış ekranı logosunu ve web simgelerini üretir.

## iOS: GitHub Actions ile imzasız IPA

Mac gerekmez. `ios/` klasörü depodadır; `Pods/` CI'da kurulur.

1. Depoyu GitHub'a gönder:
   ```bash
   git init
   git add .
   git commit -m "Notiva"
   git branch -M main
   git remote add origin https://github.com/<kullanıcı>/notiva.git
   git push -u origin main
   ```
2. GitHub'da **Actions → iOS · İmzasız IPA → Run workflow**.
   (Ya da bir sürüm etiketi gönder: `git tag v1.0.0 && git push --tags`.)
3. İş bitince sayfanın altındaki **Artifacts** bölümünden
   `Notiva-unsigned-ipa` dosyasını indir.

İş akışı (`.github/workflows/ios-ipa.yml`) macOS'ta `npm ci`, `pod install` ve
`xcodebuild archive` çalıştırır; imzalama kapalıdır (`CODE_SIGNING_ALLOWED=NO`).
Çıkan `.app`, `Payload/` içine konup `Notiva-unsigned.ipa` olarak paketlenir.

**Cihaza kurma:** İmzasız IPA doğrudan kurulamaz; Sideloadly ya da AltStore
gibi bir araç onu kendi (ücretsiz) Apple kimliğinle imzalayıp yükler. Uygulama
push yetkisi istemediği için ücretsiz hesap yeterlidir. Ücretsiz hesapla
imzalanan uygulamalar 7 gün geçerlidir; süre dolunca aynı araçla yenilenir.

> macOS dakikaları özel depolarda 10 kat sayıldığı için bu iş akışı her
> push'ta değil, elle ya da etiketle çalışır. Her push'ta çalışan hızlı
> denetimler (`ci.yml`) Linux'ta koşar.

### iOS ayarları

| | |
| --- | --- |
| Paket kimliği | `com.notiva.app` (`ios/Notiva.xcodeproj` içinde `PRODUCT_BUNDLE_IDENTIFIER`) |
| En düşük iOS | 15.1 |
| Cihaz | iPhone |
| İzin metinleri | `NSCameraUsageDescription`, `NSPhotoLibraryUsageDescription` (`ios/Notiva/Info.plist`) |
| Bildirim | Yalnızca yerel; entitlement dosyası yok |

Paket kimliğini değiştirmek için `project.pbxproj` içindeki iki
`PRODUCT_BUNDLE_IDENTIFIER` satırını güncellemek yeterlidir.

## Mimari

```
index.js               iOS girişi (bildirim işleyicileri AppRegistry'den önce)
index.web.tsx          Web girişi
src/
  domain/              Saf mantık; React ve platformdan bağımsız, testli
    dates.ts           Tarih biçimleri (geçerli dilde), takvim aritmetiği
    recurrence.ts      Günlük / haftalık / aylık tekrar
    reminders.ts       Oluştur, düzenle, tamamla, ertele; bölümler; arama
    planner.ts         Bildirim planı (64 sınırı, bütçe, kimlikler)
  i18n/                Türkçe ve İngilizce metinler; tr.ts sözlüğün biçimini belirler
  store/store.ts       Hatırlatıcı deposu + AsyncStorage kalıcılığı
  store/settings.ts    Tercihler: tema, dil, ses, titreşim
  services/            Platforma dokunan katman (her birinin .web karşılığı var)
    notifications.ts   react-native-notify-kit
    attachments.ts     react-native-image-picker + react-native-fs
    haptics.ts         react-native-haptic-feedback
  components/          Cam yüzey, sekme çubuğu, sayfa, seçiciler, menü, satır, ikonlar…
  navigation/          Yerel sekmeler, kök yığın, pencere seçenekleri
  screens/             Liste, düzenleyici, ayarlar, hızlı işlemler, görsel
  theme/               Renkler, tipografi, gölgeler
```

### Tasarım: sistem bileşenleri ve Liquid Glass

iOS'ta görünümü sistemin kendi bileşenleri belirler; yeni iOS sürümlerinin
tasarımı kod değişmeden gelir:

| Öğe | iOS | Tarayıcı önizlemesi |
| --- | --- | --- |
| Sekme çubuğu | `UITabBarController` (`navigation/Tabs.tsx`) | Cam sekme çubuğu taklidi (`Tabs.web.tsx`) |
| Gezinme çubuğu, düğmeleri ve arama | `UINavigationBar`, `UISearchController` (`Screen.tsx`) | JS çubuk ve arama alanı (`Screen.web.tsx`) |
| Düzenleyici penceresi | Sayfa biçimli modal | Tam ekran pencere |
| Hızlı işlemler sayfası | `formSheet`, cam zemin (`SheetPage.tsx`) | Cam sayfa (`SheetPage.web.tsx`) |
| Onay | `UIAlertController` (`navigation/ref.ts`) | Alttan açılan sayfa |
| Diğer cam yüzeyler (bilgi balonu, düğmeler) | `UIGlassEffect` (`Glass.tsx`) | Bulanık yarı saydam yüzey (`Glass.web.tsx`) |
| Takvim ve saat | `UIDatePicker` (`pickers.tsx`) | JS takvim ve tekerlek (`pickers.web.tsx`) |
| Tekrar ve ertele menüleri | `UIMenu` (`Select.tsx`) | Cam açılır menü (`Select.web.tsx`) |

Liquid Glass için uygulamanın Xcode 26 veya üzeriyle derlenmesi gerekir
(iş akışı en güncel kararlı Xcode'u seçer). iOS 26'dan eski cihazlarda cam
yüzeyler düz, yarı saydam yüzeylere düşer. Tarayıcıdaki görünüm bir
yaklaştırmadır; gerçek cam, takvim ve menü yalnızca cihazda görülür.

### Bildirimler nasıl planlanıyor?

iOS aynı anda en fazla **64** bekleyen yerel bildirim tutar; fazlasını
sessizce atar. Bu yüzden sistemin tekrar özelliği kullanılmaz: her uyarı tek
seferlik bir bildirimdir ve plan bir bütçeyle (60) kurulur.

1. Her etkin hatırlatıcının **en yakın** uyarısına önce yer ayrılır.
2. Kalan yer, tekrarlı işlerin sonraki tekrarlarıyla zaman sırasına göre
   dolar (günlük 14, haftalık 8, aylık 6 tekrara kadar).
3. Uygulama her açıldığında ve her değişiklikte plan yeniden hesaplanır;
   ufuk kendiliğinden ileri kayar.

Bildirim kimlikleri deterministiktir (`hatırlatıcı@zaman`). Aynı kimlikle
yeniden planlamak var olanın yerine geçtiği için **bildirimler çiftlenmez**;
planda olmayan eski bildirimler iptal edilir.

Aylık tekrar her zaman kullanıcının seçtiği günden (çapa) hesaplanır:
31 Ocak → 28 Şubat → 31 Mart. Erteleme seriyi kaydırmaz; ertelenen süreye
düşen tekrarlar atlanır.

Bilinen sınır: uygulama uzun süre hiç açılmazsa (günlük bir iş için 14 günden
fazla) planlanan bildirimler tükenir. Herhangi bir bildirime dokunmak
uygulamayı açıp planı yenilediği için günlük kullanımda bu görülmez.

### Görseller

Seçilen dosya `Belgeler/attachments/` altına kopyalanır ve hatırlatıcıda
yalnızca `attachments/abc.jpg` gibi göreli yol saklanır. iOS uygulama
kapsayıcısının mutlak yolu güncellemelerde değişebildiği için mutlak yol
saklanmaz. Sahipsiz kalan dosyalar bir sonraki açılışta temizlenir.

## Kütüphaneler

Hepsi Yeni Mimari (TurboModule / Fabric) ile uyumludur.

| Kütüphane | Neden |
| --- | --- |
| `react-native-notify-kit` | Yerel bildirimler (arşivlenen Notifee'nin sürdürülen çatalı) |
| `@react-native-async-storage/async-storage` | Veri |
| `react-native-image-picker` | Kamera ve galeri |
| `@dr.pogodin/react-native-fs` | Görseli kalıcı klasöre kopyalama |
| `@callstack/liquid-glass` | Liquid Glass yüzeyleri (iOS 26+) |
| `@react-native-community/datetimepicker` | Yerel takvim ve saat seçici |
| `@react-native-menu/menu` | Yerel açılır menüler |
| `@react-navigation/*`, `react-native-screens` | Yerel sekmeler, gezinme çubuğu, pencereler |
| `react-native-haptic-feedback` | Titreşim |
| `react-native-safe-area-context` | Güvenli alanlar |
| `react-native-svg` | İkonlar |
| `react-native-web`, `vite` | Tarayıcı önizlemesi (yalnızca geliştirme) |
