const CACHE_NAME = 'marketflow-v112'; // Nouvelle version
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
  // Ne pas intercepter les requêtes vers Supabase ou EmailJS
  if (event.request.url.includes('supabase.co') || 
      event.request.url.includes('emailjs')) {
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

// --- GESTION DES NOTIFICATIONS PUSH ---
self.addEventListener('push', (event) => {
    let data = { title: 'Marketflow', body: 'Nouvelle notification', url: '/vendeur.html' };
    
    try {
        data = event.data.json();
    } catch (e) {
        console.log('Erreur parsing push:', e);
    }

    const options = {
        body: data.body,
        icon: '/marketflow/icon-192.png',
        badge: '/marketflow/icon-192.png',
        data: { url: data.url || '/vendeur.html' }
    };

    event.waitUntil(
        self.registration.showNotification(data.title, options)
    );
});

// Gérer le clic sur la notification
self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    event.waitUntil(
        clients.openWindow(event.notification.data.url || '/vendeur.html')
    );
});
