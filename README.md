# YT-New: "Back in '68" Sanal Müze Turu

three.js ile çalışan bir **sanal müze turu motoru**. Bir klasöre fotoğrafları, bir JSON dosyasına
etiketleri koyuyorsun; kamera müze salonunu kendisi geziyor ve YouTube'a hazır 1080p MP4 çıkarıyor.

- Gerçek zamanlı ışıklandırma: her çerçeveye ayrı spot ışığı, yumuşak gölgeler
- Ambient occlusion (GTAO), hafif bloom, ton eşleme, vinyet ve film greni
- Altın çerçeveler, paspartu, cam, müze etiketleri, kadife ipli direkler, banklar
- Cam vitrin içinde 1968 model bir televizyon
- Video sonunda YouTube açıklaması için hazır **bölüm (chapters) listesi**
- Salonun kendisi (zemin, duvar, ahşap) tamamen kodla üretiliyor; telifli doku yok

## Kendi bilgisayarında çalıştırma

Gerekenler: [Node.js](https://nodejs.org) 20+ ve [Git](https://git-scm.com). Video kaydı için ayrıca
[ffmpeg](https://ffmpeg.org) (macOS: `brew install ffmpeg`, Windows: `winget install ffmpeg`).

```bash
git clone https://github.com/DenethorandEddie/YT-New.git
```

```bash
cd YT-New
```

```bash
npm install
```

Kayıt betiğinin kullandığı tarayıcıyı bir kez indir:

```bash
npx playwright install chromium
```

### Tarayıcıda canlı izleme

```bash
npm run dev
```

Terminalde çıkan adresi (genelde http://localhost:5173) aç.
Kısayollar: **Boşluk** duraklat · **R** baştan · **← / →** 5 saniye geri/ileri.

### Video kaydetme

```bash
npm run record -- --episode 1968
```

Çıktılar:
- `out/1968.mp4`: 1920×1080, 30 fps
- `out/1968-chapters.txt`: YouTube açıklamasına yapıştırılacak bölüm listesi

Diğer seçenekler:

| Seçenek | Açıklama | Varsayılan |
|---|---|---|
| `--fps 60` | Kare hızı | 30 |
| `--w 3840 --h 2160` | 4K çıktı | 1920×1080 |
| `--from 10 --to 30` | Sadece bir aralığı kaydet (saniye) | tamamı |
| `--stills 2,12,40` | Video yerine birkaç PNG kare (hızlı kontrol) | |
| `--software` | Ekran kartı yoksa yazılımla render | Linux'ta ekran yoksa otomatik |
| `--out out/deneme.mp4` | Çıktı dosyası | `out/<bölüm>.mp4` |
| `--bitrate 30000000` | Video bit hızı (bit/sn) | 1080p30 için 16 Mbps |
| `--png` | Eski ve yavaş yöntem: her kare PNG olarak ffmpeg'e | kapalı |

Kayıt, videoyu doğrudan tarayıcının içinde (WebCodecs, mümkünse donanım H.264) kodlar.
Tarayıcı bunu desteklemezse otomatik olarak PNG + ffmpeg yöntemine geçer.

## Yeni bölüm ekleme

1. `public/episodes/<id>/photos/` klasörüne fotoğrafları koy
2. `public/episodes/1968/episode.json` dosyasını kopyalayıp `public/episodes/<id>/episode.json` olarak düzenle
3. Canlı izle: `http://localhost:5173/?episode=<id>`
4. Kaydet: `npm run record -- --episode <id>`

`episode.json` alanları:

| Alan | Ne işe yarar |
|---|---|
| `title`, `gallery`, `subtitle` | Salonun sonundaki büyük başlık duvarı |
| `theme.wall` | Duvar rengi (her yıla farklı renk vermek şablon tekrarını kırar) |
| `theme.accent` | Etiket ve başlıktaki altın vurgu rengi |
| `theme.frame` | `gold` ya da `black` çerçeve |
| `timing` | Saniye cinsinden: `intro`, her fotoğrafa gidiş (`travel`), fotoğrafta durma (`hold`), `vitrine`, `outro` |
| `exhibits[]` | Her fotoğraf: `image`, `title`, `date`, `caption`, `credit`; isteğe bağlı `side`: `left`/`right` |
| `vitrine` | Vitrindeki televizyonun ekranında görünecek görsel ve etiketi |

Fotoğraf sayısı serbest: salon fotoğraf sayısına göre kendiliğinden uzar.
Seslendirmenin süresine göre `hold` değerini ayarla.

## Telif ve YouTube politikası notları

- **Sadece lisansı belli fotoğraf kullan.** Her etiketin `credit` alanına kaynağı yaz ve aynısını video açıklamasına koy.
- Kamu malı kaynaklar: NASA, National Archives (NARA), Library of Congress (öğe bazında kontrol et),
  Wikimedia Commons (lisans etiketine bak).
- Çerçevelere **AI ile üretilmiş "tarihi" fotoğraf koyma.** Müze binası ve objeler dekordur; fotoğraflar gerçek olmalı.
- Asıl değer senaryo ve anlatımda: motor sadece sahne. Bölümler arasında duvar rengini, fotoğraf sayısını ve süreleri değiştir.

## Deneme fotoğrafları (1968)

`public/episodes/1968/photos/` altındaki fotoğraflar NASA Image and Video Library'den alınmıştır ve
ABD federal hükümeti eseri olduğu için kamu malıdır. Sadece motoru denemek için konulmuştur.

| Dosya | Tarih | Açıklama |
|---|---|---|
| S68-50712.jpg | 16 Eylül 1968 | Apollo 7 roketi rampada, gece |
| S68-56050.jpg | 21 Aralık 1968 | Apollo 8 fırlatılışı |
| jsc2008e049010.jpg | Aralık 1968 | Apollo 8 asıl ve yedek mürettebat |
| as08-14-2383.jpg | 24 Aralık 1968 | "Earthrise" |
| as08-12-2193.jpg | Aralık 1968 | Ay yüzeyi |
| S68-55816.jpg | 23 Aralık 1968 | Apollo 8 canlı TV yayınından Ay (vitrindeki TV ekranı) |
| S69-15737.jpg | 27 Aralık 1968 | Mürettebat USS Yorktown'da |

## Dosya yapısı

```
index.html                 sayfa
src/main.js                renderer, sahne, oynatma ve kayıt arayüzü
src/museum.js              salon, çerçeveler, ışıklar, vitrin, başlık duvarı
src/path.js                kamera rotası ve bölüm (chapter) zamanları
src/post.js                GTAO, bloom, ton eşleme, vinyet, gren
src/textures.js            prosedürel zemin/duvar/ahşap dokuları, etiket ve başlık yazıları
scripts/record.mjs         kare kare render + ffmpeg ile MP4
public/episodes/<id>/      her bölümün episode.json'ı ve fotoğrafları
```
