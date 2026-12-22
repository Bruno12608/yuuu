export interface DesktopTvState {
  open: boolean;
  url: string | null;
  title: string | null;
  canGoBack?: boolean;
  canGoForward?: boolean;
  theaterMode?: boolean;
  adBlockEnabled?: boolean;
  muted?: boolean;
  isFullscreen?: boolean;
}

export interface KinoDesktopBridge {
  isDesktop: boolean;
  openTvView: (
    url: string,
    options?: { theater?: boolean; autoSelect?: string; autoPlay?: boolean },
  ) => Promise<{ ok: boolean; error?: string }>;
  openTvAppWindow?: (url: string) => Promise<{ ok: boolean; browser?: string; error?: string }>;
  closeTvView: () => Promise<{ ok: boolean }>;
  goBack: () => Promise<{ ok: boolean }>;
  goForward: () => Promise<{ ok: boolean }>;
  reload: () => Promise<{ ok: boolean }>;
  toggleTheaterMode: () => Promise<{ ok: boolean; theaterMode: boolean }>;
  toggleMute?: () => Promise<{ ok: boolean; muted: boolean }>;
  toggleAdBlock?: () => Promise<{ ok: boolean; adBlockEnabled: boolean }>;
  toggleFullscreen?: () => Promise<{ ok: boolean; isFullscreen: boolean }>;
  onTvState: (callback: (state: DesktopTvState) => void) => () => void;
}

declare global {
  interface Window {
    kinoDesktop?: KinoDesktopBridge;
  }
}

export function getKinoDesktop(): KinoDesktopBridge | null {
  if (typeof window === 'undefined') return null;
  return window.kinoDesktop?.isDesktop ? window.kinoDesktop : null;
}

export function isKinoDesktop(): boolean {
  return getKinoDesktop() !== null;
}
