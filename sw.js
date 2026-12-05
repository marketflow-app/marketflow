// Importation du SDK OneSignal pour les notifications push
importScripts('https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js');

const CACHE_NAME = 'marketflow-v87'; // Nouvelle version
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
      return Promise.allSettled(
        ASSETS.map(url => cache.add(url).catch(err => console.log('Échec du cache pour:', url)))
      );
    })
  );
});

// Interception des requêtes pour servir depuis le cache si hors ligne
self.addEventListener('fetch', (event) => {
  // Ne pas intercepter les requêtes vers Supabase, EmailJS ou OneSignal
  if (event.request.url.includes('supabase.co') || 
      event.request.url.includes('emailjs') || 
      event.request.url.includes('onesignal')) {
    return;
  }

  event.respondWith(
    caches.match(event.request).then((response) => {
      if (response) {
        return response;
      }
      return fetch(event.request).then((networkResponse) => {
        return networkResponse;
      }).catch(() => {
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
      return self.clients.claim();
    })
  );
});
