declare global {
  interface Window {
    umami?: {
      track: (eventName: string, eventData?: Record<string, string | number | boolean>) => void;
    };
  }
}

const UMAMI_WEBSITE_ID = import.meta.env.VITE_UMAMI_WEBSITE_ID?.trim() ?? '';
let initialized = false;

export function initAnalytics(): void {
  if (initialized || !UMAMI_WEBSITE_ID || typeof document === 'undefined') {
    return;
  }
  initialized = true;
  const script = document.createElement('script');
  script.defer = true;
  script.src = 'https://cloud.umami.is/script.js';
  script.dataset.websiteId = UMAMI_WEBSITE_ID;
  document.head.appendChild(script);
}

export function trackEvent(
  eventName: string,
  eventData?: Record<string, string | number | boolean>,
): void {
  if (!UMAMI_WEBSITE_ID || typeof window === 'undefined') {
    return;
  }
  try {
    window.umami?.track(eventName, eventData);
  } catch {
    // Analytics must never interrupt gameplay
  }
}
