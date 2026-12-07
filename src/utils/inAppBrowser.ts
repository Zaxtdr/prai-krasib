export interface InAppBrowserInfo {
  isInApp: boolean;
  appName: 'LINE' | 'Facebook' | 'Messenger' | 'Instagram' | 'InApp' | null;
  isAndroid: boolean;
  isIOS: boolean;
}

/**
 * Detects whether the user opened the app inside LINE, Facebook, Messenger, or Instagram in-app WebViews,
 * where Google OAuth popups fail with `missing initial state`.
 */
export function detectInAppBrowser(): InAppBrowserInfo {
  if (typeof navigator === 'undefined') {
    return { isInApp: false, appName: null, isAndroid: false, isIOS: false };
  }
  const ua = navigator.userAgent || '';
  const isAndroid = /Android/i.test(ua);
  const isIOS = /iPhone|iPad|iPod/i.test(ua);

  if (/\bLine\//i.test(ua)) {
    return { isInApp: true, appName: 'LINE', isAndroid, isIOS };
  }
  if (/FB_IAB|FBAN|FBAV/i.test(ua)) {
    const isMessenger = /Messenger|Orca/i.test(ua);
    return {
      isInApp: true,
      appName: isMessenger ? 'Messenger' : 'Facebook',
      isAndroid,
      isIOS,
    };
  }
  if (/Instagram/i.test(ua)) {
    return { isInApp: true, appName: 'Instagram', isAndroid, isIOS };
  }
  return { isInApp: false, appName: null, isAndroid, isIOS };
}

/**
 * Returns the current page URL stripped of noisy tracking params (e.g. fbclid).
 */
export function getCleanPageUrl(): string {
  if (typeof window === 'undefined') return '';
  try {
    const url = new URL(window.location.href);
    url.searchParams.delete('fbclid');
    url.searchParams.delete('openExternalBrowser');
    return url.toString();
  } catch {
    return window.location.href;
  }
}

/**
 * Returns a LINE-friendly share URL with `?openExternalBrowser=1` so LINE automatically opens Chrome/Safari.
 */
export function getShareableExternalUrl(): string {
  if (typeof window === 'undefined') return '';
  try {
    const url = new URL(getCleanPageUrl());
    url.searchParams.set('openExternalBrowser', '1');
    return url.toString();
  } catch {
    return window.location.href;
  }
}

/**
 * Copies text to clipboard with a DOM fallback for iOS in-app WebViews where navigator.clipboard may be restricted.
 */
export async function copyTextSafe(text: string): Promise<boolean> {
  if (!text) return false;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to execCommand fallback
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

/**
 * Attempts to break out of LINE / Android In-App WebViews into the device's real browser (Chrome / Safari).
 * Returns false on iOS Facebook/Instagram/Messenger where Apple/Meta block automatic external launch.
 */
export function openInExternalBrowser(info: InAppBrowserInfo): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (info.appName === 'LINE') {
      const target = getShareableExternalUrl();
      window.location.href = target;
      return true;
    }
    if (info.isAndroid) {
      const cleanUrl = getCleanPageUrl().replace(/^https?:\/\//i, '');
      window.location.href = `intent://${cleanUrl}#Intent;scheme=https;package=com.android.chrome;end`;
      return true;
    }
  } catch {
    return false;
  }
  return false;
}
