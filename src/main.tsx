import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

interface CapacitorGlobal {
  Capacitor?: {
    isNativePlatform?: () => boolean;
  };
}

const isNativeCapacitor = Boolean(
  (window as unknown as CapacitorGlobal).Capacitor?.isNativePlatform?.()
);

// Only register the offline service worker for web/PWA builds (never inside native APK WebView)
if ('serviceWorker' in navigator && import.meta.env.PROD && !isNativeCapacitor) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Service worker registration failed silently in unsupported contexts
    });
  });
}

createRoot(document.getElementById('root')!).render(<App />);
