const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'] as const;
const UTM_STORAGE_KEY = 'campusgrid_utm_attribution';
const CONSENT_STORAGE_KEY = 'campusgrid_cookie_consent';

export type UtmAttribution = Partial<Record<(typeof UTM_KEYS)[number], string>> & {
  captured_at?: string;
};

export type CookieConsentState = 'accepted' | 'rejected' | null;

export function getCookieConsent(): CookieConsentState {
  const value = localStorage.getItem(CONSENT_STORAGE_KEY);
  if (value === 'accepted' || value === 'rejected') {
    return value;
  }
  return null;
}

export function setCookieConsent(choice: 'accepted' | 'rejected'): void {
  localStorage.setItem(CONSENT_STORAGE_KEY, choice);
  if (choice === 'rejected') {
    localStorage.removeItem(UTM_STORAGE_KEY);
  } else {
    captureUtmFromUrl();
  }
}

/**
 * Extracts only non-personal UTM campaign parameters from the URL.
 * Strips values containing '@' or unusually long tokens to prevent PII leakage.
 */
export function captureUtmFromUrl(): UtmAttribution | null {
  const params = new URLSearchParams(window.location.search);
  const captured: UtmAttribution = {};
  let hasAny = false;

  for (const key of UTM_KEYS) {
    const raw = params.get(key)?.trim();
    if (!raw) continue;
    // Guard against accidental PII (emails, phone numbers, long bearer tokens)
    if (raw.includes('@') || raw.length > 64 || /\d{8,}/.test(raw)) continue;
    captured[key] = raw;
    hasAny = true;
  }

  if (hasAny) {
    captured.captured_at = new Date().toISOString();
    if (getCookieConsent() === 'accepted') {
      localStorage.setItem(UTM_STORAGE_KEY, JSON.stringify(captured));
    }
    return captured;
  }

  if (getCookieConsent() === 'accepted') {
    const saved = localStorage.getItem(UTM_STORAGE_KEY);
    if (saved) {
      try {
        return JSON.parse(saved) as UtmAttribution;
      } catch {
        return null;
      }
    }
  }

  return null;
}
