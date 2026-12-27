/* deixa a Faísca abrir sem internet. com internet, vem sempre a mais nova */
const V = 'faisca-499b50ab03', PAGINA = './', JUNTO = [PAGINA, 'manifest.webmanifest', 'icone-180.png', 'icone-192.png'], LETRAS = 'faisca-letras', CSS = 'https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:wght@400;700&family=Bricolage+Grotesque:opsz,wght@12..96,800&display=swap';
const daLetra = u => u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com';
async function letras() {
  const c = await caches.open(LETRAS); if (await c.match(CSS)) return;
  const r = await fetch(CSS); if (!r.ok) return; const t = await r.clone().text();
  const usa = t.split('/* ').filter(x => x.startsWith('latin */')).map(x => (x.match(/url\(([^)]+)\)/) || [])[1]).filter(Boolean);
  await Promise.all(usa.map(u => c.add(u))); await c.put(CSS, r);
}
addEventListener('install', e => e.waitUntil((async () => {
  await (await caches.open(V)).addAll(JUNTO.map(u => new Request(u, { cache: 'reload' }))); await letras().catch(() => {}); await skipWaiting();
})()));
addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('faisca-') && k !== V && k !== LETRAS) await caches.delete(k); await clients.claim();
})()));
addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url);
  /* compartilhou de outro app: o texto para aqui mesmo, no aparelho. nada vai pro servidor nem pro endereço */
  if (q.method === 'POST' && u.origin === location.origin && u.pathname.endsWith('/recebe')) return e.respondWith((async () => {
    try { const f = await q.formData(), t = [f.get('texto') || f.get('titulo'), f.get('link')].filter(Boolean).join(' ').slice(0, 2000); if (t) await (await caches.open('recebido')).put('./recebido', new Response(t)); } catch (x) {}
    return Response.redirect('./#recebe', 303);
  })());
  if (q.method !== 'GET') return;
  if (daLetra(u)) return e.respondWith((async () => {
    const c = await caches.open(LETRAS), g = await c.match(q.url); if (g) return g;
    const r = await fetch(q); if (r.ok) c.put(q.url, r.clone()); return r;
  })());
  if (u.origin !== location.origin) return;
  if (q.mode === 'navigate') return e.respondWith((async () => {
    const c = await caches.open(V), g = await c.match(PAGINA);
    const rede = fetch(PAGINA, { cache: 'no-cache' }).then(r => { if (r.ok) c.put(PAGINA, r.clone()); return r; });
    if (!g) return rede; rede.catch(() => {});
    /* às 5h ninguém espera a internet: depois de 2 segundos abre a guardada */
    return Promise.race([rede.then(r => r.ok ? r : g, () => g), new Promise(r => setTimeout(() => r(g), 2000))]);
  })());
  e.respondWith(caches.match(q, { ignoreSearch: true }).then(g => g || fetch(q)));
});
/* aviso na tela de bloqueio. no iPhone o próprio sistema desenha; aqui é pros outros */
addEventListener('push', e => {
  if (e.notification || !e.data) return; let n; try { n = e.data.json().notification; } catch (x) { n = { title: 'Tô aqui.', body: '', navigate: './' }; }
  e.waitUntil(registration.showNotification(n.title, { body: n.body, tag: n.tag, lang: 'pt-BR', icon: 'icone-192.png', requireInteraction: n.tag !== 'oi', renotify: !!n.tag, vibrate: /^(acordar|arrumar|porta)/.test(n.tag || '') ? [500, 250, 500, 250, 900] : [200], data: { u: n.navigate } }));
});
addEventListener('notificationclick', e => {
  e.notification.close(); const u = new URL((e.notification.data || {}).u || './', registration.scope), h = u.hash.slice(1);
  e.waitUntil((async () => {
    const c = (await clients.matchAll({ type: 'window', includeUncontrolled: true }))[0];
    if (!c) return clients.openWindow(registration.scope + (h ? '#' + h : '')); c.postMessage({ abre: h }); try { await c.focus(); } catch (x) {}
  })());
});
