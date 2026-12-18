# ✨ Vision Board — macOS masaüstü widget'ı

Masaüstünün köşesinde duran küçük, sade bir vision board.
2027'nin her ayına hayallerini yerleştir. Köşedeki kart **gelecek ayın** hedeflerini gösterir.

<p>
  <img src="docs/widget-hover.png" width="300" alt="Fare üzerindeyken">
  <img src="docs/widget-idle.png" width="300" alt="Boşta kalınca">
</p>
<img src="docs/board.png" width="720" alt="Pano">

## Özellikler

- **Masaüstü widget'ı**: Ekranın köşesinde, pencerelerin altında, masaüstü simgelerinin üstünde durur. Gelecek ayın hedeflerini gösterir (istersen "bu ay" da seçebilirsin).
- **Fare üzerindeyken**: Kartın etrafından küçük ışıltılar çıkar ve iki yana doğru *manifest*, *777* gibi yazılar süzülür (yazıları Ayarlar'dan kendin belirleyebilirsin).
- **Boşta kalınca** (varsayılan 1 dk dokunulmazsa): Kart yavaşça "nefes alır", arkasında temanın renklerinde bir hale döner, kartın her yanından ışıltılar saçılır ve hedeflerinin emojileri her yöne süzülür. *manifest ediliyor…* Klavyeye ya da fareye dokununca durur.
- **Tıklayınca büyür**: 12 aylık pano açılır.
  - Soldaki kategoriler: 💰 Para, 💪 Sağlık, 😊 Mutluluk, 📚 Eğitim, 🎓 Diploma, 📜 Sertifika, ✈️ Gezi, 🏡 Ev, 🚗 Araba, 🎯 Aktivite, 💼 Kariyer, ❤️ Aşk & Aile, 🏃 Spor, 🧘 Huzur, 🎨 Hobi, 🗣️ Yabancı Dil
  - Kartı bir aya **sürükle-bırak** ya da tıkla.
  - **Kendin yaz**: istediğin emojiyi seç, hedefini yaz.
  - Her hedefe **fotoğraf** ekleyebilirsin. Finder'dan bir fotoğrafı doğrudan bir ayın kartına da sürükleyebilirsin.
  - Hedefleri aylar arasında sürükleyerek taşı. ✓ ile "gerçekleşti" olarak işaretle (küçük bir ışıltıyla kutlanır 🌟).
  - Hedefi düzenlemek, not eklemek ya da silmek için üstüne tıkla.
- **Menü çubuğunda ✨**: panoyu aç, widget'ı gizle/göster, köşeyi seç (sağ üst, sağ alt, sol üst, sol alt), girişte otomatik başlat, veri klasörünü göster.
- **Ayarlar (⚙︎)**: widget'ta gösterilen ay, boşta kalma süresi, efektler, uçuşan yazılar, görünüm (Sistem / Açık / Koyu) ve renk teması (Altın, Lila, Gül, Okyanus, Zümrüt, Gece ya da renk seçiciyle **kendi rengin**). Tema hem widget'a hem panoya uygulanır.

## Hafif ve yerel

- **İnternete hiç bağlanmaz.** Ağ isteği yapan tek satır yok; dış bağlantılar engellenir.
- Veriler `~/Library/Application Support/VisionBoard/board.json` dosyasında durur. Günde bir kez `board.backup.json` yedeği alınır.
- Fotoğraflar eklenirken 720 piksele küçültülür, böylece dosya hafif kalır.
- Uygulama Swift ile yazılmış ve macOS'un kendi WebKit'ini kullanır (Electron yok). Boyutu yaklaşık 1 MB.
- Widget başka pencerelerin altında kalınca tüm animasyonlar **tamamen durur**. Efektlerde yalnızca CSS animasyonları var ve parçacık sayısı sınırlı.
- Boşta kalma kontrolü 5 saniyede bir yapılır. Herhangi bir izin (Erişilebilirlik vb.) gerekmez.

## İndir ve kur (en kolay yol)

1. Hazır uygulamayı indir: **[VisionBoard.zip](https://github.com/hiinanoz/VisionBoardforMac/releases/latest/download/VisionBoard.zip)** (tüm sürümler: [Releases](https://github.com/hiinanoz/VisionBoardforMac/releases)). Safari zip'i kendiliğinden açar; açmazsa çift tıkla.
2. **Vision Board** uygulamasını **Uygulamalar** (Applications) klasörüne sürükle.
3. Çift tıklayarak aç. Uygulama Apple'a kayıtlı bir geliştirici imzası taşımadığı için macOS ilk açılışta *"Apple, Vision Board'un kötü amaçlı yazılım içermediğini doğrulayamadı"* der:
   **Bitti**'ye bas → **Sistem Ayarları → Gizlilik ve Güvenlik** → en altta **Yine de Aç** → parolanı gir. Bu yalnızca bir kez gerekir.
   Terminal'i tercih edersen aynı işi şu komut yapar:
   ```bash
   xattr -dr com.apple.quarantine "/Applications/Vision Board.app"
   ```
4. Menü çubuğunda ✨ belirir. ✨ → **Girişte Otomatik Başlat**'ı işaretle.

Gereksinim: macOS 12 Monterey veya sonrası. Girişte başlatma için macOS 13 veya sonrası gerekir. Apple Silicon ve Intel Mac'lerin ikisinde de çalışır.

## Kaynaktan derleme

1. Xcode Komut Satırı Araçları yoksa Terminal'de şunu çalıştır:
   ```bash
   xcode-select --install
   ```
2. Repoyu indir ve kur:
   ```bash
   git clone https://github.com/hiinanoz/VisionBoardforMac.git vision-board
   cd vision-board
   ./build.sh install
   ```
   Uygulama `/Applications/Vision Board.app` olarak kurulur ve açılır. Kendi Mac'inde derlediğin için Gatekeeper uyarısı çıkmaz.

### Yeni sürüm yayınlama

GitHub'da **Releases → Draft a new release** sayfasında `v1.1` gibi `v` ile başlayan yeni bir etiket yazıp **Publish release**'e bas. GitHub Actions uygulamayı macOS'ta derler ve `VisionBoard.zip` dosyasını birkaç dakika içinde o Release'e ekler. Aynı işi Terminal'den etiket göndererek de yapabilirsin:

```bash
git tag v1.1
git push origin v1.1
```

Yukarıdaki indirme bağlantısı her zaman en son sürümü gösterir.

## Kısayollar

| | |
|---|---|
| Widget'a tıkla | Panoyu aç |
| `Esc` / `⌘W` / ✕ | Panoyu kapat, widget'a dön |
| Üst çubuğu sürükle | Panoyu taşı |
| ⚙︎ | Widget ayı, boşta kalma süresi, efektler, uçuşan yazılar, görünüm, renk teması |

## Proje yapısı

```
Sources/main.swift      → pencere, menü çubuğu, boşta kalma algılama, kaydetme (AppKit + WKWebView)
Resources/web/          → arayüz (index.html, style.css, app.js)
Resources/Info.plist    → uygulama bilgisi (Dock'ta görünmez, LSUIElement)
build.sh                → .app paketini üretir (Universal: arm64 + x86_64)
scripts/make_icon.py    → simgeyi üretir
```

Arayüzü Mac'e kurmadan tarayıcıda denemek için `Resources/web/index.html` dosyasını açman yeterli. Pano görünümü için adresin sonuna `#board` ekle.
