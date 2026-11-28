const CACHE_NAME = 'marketflow-v2';
const ASSETS = [
  '/marketflow/',
  '/marketflow/index.html',
  '/marketflow/produit.html',
  '/marketflow/suivi.html',
  '/marketflow/favoris.html',
  '/marketflow/profil.html',
  '/marketflow/manifest.json'
];

// Installation du service worker et mise en cache des fichiers
self.addEventListener('install', (event) => {
  self.skipWaiting(); // Force le nouveau service worker à s'activer immédiatement
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      // On utilise addAll mais si un fichier échoue, on ne bloque pas tout
      return Promise.allSettled(
        ASSETS.map(url => cache.add(url).catch(err => console.log('Échec du cache pour:', url)))
      );
    })
  );
});

// Interception des requêtes pour servir depuis le cache si hors ligne
self.addEventListener('fetch', (event) => {
  // On ne met pas en cache les requêtes vers Supabase ou EmailJS
  if (event.request.url.includes('supabase.co') || event.request.url.includes('emailjs')) {
    return;
  }

  event.respondWith(
    caches.match(event.request).then((response) => {
      // Si on a la ressource en cache, on la renvoie
      if (response) {
        return response;
      }
      // Sinon on va la chercher sur le réseau
      return fetch(event.request).then((networkResponse) => {
        // Optionnel : on pourrait mettre en cache les nouvelles ressources ici
        return networkResponse;
      }).catch(() => {
        // Si le réseau échoue et qu'on n'a pas la ressource, on affiche une erreur
        return new Response('Vous êtes hors ligne et cette ressource n\'est pas disponible.', {
          status: 503,
          statusText: 'Service Unavailable',
          headers: new Headers({ 'Content-Type': 'text/plain' })
        });
      });
    })
  );
});

// Nettoyage des anciens caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            console.log('Suppression de l\'ancien cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => {
      // Prend le contrôle immédiatement des pages ouvertes
      return self.clients.claim();
    })
  );
});
