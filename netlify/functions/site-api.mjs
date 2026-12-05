import { timingSafeEqual } from 'node:crypto';
import { getStore } from '@netlify/blobs';

const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
});

function passwordMatches(value) {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected || typeof value !== 'string') return false;
  const a = Buffer.from(value);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

function istanbulDate(offset = 0) {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(new Date(Date.now() - offset * 86400000));
  const part = type => parts.find(item => item.type === type)?.value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}

export default async function handler(request) {
  if (request.method !== 'POST') return json({ error: 'Yalnızca POST isteği kabul edilir.' }, 405);
  let body;
  try { body = await request.json(); }
  catch { return json({ error: 'İstek okunamadı.' }, 400); }

  if (body.action === 'login') {
    if (!process.env.ADMIN_PASSWORD) return json({ error: 'Netlify ortamında ADMIN_PASSWORD ayarlanmamış.' }, 503);
    return passwordMatches(body.password) ? json({ ok: true }) : json({ ok: false, error: 'Yönetici şifresi yanlış.' }, 401);
  }

  const store = getStore('yigit-site-analytics');
  if (body.action === 'view') {
    const date = istanbulDate();
    const daily = await store.get('daily-views.json', { type: 'json' }) || {};
    daily[date] = (daily[date] || 0) + 1;
    for (const key of Object.keys(daily)) if (key < istanbulDate(400)) delete daily[key];
    await store.setJSON('daily-views.json', daily);
    return json({ ok: true });
  }

  if (body.action === 'stats') {
    if (!passwordMatches(body.password)) return json({ error: 'Yönetici şifresi doğrulanamadı.' }, 401);
    const days = [7, 30, 365].includes(Number(body.days)) ? Number(body.days) : 7;
    const daily = await store.get('daily-views.json', { type: 'json' }) || {};
    const series = Array.from({ length: days }, (_, i) => {
      const date = istanbulDate(days - i - 1);
      return { date, views: Number(daily[date] || 0) };
    });
    return json({ series });
  }

  return json({ error: 'Bilinmeyen işlem.' }, 400);
}
