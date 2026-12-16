import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import 'leaflet/dist/leaflet.css';
import App from './App';
import type {BeforeInstallPromptEvent} from './components/InstallAppCard';
import {ErrorBoundary} from './components/ErrorBoundary';
import './index.css';

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    window.__sspartDeferredInstallPrompt = e as BeforeInstallPromptEvent;
  });
  window.addEventListener('appinstalled', () => {
    window.__sspartDeferredInstallPrompt = null;
  });
  registerSW({immediate: true});
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>
);
