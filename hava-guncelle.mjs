// 81 il merkezinin günlük ortalama sıcaklıklarını (son 14 gün + 16 günlük
// tahmin) Open-Meteo'dan alır ve hava.json'a yazar. Uygulama bu dosyanın
// tamamını indirir; hiçbir kullanıcı bilgisi gönderilmez.
// Kullanım: node hava-guncelle.mjs [çıktı-dosyası]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const out = process.argv[2] ?? path.join(here, 'hava.json');
const iller = JSON.parse(fs.readFileSync(path.join(here, 'iller.json'), 'utf8'));
const PAST_DAYS = 14;
const FORECAST_DAYS = 16;
const BATCH = 20;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchBatch(batch) {
  const url =
    'https://api.open-meteo.com/v1/forecast' +
    `?latitude=${batch.map((x) => x.lat).join(',')}` +
    `&longitude=${batch.map((x) => x.lon).join(',')}` +
    `&daily=temperature_2m_mean&past_days=${PAST_DAYS}&forecast_days=${FORECAST_DAYS}&timezone=Europe%2FIstanbul`;
  for (let attempt = 1; attempt <= 5; attempt++) {
    const res = await fetch(url);
    if (res.ok) {
      const body = await res.json();
      return Array.isArray(body) ? body : [body];
    }
    console.error(`Deneme ${attempt}: HTTP ${res.status}`);
    await sleep(attempt * 20000);
  }
  throw new Error('Open-Meteo yanıt vermedi');
}

const provinces = {};
let startDate = null;
for (let i = 0; i < iller.length; i += BATCH) {
  const batch = iller.slice(i, i + BATCH);
  const locs = await fetchBatch(batch);
  locs.forEach((loc, j) => {
    const times = loc.daily.time;
    if (!startDate) startDate = times[0];
    if (times[0] !== startDate) throw new Error('Başlangıç günleri uyuşmuyor');
    provinces[batch[j].code] = loc.daily.temperature_2m_mean.map((v) => (v === null ? null : Math.round(v * 10) / 10));
  });
  await sleep(1500);
}

if (Object.keys(provinces).length !== iller.length) throw new Error('Eksik il var');

const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Istanbul' });
const file = {
  updatedAt: today,
  source: 'Open-Meteo (open-meteo.com), CC BY 4.0 – il merkezi günlük ortalama sıcaklık',
  startDate,
  provinces,
};
fs.writeFileSync(out, JSON.stringify(file) + '\n');
console.log(`hava.json yazıldı: ${Object.keys(provinces).length} il, ${startDate} başlangıç, ${fs.statSync(out).size} bayt`);
