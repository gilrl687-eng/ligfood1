
// ============================================
// LIGFOOD - SERVICE WORKER
// FUNÇÃO: ATUALIZAR O CACHE DO APLICATIVO
// ============================================

const CACHE = "ligfood-v2";

const ARQUIVOS = [
  "./",
  "./index.html",
  "./style.css",
  "./app.js?v=3",
  "./manifest.json"
];

// INSTALAR E GUARDAR OS ARQUIVOS ATUAIS
self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE).then(cache => cache.addAll(ARQUIVOS))
  );

  self.skipWaiting();
});

// ATIVAR E APAGAR CACHES ANTIGOS
self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(chaves =>
      Promise.all(
        chaves
          .filter(chave => chave !== CACHE)
          .map(chave => caches.delete(chave))
      )
    )
  );

  self.clients.claim();
});

// BUSCAR ARQUIVOS ATUALIZADOS NA REDE
self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;

  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request))
  );
});

// ============================================
// FIM DO SERVICE WORKER
// ============================================
//const CACHE="ligfood-v1";self.addEventListener("install",e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(["./","./index.html","./style.css","./app.js","./manifest.json"]))));self.addEventListener("fetch",e=>e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request))));
