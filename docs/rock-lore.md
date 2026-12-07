# Rock Lore: kanal konsepti

**Kitle:** Global, İngilizce konuşan genç izleyici (16–30). Telefonda, çoğu zaman sessiz izliyor.
**Ton:** Esprili, samimi "rock'çı arkadaş". Belgesel ağırlığı yok; merak, kısa espri, net kanca.
**Konu:** Rock tarihinin efsaneleri, kazaları, gizemleri, rekabetleri. 1950'lerden bugüne.

## Görsel dil: hibrit

- **3D set** (three.js): her hikâyenin geçtiği yer. Fabrika, stüdyo, sahne, plakçalar...
- **Kolaj katmanı:** punk fanzin estetiği. Yırtık kâğıt, bant, kauçuk damga, fidye notu harfleri, keçeli kalem çizimleri.
- **Grubun kendi tarzı:** her video, anlattığı grubun dönemine ve havasına göre renk ve yazı seçer.
  Logo, albüm kapağı ve gerçek fotoğraf kopyalanmaz; sadece hava taklit edilir.
  Örnek: Black Sabbath için Birmingham endüstriyel karanlığı, kemik beyazı kâğıt, kan kırmızısı ve mor, gotik yazı.
- **Altyazı:** kelime kelime, ekranın alt-orta kısmında, o an söylenen kelime renkli.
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
src/short/main.js                Shorts motoru (3D + kolaj + altyazı, kayıt arayüzü)
src/short/collage.js             kolaj araçları (kâğıt, bant, damga, fidye notu, keçeli kalem)
src/short/props.js               3D setler (fabrika, plakçalar, gitar başı, sahne)
src/short/episodes/<id>.js       her Short'un sahne zamanlaması ve kolaj anları
public/shorts/<id>/audio/        anlatım, kelime zamanları (words.json), müzik, efektler, mix.m4a
scripts/shorts/<id>-mix.sh       ses miksi
```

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

**İlk yorum (sabitle):** Which rock story should we tell next? 🤘

**Kaynaklar (doğrulama için):** Tony Iommi'nin otobiyografisi *Iron Man: My Journey Through Heaven and Hell with Black Sabbath* (2011)
ve çok sayıda röportaj. Kaza 17 yaşında, fabrikadaki son gününde oldu. Ustabaşı ona Django Reinhardt dinletti.
Yapay parmak uçlarını eritilmiş bir deterjan şişesinden yapıp üstüne deri kapladı. Daha ince teller kullandı,
sonra gitarını daha pes akort etti (ilk kez *Master of Reality*, 1971).
