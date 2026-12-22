// Uso sem internet: tenta a rede primeiro (versão nova); sem sinal, abre a última guardada.
const CACHE = 'gj-orcamento-3';
const BASE = ['./', 'logo-negativo.svg', 'favicon.svg', 'apple-touch-icon.png', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE.map(x => new Request(x, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('gj-orcamento-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));

self.addEventListener('fetch', e => {
  const req = e.request, u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(new URL('./', self.registration.scope).pathname)) return;
  const pagina = req.mode === 'navigate', chave = pagina ? './' : req;   // ignora ?parametros na página
  let velha = false;
  const local = caches.match(chave);
  // pergunta sempre ao site se há versão nova e guarda até o fim, mesmo que a tela já tenha aberto
  const rede = fetch(req.url, { cache: 'no-cache' }).then(async r => {
    if (!r.ok) return r;
    const antes = await local, c = await caches.open(CACHE);
    await c.put(chave, r.clone());
    if (pagina && velha && antes && r.headers.get('etag') !== antes.headers.get('etag'))
      for (const j of await self.clients.matchAll()) j.postMessage('versao-nova');
    return r;
  });
  e.waitUntil(rede.catch(() => {}));
  e.respondWith((async () => {
    const l = await local;
    if (!l) return rede;
    if (!pagina) return l;                                       // imagens: na hora, e atualiza por trás
    // sinal fraco em campo: não espera mais de 3 s se já houver versão guardada
    return Promise.race([rede.then(r => r.ok ? r : l, () => l), new Promise(ok => setTimeout(() => { velha = true; ok(l); }, 3000))]);
  })());
});
