import { useSyncExternalStore } from 'react';
import { registerSW } from 'virtual:pwa-register';

export const APP_VERSION = '1.0.0';

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt(): Promise<void>;
}

export interface PwaState {
  needRefresh: boolean;
  offlineReady: boolean;
  deferredInstallPrompt: BeforeInstallPromptEvent | null;
}

let state: PwaState = {
  needRefresh: false,
  offlineReady: false,
  deferredInstallPrompt: null,
};

let updateSwFn: ((reloadPage?: boolean) => Promise<void>) | null = null;
let swRegistration: ServiceWorkerRegistration | null = null;
let initialized = false;

const listeners = new Set<() => void>();

function setState(patch: Partial<PwaState>): void {
  state = { ...state, ...patch };
  listeners.forEach((fn) => fn());
}

export function subscribePwa(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getPwaSnapshot(): PwaState {
  return state;
}

export function usePwaState(): PwaState {
  return useSyncExternalStore(subscribePwa, getPwaSnapshot, getPwaSnapshot);
}

export function initPwaRegistration(): void {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    setState({ deferredInstallPrompt: e as BeforeInstallPromptEvent });
  });

  window.addEventListener('appinstalled', () => {
    setState({ deferredInstallPrompt: null });
  });

  try {
    updateSwFn = registerSW({
      immediate: true,
      onNeedRefresh() {
        setState({ needRefresh: true });
      },
      onOfflineReady() {
        setState({ offlineReady: true });
      },
      onRegisteredSW(_swUrl, registration) {
        swRegistration = registration ?? null;
      },
    });
  } catch {
    // Ignore registration error in unsupported/test contexts
  }
}

export async function applyAppUpdate(): Promise<void> {
  if (updateSwFn) {
    await updateSwFn(true);
    return;
  }
  window.location.reload();
}

export async function checkForAppUpdate(): Promise<
  'updated' | 'up-to-date' | 'unsupported'
> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    return 'unsupported';
  }
  try {
    const reg =
      swRegistration ?? (await navigator.serviceWorker.getRegistration()) ?? null;
    if (!reg) return 'unsupported';
    await reg.update();
    if (reg.waiting || state.needRefresh) {
      setState({ needRefresh: true });
      return 'updated';
    }
    return 'up-to-date';
  } catch {
    return 'unsupported';
  }
}

export function isStandalonePwa(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia?.('(display-mode: standalone)')?.matches === true ||
    nav.standalone === true
  );
}

export function isIosSafari(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  const isIos =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (!isIos) return false;
  // Exclude Chrome/Firefox/Edge/Line/Facebook in-app wrappers where Add to Home Screen isn't in Safari share bar
  const isOtherBrowser = /CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
  return !isOtherBrowser && /Safari/.test(ua);
}

export async function triggerInstallPrompt(): Promise<
  'accepted' | 'dismissed' | 'unavailable'
> {
  const promptEvt = state.deferredInstallPrompt;
  if (!promptEvt) return 'unavailable';
  await promptEvt.prompt();
  const choice = await promptEvt.userChoice;
  setState({ deferredInstallPrompt: null });
  return choice.outcome;
}
