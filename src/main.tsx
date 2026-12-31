import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import 'leaflet/dist/leaflet.css';
import App from './App';
import type {BeforeInstallPromptEvent} from './components/InstallAppCard';
import {ErrorBoundary} from './components/ErrorBoundary';
import DriverSplashGate from './components/DriverSplashGate';
import './index.css';

if (typeof window !== 'undefined') {
  const params = new URLSearchParams(window.location.search);
  const isCaptainSarathi =
    params.get('role') === 'captain' ||
    params.get('view') === 'sarathi' ||
    params.get('source') === 'homescreen';
  if (isCaptainSarathi) {
    const applyCaptainManifest = () => {
      let manifestLink = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
      if (!manifestLink) {
        manifestLink = document.createElement('link');
        manifestLink.rel = 'manifest';
        document.head.appendChild(manifestLink);
      }
      if (manifestLink.getAttribute('href') !== '/captain-manifest.json') {
        manifestLink.setAttribute('href', '/captain-manifest.json');
      }
      document.title = 'MitroSpot Captain — mitrospot.online';
      const appleTitle = document.querySelector<HTMLMetaElement>(
        'meta[name="apple-mobile-web-app-title"]'
      );
      if (appleTitle) appleTitle.setAttribute('content', 'MitroSpot Captain');
    };
    applyCaptainManifest();
    document.addEventListener('DOMContentLoaded', applyCaptainManifest);
  }

  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    window.__sspartDeferredInstallPrompt = e as BeforeInstallPromptEvent;
  });
  window.addEventListener('appinstalled', () => {
    window.__sspartDeferredInstallPrompt = null;
  });
  const updateSW = registerSW({
    immediate: true,
    onNeedRefresh() {
      void updateSW(true);
    },
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;
      window.setInterval(() => {
        void registration.update().catch(() => {});
      }, 60 * 1000);
    },
  });

  if ('serviceWorker' in navigator) {
    const hadController = Boolean(navigator.serviceWorker.controller);
    let hasReloadedOnControllerChange = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController || hasReloadedOnControllerChange) return;
      hasReloadedOnControllerChange = true;
      window.location.reload();
    });
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <DriverSplashGate splashSrc="/driver-splash.jpg" durationMs={1600}>
        <App />
      </DriverSplashGate>
    </ErrorBoundary>
  </StrictMode>
);
