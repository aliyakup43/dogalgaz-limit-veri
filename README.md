# Doğalgaz Limit – veri deposu

Uygulamanın internetten okuduğu iki dosya bu klasördedir. Bu klasör **ayrı ve herkese açık** bir GitHub deposu olarak yayımlanır (uygulamanın kodu özel kalır). İçinde kişisel bilgi yoktur.

| Dosya | İçerik | Güncelleme |
|---|---|---|
| `veri.json` | 81 il × 12 ay limitleri, fiyatlar | Elle (BOTAŞ/EPDK değişince); `version` artırılmalı |
| `hava.json` | 81 il merkezinin bugünden itibaren ~9 günlük ortalama sıcaklık tahmini | Her gün otomatik (GitHub Actions) |
| `iller.json` | İl merkezi koordinatları | Değişmez |

Telefon dosyaların **tamamını** indirir; hangi ilde olduğun gönderilmez.

## Kurulum

1. GitHub'da herkese açık yeni bir depo aç (ör. `dogalgaz-limit-veri`) ve bu klasörün içeriğini köküne koy.
2. Settings → Pages → "Deploy from a branch" → `main` / `(root)`.
3. Actions sekmesinde "Hava dosyasını güncelle" işini bir kez elle çalıştır.
4. Uygulamada `src/data/loader.ts` içindeki `DATA_BASE_URL`'i Pages adresine ayarla, ör. `https://KULLANICI.github.io/dogalgaz-limit-veri`.

Elle çalıştırmak için: `node hava-guncelle.mjs`

Hava verisi: [MET Norway](https://api.met.no) Locationforecast 2.0 verilerinden türetilmiştir (CC BY 4.0 / NLOD 2.0). Ticari kullanım dahil ücretsizdir; istekler `LimitteKal/1.0` kimliğiyle, 4 ondalık koordinatla ve günde bir kez yapılır. Günlük ortalama, saatlik/6 saatlik anlık sıcaklıkların zaman ağırlıklı ortalamasıdır.
