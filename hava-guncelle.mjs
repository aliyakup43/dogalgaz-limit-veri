// 81 il merkezinin günlük ortalama sıcaklıklarını MET Norway'in Locationforecast
// servisinden (api.met.no, ticari kullanım dahil ücretsiz, CC BY 4.0 / NLOD 2.0)
// alır ve hava.json'a yazar. Uygulama bu dosyanın tamamını indirir; hiçbir
// kullanıcı bilgisi gönderilmez.
//
// Dosya bugünden başlar (yaklaşık 9–10 günlük tahmin). MET Norway geçmiş
// günleri vermez; uygulama geçmiş ve tahmini olmayan günler için ilin
// mevsim ortalamasını kullanır.
//
// Kullanım: node hava-guncelle.mjs [çıktı-dosyası]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const out = process.argv[2] ?? path.join(here, 'hava.json');
const iller = JSON.parse(fs.readFileSync(path.join(here, 'iller.json'), 'utf8'));

const TZ_OFFSET_H = 3; // Türkiye: UTC+3, yaz saati yok
// MET Norway kimlik ister: uygulama adı + iletişim (sorun açılabilen depo)
const USER_AGENT = 'LimitteKal/1.0 https://github.com/aliyakup43/dogalgaz-limit-veri';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const round1 = (v) => Math.round(v * 10) / 10;
const localDate = (ms) => new Date(ms + TZ_OFFSET_H * 3600e3).toISOString().slice(0, 10);
const addDays = (iso, n) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * 86400e3).toISOString().slice(0, 10);

async function fetchForecast(lat, lon) {
  // Koordinatlar en fazla 4 ondalık olmalı
  const url = `https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${lat.toFixed(4)}&lon=${lon.toFixed(4)}`;
  for (let attempt = 1; attempt <= 5; attempt++) {
    const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' } });
    if (res.ok) return res.json();
    console.error(`Deneme ${attempt} (${lat},${lon}): HTTP ${res.status}`);
    if (res.status === 403) throw new Error('MET Norway erişimi reddetti (User-Agent?)');
    await sleep(attempt * 15000);
  }
  throw new Error('MET Norway yanıt vermedi');
}

/**
 * Saatlik/6 saatlik anlık sıcaklıklardan yerel gün başına zaman ağırlıklı
 * ortalama. Her nokta, bir sonraki noktaya kadar (en fazla 6 saat) geçerli sayılır.
 * Dönen: { 'YYYY-MM-DD': { mean, hours } }
 */
function dailyMeans(timeseries) {
  const pts = timeseries
    .map((t) => ({ ms: Date.parse(t.time), temp: t.data?.instant?.details?.air_temperature }))
    .filter((p) => typeof p.temp === 'number')
    .sort((a, b) => a.ms - b.ms);
  const days = {};
  pts.forEach((p, i) => {
    const next = pts[i + 1]?.ms ?? p.ms + 3600e3;
    const end = Math.min(next, p.ms + 6 * 3600e3);
    // aralığı saat saat dolaşıp ilgili yerel güne ekle (gün sınırını doğru böler)
    for (let t = p.ms; t < end; t += 3600e3) {
      const d = localDate(t);
      const w = Math.min(3600e3, end - t) / 3600e3;
      days[d] ??= { sum: 0, hours: 0 };
      days[d].sum += p.temp * w;
      days[d].hours += w;
    }
  });
  const res = {};
  for (const [d, v] of Object.entries(days)) res[d] = { mean: v.sum / v.hours, hours: v.hours };
  return res;
}

const startDate = localDate(Date.now());
const provinces = {};

for (const il of iller) {
  const body = await fetchForecast(il.lat, il.lon);
  const means = dailyMeans(body.properties?.timeseries ?? []);
  // Bugün kısmi olabilir (en az 6 saat yeter); sonraki günler en az 18 saat
  const temps = [];
  for (let d = startDate; means[d]; d = addDays(d, 1)) {
    const minHours = d === startDate ? 6 : 18;
    temps.push(means[d].hours >= minHours ? round1(means[d].mean) : null);
  }
  while (temps.length && temps[temps.length - 1] === null) temps.pop();
  provinces[il.code] = temps;
  await sleep(300); // saniyede 20 isteğin çok altında
}

if (Object.keys(provinces).length !== iller.length) throw new Error('Eksik il var');

const today = startDate;
const file = {
  updatedAt: today,
  source: 'MET Norway verilerinden türetilmiştir (api.met.no), CC BY 4.0 – il merkezi günlük ortalama sıcaklık',
  startDate,
  provinces,
};
fs.writeFileSync(out, JSON.stringify(file) + '\n');
const lens = Object.values(provinces).map((a) => a.length);
console.log(`hava.json yazıldı: ${iller.length} il, ${startDate} başlangıç, ${Math.min(...lens)}–${Math.max(...lens)} gün`);
