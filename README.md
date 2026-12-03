# Doğalgaz Limit – veri deposu

Uygulamanın internetten okuduğu iki dosya bu klasördedir. Bu klasör **ayrı ve herkese açık** bir GitHub deposu olarak yayımlanır (uygulamanın kodu özel kalır). İçinde kişisel bilgi yoktur.

| Dosya | İçerik | Güncelleme |
|---|---|---|
| `veri.json` | 81 il × 12 ay limitleri, fiyatlar | Elle (BOTAŞ/EPDK değişince); `version` artırılmalı |
| `hava.json` | 81 il merkezinin son 14 gün + 16 günlük ortalama sıcaklığı | Her gün otomatik (GitHub Actions) |
| `iller.json` | İl merkezi koordinatları | Değişmez |

Telefon dosyaların **tamamını** indirir; hangi ilde olduğun gönderilmez.

## Kurulum

1. GitHub'da herkese açık yeni bir depo aç (ör. `dogalgaz-limit-veri`) ve bu klasörün içeriğini köküne koy.
2. Settings → Pages → "Deploy from a branch" → `main` / `(root)`.
3. Actions sekmesinde "Hava dosyasını güncelle" işini bir kez elle çalıştır.
4. Uygulamada `src/data/loader.ts` içindeki `DATA_BASE_URL`'i Pages adresine ayarla, ör. `https://KULLANICI.github.io/dogalgaz-limit-veri`.

Elle çalıştırmak için: `node hava-guncelle.mjs`

Hava verisi: [Open-Meteo](https://open-meteo.com) (CC BY 4.0). Open-Meteo'nun ücretsiz kullanımı ticari olmayan projeler içindir; uygulama ücretli olursa Open-Meteo'nun ticari planı gerekir.
