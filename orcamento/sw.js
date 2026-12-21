// Uso sem internet: tenta a rede primeiro (versão nova); sem sinal, abre a última guardada.
const CACHE = 'gj-orcamento-1';
const BASE = ['./', 'logo-negativo.svg', 'favicon.svg', 'apple-touch-icon.png', 'manifest.webmanifest', 'icon-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('gj-orcamento-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));

const guardar = (req, r) => { if (r && (r.ok || r.type === 'opaque')) { const copia = r.clone(); caches.open(CACHE).then(c => c.put(req, copia)); } return r; };

self.addEventListener('fetch', e => {
  const req = e.request, u = new URL(req.url);
  if (req.method !== 'GET') return;
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) {   // fontes: guardadas na primeira vez
    e.respondWith(caches.match(req).then(c => c || fetch(req).then(r => guardar(req, r))));
    return;
  }
  if (u.origin !== location.origin || !u.pathname.startsWith(new URL('./', self.registration.scope).pathname)) return;
  const chave = req.mode === 'navigate' ? './' : req;            // ignora ?parametros na página
  e.respondWith((async () => {
    const local = await caches.match(chave);
    const rede = fetch(req).then(r => guardar(chave, r));
    if (!local) return rede;
    rede.catch(() => {});
    // sinal fraco em campo: não espera mais de 3 s se já houver versão guardada
    return Promise.race([rede.catch(() => local), new Promise(ok => setTimeout(() => ok(local), 3000))]);
  })());
});
