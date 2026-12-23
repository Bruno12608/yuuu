import Constants from 'expo-constants';
import type {
  IptvSportsChannel,
  MediaItem,
  MediaKind,
  SportsDirectoryItem,
  TitleDetails,
  TvGuideResponse,
} from '../types';

export const DEFAULT_API_BASE_URL: string =
  (Constants.expoConfig?.extra?.apiUrl as string | undefined)?.replace(/\/+$/, '') ||
  'https://ais-dev-rfem44xd2x73vuyzjhluh2-425247346100.europe-west3.run.app';

export function normalizeBaseUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed) return DEFAULT_API_BASE_URL;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

async function fetchJson<T>(baseUrl: string, path: string, timeoutMs = 12000): Promise<T> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const resp = await fetch(`${normalizeBaseUrl(baseUrl)}${path}`, {
      signal: ctrl.signal,
      headers: { Accept: 'application/json' },
    });
    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status}`);
    }
    return (await resp.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

export async function testServerConnection(baseUrl: string): Promise<{ ok: boolean; source?: string }> {
  try {
    const data = await fetchJson<{ catalogSource?: string }>(baseUrl, '/api/config', 7000);
    return { ok: true, source: data.catalogSource };
  } catch {
    return { ok: false };
  }
}

export function paletteForTitle(kind: MediaKind, id: number): [string, string] {
  const map: Record<MediaKind, Array<[string, string]>> = {
    movie: [['#261E19', '#0C0A09'], ['#182230', '#090C12'], ['#241C2A', '#0B090E']],
    tv: [['#1B242B', '#090D11'], ['#27201A', '#0C0A08'], ['#20232B', '#0A0B0F']],
    anime: [['#281B22', '#0D090C'], ['#1C2230', '#090C12'], ['#291E18', '#0D0A08']],
  };
  const set = map[kind];
  return set[Math.abs(id) % set.length];
}

export async function fetchDiscover(
  baseUrl: string,
  kind: 'all' | MediaKind = 'all',
  sort: 'popular' | 'top_rated' | 'newest' = 'popular',
  page = 1,
): Promise<MediaItem[]> {
  try {
    const data = await fetchJson<{ results?: Array<Omit<MediaItem, 'tone'>> }>(
      baseUrl,
      `/api/discover?kind=${kind}&sort=${sort}&page=${page}`,
    );
    return (data.results ?? []).map((r) => ({ ...r, tone: paletteForTitle(r.kind, r.id) }));
  } catch {
    return [];
  }
}

export async function searchTitles(
  baseUrl: string,
  query: string,
  kind: 'all' | MediaKind = 'all',
): Promise<MediaItem[]> {
  if (!query.trim()) return [];
  try {
    const qs = new URLSearchParams({ q: query.trim(), kind });
    const data = await fetchJson<{ results?: Array<Omit<MediaItem, 'tone'>> }>(
      baseUrl,
      `/api/search?${qs.toString()}`,
    );
    return (data.results ?? []).map((r) => ({ ...r, tone: paletteForTitle(r.kind, r.id) }));
  } catch {
    return [];
  }
}

export async function fetchTitleDetails(
  baseUrl: string,
  kind: MediaKind,
  id: number,
  season = 1,
): Promise<TitleDetails | null> {
  try {
    const qs = new URLSearchParams({ kind, id: String(id), season: String(season) });
    const data = await fetchJson<{ title?: TitleDetails }>(baseUrl, `/api/title?${qs.toString()}`);
    return data.title ?? null;
  } catch {
    return null;
  }
}

export async function fetchSportsDirectory(baseUrl: string): Promise<SportsDirectoryItem[]> {
  try {
    const data = await fetchJson<{ items?: SportsDirectoryItem[] }>(baseUrl, '/api/sports/directory');
    return Array.isArray(data.items) ? data.items : [];
  } catch {
    return [];
  }
}

export async function fetchIptvSports(baseUrl: string): Promise<IptvSportsChannel[]> {
  try {
    const data = await fetchJson<{ channels?: IptvSportsChannel[] }>(baseUrl, '/api/sports/iptv');
    return Array.isArray(data.channels) ? data.channels : [];
  } catch {
    return [];
  }
}

export async function fetchTvGuide(baseUrl: string, date?: string): Promise<TvGuideResponse | null> {
  try {
    const qs = date ? `?date=${encodeURIComponent(date)}` : '';
    return await fetchJson<TvGuideResponse>(baseUrl, `/api/tv/guide${qs}`);
  } catch {
    return null;
  }
}

export function buildHlsProxyUrl(baseUrl: string, streamUrl: string): string {
  return `${normalizeBaseUrl(baseUrl)}/api/sports/hls-proxy?url=${encodeURIComponent(streamUrl)}`;
}
