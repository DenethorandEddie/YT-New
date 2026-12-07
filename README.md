# YT-New: "Back in '68" Sanal Müze Turu

three.js ile çalışan bir **sanal müze turu motoru**. Bir klasöre fotoğrafları/filmleri, bir JSON dosyasına
etiketleri ve senaryoyu koyuyorsun; seslendirme üretiliyor, kamera müzeyi kendisi geziyor ve YouTube'a hazır sesli 1080p MP4 çıkıyor.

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

Terminalde çıkan adresi (genelde http://localhost:5173) aç ve **▶ Play**'e tıkla. Ses miksi
(`audio/mix.m4a`) varsa görüntüyle senkron çalar.
Kısayollar: **Boşluk** duraklat · **R** baştan · **← / →** 10 saniye geri/ileri.

### Video kaydetme

```bash
npm run record -- --episode 1968-earthrise
```

Çıktılar:
- `out/1968-earthrise.mp4`: 1920×1080, 30 fps, ses gömülü
- `out/1968-earthrise-chapters.txt`: YouTube açıklamasına yapıştırılacak bölüm listesi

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
| `--mix-only` | Sadece ses miksini (`audio/mix.m4a`) üret | |
| `--png` | Eski ve yavaş yöntem: her kare PNG olarak ffmpeg'e | kapalı |

Ekran kartı olmayan makinelerde (ör. bulut sunucusu) render yavaştır; bölümü parçalara ayırıp
paralel render etmek için:

```bash
node scripts/render-parallel.mjs --episode 1968-earthrise --jobs 4
```

Biten parçalar `out/<id>-parts/` içinde saklanır; yarıda kesilirse aynı komut kaldığı yerden devam eder.

Kayıt, videoyu doğrudan tarayıcının içinde (WebCodecs, mümkünse donanım H.264) kodlar.
Tarayıcı bunu desteklemezse otomatik olarak PNG + ffmpeg yöntemine geçer.

## Bölüm akışı

Her eser için: kamera esere yürür → kısa bakış → eser **ekranı dolduracak şekilde büyür** →
anlatıcı konuşurken fotoğraf (yavaş Ken Burns hareketiyle) ya da arşiv filmi oynar → eser küçülür →
sonraki esere geçilir. Sürelerin hepsi seslendirme dosyalarının gerçek uzunluğundan hesaplanır.

## Yeni bölüm yapma (baştan sona)

1. `public/episodes/<id>/media/` klasörüne fotoğrafları / videoları koy
2. `public/episodes/1968-earthrise/episode.json` dosyasını örnek alıp `public/episodes/<id>/episode.json` yaz
3. Seslendirme (ElevenLabs). Anahtarı dosyaya yazma, sadece komutta ver:

```bash
ELEVENLABS_API_KEY=xxxxx npm run narrate -- --episode <id>
```

   `audio/<anahtar>.mp3` ve `audio/durations.json` oluşur. Metni değişmeyen klipler tekrar üretilmez.
4. Arka plan müziğini `audio/music.mp3` olarak koy (yoksa video müziksiz olur)
5. Ses miksi (anlatım + arşiv film sesi + müziğin anlatım altında kısılması + YouTube ses seviyesi):

```bash
npm run record -- --episode <id> --mix-only
```

6. Canlı izle (sesli): `npm run dev`, sonra `http://localhost:5173/?episode=<id>`
7. Video: `npm run record -- --episode <id>`. Çıktı `out/<id>.mp4` (ses gömülü) ve `out/<id>-chapters.txt`

`episode.json` alanları:

| Alan | Ne işe yarar |
|---|---|
| `title`, `gallery`, `subtitle` | Salonun sonundaki büyük başlık duvarı |
| `theme.wall`, `theme.accent`, `theme.frame` | Duvar rengi, altın vurgu rengi, `gold`/`black` çerçeve |
| `voice.id`, `voice.model`, `voice.settings` | ElevenLabs ses ayarları |
| `intro.narration` | Açılış anlatımı (salon koridoru) |
| `exhibits[]` | Her eser: `image` ya da `video` + `poster`, `title`, `chapter`, `date`, `caption`, `credit`, `creditShort`, `kenburns {x,y,zoom}`, `narration` |
| `exhibits[].feature` | Videolu eserde anlatımdan sonra orijinal sesiyle oynatılacak kısım: `{ "from": 22.8, "to": 36.6 }` (saniye) |
| `vitrine` | Vitrindeki 1968 televizyonu: ekrana yakınlaşılır, aynı alanlar |
| `outro.narration`, `outro.closing`, `outro.image` | Kapanış görseli/anlatımı ve en sondaki kısa veda |
| `timing` | İsteğe bağlı süre ayarları: `travel`, `look`, `zoomIn`, `zoomOut`, `narrLead`, `tail` |

## Telif ve YouTube politikası notları

- **Sadece lisansı belli fotoğraf kullan.** Her etiketin `credit` alanına kaynağı yaz ve aynısını video açıklamasına koy.
- Kamu malı kaynaklar: NASA, National Archives (NARA), Library of Congress (öğe bazında kontrol et),
  Wikimedia Commons (lisans etiketine bak).
- Çerçevelere **AI ile üretilmiş "tarihi" fotoğraf koyma.** Müze binası ve objeler dekordur; fotoğraflar gerçek olmalı.
- Asıl değer senaryo ve anlatımda: motor sadece sahne. Bölümler arasında duvar rengini, fotoğraf sayısını ve süreleri değiştir.

## Bölüm 1: "1968: The Year That Ended With Earthrise"

`public/episodes/1968-earthrise/` yaklaşık 11 dakikalık ilk bölüm. Tüm görseller kamu malı ya da
"No known restrictions" etiketli; kaynakları `episode.json` içindeki `credit` alanlarında:

| Eser | Kaynak |
|---|---|
| Tet Saldırısı, Hue | U.S. Department of Defense / National Archives (NAID 541870) |
| LBJ, 31 Mart 1968 konuşması (film) | LBJ Presidential Library, Wikimedia Commons üzerinden, kamu malı |
| MLK mitingi; Capitol üstünde duman; Capitol'de askerler; Fair Housing imzası; Resurrection City; Nixon seçim gecesi | Library of Congress, "No known restrictions" |
| RFK portresi | 1968 Kennedy kampanya broşürü (Wikimedia Commons), kamu malı |
| Apollo 7, Apollo 8 fırlatılışı, Earthrise, Ay'dan TV yayını, mürettebatın dönüşü | NASA, kamu malı |
| Anlatıcı sesi ve müzik | ElevenLabs (TTS ve Music API) ile üretildi |

## Dosya yapısı

```
index.html                 sayfa
src/main.js                renderer, sahne, oynatma ve kayıt arayüzü
src/museum.js              salon, çerçeveler, ışıklar, vitrin, başlık duvarı
src/path.js                zaman çizelgesi: kamera rotası, eser görünümü, ses yerleşimi, bölümler
src/overlay.js             eserin ekranı doldurduğu görünüm (fotoğraf/video, alt yazı, geçişler)
src/encode.js              tarayıcı içinde H.264 kodlama (WebCodecs)
src/post.js                GTAO, bloom, ton eşleme, vinyet, gren
src/textures.js            prosedürel zemin/duvar/ahşap dokuları, etiket ve başlık yazıları
scripts/record.mjs         kare kare render, MP4, ses miksi ve birleştirme
scripts/narrate.mjs        ElevenLabs ile seslendirme
scripts/mix.mjs            ffmpeg ses miksi (ducking, loudnorm)
scripts/render-parallel.mjs  CPU'da parçalı paralel render, birleştirme ve ses ekleme
docs/episode-1-youtube.md  1. bölümün YouTube başlığı, açıklaması, bölümleri ve kaynakları
public/episodes/<id>/      episode.json, media/ (görseller, filmler), audio/ (anlatım, müzik, miks)
```
