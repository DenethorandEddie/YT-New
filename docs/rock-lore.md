# Rock Lore: kanal konsepti

**Kitle:** Global, İngilizce konuşan genç izleyici (16–30). Telefonda, çoğu zaman sessiz izliyor.
**Ton:** Esprili, samimi "rock'çı arkadaş". Belgesel ağırlığı yok; merak, kısa espri, net kanca.
**Konu:** Rock tarihinin efsaneleri, kazaları, gizemleri, rekabetleri. 1950'lerden bugüne.

## Görsel dil: "Doom Linocut"

Klasik "AI slop" görünümünden (ekranın her yerinde yazı, ikon, nokta) bilerek kaçılır. Ekranda yazı olarak sadece altyazı
ve gerektiğinde küçük bir yer/isim etiketi bulunur.

- **Tek baskı dili:** her kare, el oyması bir linol baskıya dönüştürülür (`src/short/linocut.js`).
  Kemik beyazı kâğıt üstünde siyah mürekkep var. Işık, yüzeyin yönünü takip eden oyma çizgileri olarak çıkar.
  Kenarlar mürekkep konturla çizilir. Kayık basılmış tek bir kan kırmızısı kalıp eklenir.
  Kâğıt lifi, mürekkep lekesi ve 12 fps "kaynama" efekti de kullanılır. Böylece filtre gibi değil, basılmış gibi durur.
- **3D setler** (three.js): hikâyenin geçtiği yerler. Fabrika, Birmingham sokakları, oda, plakçalar, mutfak, sahne...
- **İnsanlar gerçek fotoğraflarla gösterilir:** sadece kamu malı (public domain) ya da CC BY lisanslı fotoğraflar kullanılır.
  Fotoğraf yavaş bir itme veya kaydırma hareketiyle (Ken Burns) ve aynı baskı diliyle gösterilir. Ekranda küçük bir "PHOTO · fotoğrafçı, yıl" kredisi yer alır.
  CC BY-SA kullanılmaz (paylaşım zorunluluğu videoya geçer). Ajans ve konser fotoğrafları kullanılmaz. Yapay yüz ve deepfake kullanılmaz.
  İyi kaynaklar: 1970'lerden önce ABD'de telif notu olmadan yayımlanmış plak şirketi tanıtım fotoğrafları,
  Library of Congress William P. Gottlieb koleksiyonu, Nationaal Archief (Anefo) ve Wikimedia Commons'ta lisansı kontrol edilmiş dosyalar.
- **Nesneler ve eller de gerçek görüntüyle gösterilir:** CC0, public domain ya da CC BY lisanslı fotoğraf ve videolar kullanılır.
  Tanınabilir yüzü olan alakasız kişiler kadraja alınmaz; sadece eller ve nesneler görünür.
  Yazı, logo ya da marka varsa kadraj dışında bırakılır.
- **Varsayılan görünüm temiz bir film baskısıdır:** kemik beyazı ile mürekkep siyahı arası ton, hafif gren ve vinyet.
  Oyma "linocut" deseni sadece birkaç vurucu anda aksan olarak kullanılır: şehir illüstrasyonu, kan damlası, "Darker." ve kapanış kartı.
- **Gerçek arşiv görüntüsü:** sadece kamu malı film kullanılır (ör. National Archives).
  Aynı baskı dilinden geçirilir ve ekranda "ARCHIVE FILM · yıl" etiketiyle gösterilir.
- **Grubun kendi tarzı:** renk, yazı ve hava o grubun dönemine göre seçilir. Logo, albüm kapağı ve gerçek fotoğraf kopyalanmaz.
  Örnek: Black Sabbath için Birmingham endüstriyel karanlığı, gotik yazı ve doom.
- **Altyazı:** kelime kelime ilerler, o an söylenen kelime kırmızı olur.
  Shorts arayüzü ekranın altını ve sağını kapattığı için önemli her şey y ≈ 250–1450 arasında tutulur.

## Telif kuralları (çok önemli)

- Gerçek şarkı kayıtları **asla** kullanılmaz. Riff'i kendimiz çalsak bile beste hakkı yüzünden telif talebi gelir.
- Müzik: ElevenLabs Music ile üretilmiş, türün havasını veren ama belirli bir şarkıyı taklit etmeyen enstrümantaller.
- Görseller kodla üretilir. Gerçek fotoğraf sadece kamu malıysa ya da serbest lisanslıysa (kaynak gösterilerek) kullanılır.
- Yapay ses kullanıldığı için YouTube'da "Altered or synthetic content" sorusuna **Evet** denir.

## Format

- **Shorts** (40–65 sn): ilk 2 saniyede kanca, tek bir hikâye, sonda kısa bir punchline ve "follow for more".
- Daha sonra uzun videolar (10–15 dk) ve "iceberg" bölümleri eklenebilir.

## Short üretimi

```
src/short/main.js                Shorts motoru (çekim listesi, arşiv klipleri, kartlar, altyazı, kayıt arayüzü)
src/short/linocut.js             "Doom Linocut" baskı shader'ı
src/short/cutouts.js             karton karakterler, eller, gitarlar
src/short/sets.js, props.js      3D setler
src/short/episodes/<id>.js       her Short'un çekim listesi (3D / arşiv / kart), kamera ve görünüm ayarları
public/shorts/<id>/media/        kamu malı arşiv film kesitleri
public/shorts/<id>/audio/        anlatım, kelime zamanları (words.json), müzik, efektler, mix.m4a
scripts/shorts/<id>-mix.sh       ses miksi
```

Sahne ayıklama: adrese `&raw=1` eklenirse baskı efekti olmadan ham 3D görüntü gelir.

Canlı izleme: `npm run dev`, sonra `http://localhost:5173/short.html?episode=iommi`

Render (1080×1920):

```bash
node scripts/render-parallel.mjs --page short.html --episode iommi --w 1080 --h 1920 --jobs 4 --chunks 16 --out out/short/iommi.mp4 --mix public/shorts/iommi/audio/mix.m4a
```

---

# Short #1: Tony Iommi

**Başlık:** Heavy Metal Exists Because of a Factory Accident

**Açıklama:**

In 1965, 17-year-old Tony Iommi lost two fingertips on his last day at a sheet-metal factory.
What he did next helped invent heavy metal.

#heavymetal #blacksabbath #tonyiommi #rockhistory #shorts

**Açıklamanın sonuna (kaynak ve krediler):**

```
Archive film: Ford Motor Company films, 1920s–1931 (U.S. National Archives, public domain).
Photos of the people: Black Sabbath promotional photo, 1970 (public domain);
Django Reinhardt, 1946, by William P. Gottlieb (Library of Congress, public domain);
Tony Iommi, New Haven Coliseum, 1978, by Carl Lender (CC BY 2.0).
B-roll (via Wikimedia Commons): Blackstar Amplification (CC BY 4.0); Xotic Guitars & Effects / @XoticUs (CC BY 3.0);
Freestocks (CC BY 3.0); Shixart1985 (CC BY 2.0); sbaimo (CC BY 2.0); cogdogblog (CC BY 2.0);
Federico Cardoner (CC BY 2.0); Summerlee Museum of Scottish Industrial Life (CC BY 3.0); George Shuklin (public domain).
CC BY 2.0: https://creativecommons.org/licenses/by/2.0/ · CC BY 3.0: https://creativecommons.org/licenses/by/3.0/ · CC BY 4.0: https://creativecommons.org/licenses/by/4.0/
All images color-graded and cropped. Narration voice and music: AI-generated (ElevenLabs).
```

YouTube yüklerken "Altered or synthetic content" sorusuna **Evet** denir (yapay ses).

**İlk yorum (sabitle):** Which rock story should we tell next? 🤘

**Kaynaklar (doğrulama için):** Tony Iommi'nin otobiyografisi *Iron Man: My Journey Through Heaven and Hell with Black Sabbath* (2011)
ve çok sayıda röportaj. Kaza 17 yaşında, fabrikadaki son gününde oldu. Ustabaşı ona Django Reinhardt dinletti.
Yapay parmak uçlarını eritilmiş bir deterjan şişesinden yapıp üstüne deri kapladı. Daha ince teller kullandı,
sonra gitarını daha pes akort etti (ilk kez *Master of Reality*, 1971).
