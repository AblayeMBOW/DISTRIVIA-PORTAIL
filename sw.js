/* DISTRIVIA Portail — Service Worker (PWA)
   Cache propre à cette application (les 3 apps partagent le même domaine github.io).
   Réseau d'abord : chaque déploiement est servi immédiatement ; le cache ne sert qu'hors connexion.
   Pour forcer une mise à jour sur tous les appareils : changer VERSION. */
const VERSION = "2027-01-02-8";
const PREFIX = "distrivia-portail-";
const CACHE = PREFIX + VERSION;
// bibliothèques externes à version figée (Firebase, graphiques, PDF, Excel) : gardées après la première visite, pour que
// l'ouverture ne dépende plus de la réponse de gstatic ou cdnjs
const EXT = /^https:\/\/(www\.gstatic\.com\/firebasejs\/|cdnjs\.cloudflare\.com\/ajax\/libs\/)/, EXT_CACHE = PREFIX + "bibliotheques-1";
const ATTENTE_PAGE = 8000;   // serveur muet : la dernière version connue s'affiche après ce délai
const LEGACY = ["distrivia-ws-v1", "distrivia-ws-v2"];   // ancien cache partagé entre les 3 apps
const SHELL = ["./", "index.html", "manifest.json", "manifest-essais.json", "partage/distrivia-pannes.js", "partage/distrivia-photos.js", "partage/distrivia-documents.js", "partage/distrivia-polices.js", "stock/moteur.js", "stock/ecrans.js", "partage/distrivia-passages.js", "partage/distrivia-factures.js", "fidelite/fidelite.js", "liste/moteur.js", "liste/ecrans.js", "devis/devis.js", "factures/factures.js", "design/scenes.js", "design/habillage.js", "design/habillage.css", "partage/distrivia-groupes.js", "groupe/groupe.js", "groupe/groupe.css", "partage/distrivia-carte.js", "partage/distrivia-carte.css", "camion/camion.js", "camion/camion.css"];

self.addEventListener("install", e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).catch(()=>{}));
});

self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    // on ne supprime QUE nos anciens caches (jamais ceux des deux autres apps)
    await Promise.all(keys.filter(k => (k.startsWith(PREFIX) && k !== CACHE && k !== EXT_CACHE) || LEGACY.includes(k)).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (EXT.test(req.url)) {
    e.respondWith(caches.open(EXT_CACHE).then(async c => {
      const hit = await c.match(req.url); if (hit) return hit;
      // « cors » : seule une réponse lisible et réussie est gardée (jamais une page d'erreur)
      try { const res = await fetch(req.url, { mode: "cors", credentials: "omit" }); if (res.ok) c.put(req.url, res.clone()).catch(()=>{}); return res; }
      catch (x) { return fetch(req); }
    }));
    return;
  }
  // Firebase / Google (temps réel, authentification) : toujours en direct
  if (/firebaseio|googleapis|gstatic|firebaseapp|google\.com/.test(url.hostname)) return;
  // uniquement les fichiers de cette application
  if (url.origin !== self.location.origin || !url.pathname.startsWith(new URL("./", self.location).pathname)) return;
  // « no-cache » : revalidation auprès du serveur (sinon le cache HTTP de GitHub Pages peut servir
  // l'ancienne version jusqu'à 10 minutes après une mise en ligne)
  const reponse = fetch(req, { cache: "no-cache" }).then(res => {
      if (res && res.ok && res.type === "basic" && !url.search) {   // ?produit=, ?cmd= : même page, pas de copie par adresse
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy)).catch(()=>{});
      }
      return res;
    });
  const secours = () => caches.match(req).then(r => r || (req.mode === "navigate" ? caches.match("index.html") : undefined));
  const lent = new Promise(ok => setTimeout(ok, ATTENTE_PAGE)).then(secours).then(r => r || reponse);
  e.respondWith(Promise.race([reponse, lent]).catch(secours));
});
