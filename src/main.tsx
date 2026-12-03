import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
// Goals must register before the app (and the goal picker) renders.
import './app/registerGoals';
import { App } from './app/App';
import './styles.css';

// Offline support: caches the app so it opens without a connection.
// New versions install in the background and apply on the next launch.
registerSW({ immediate: true });

// Ask the browser not to clear our on-device data when space runs low.
navigator.storage?.persist?.().catch(() => {});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
