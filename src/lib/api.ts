import type {
  CalendarEpisode,
  MediaItem,
  MediaKind,
  OffsideMatch,
  PersonFilmography,
  SceneClip,
  SportsDirectoryResponse,
  SportsFixture,
  TitleDetails,
  TopTenResponse,
  TrailerResult,
  TvGuideResponse,
} from '@/src/types/media';

export async function fetchSportsDirectory(): Promise<SportsDirectoryResponse> {
  const empty: SportsDirectoryResponse = {
    updatedAt: '',
    counts: { total: 0, live: 0, channels: 0, upcoming: 0, ppv: 0, strmfree: 0, offside: 0 },
    items: [],
  };
  try {
    const resp = await fetch('/api/sports/directory');
    if (!resp.ok) return empty;
    return (await resp.json()) as SportsDirectoryResponse;
  } catch {
    return empty;
  }
}

export async function fetchOffsideMatches(params?: {
  status?: 'live' | 'upcoming';
  sport?: string;
  hasStream?: boolean;
}): Promise<{ updatedAt: string; count: number; matches: OffsideMatch[] }> {
  try {
    const qs = new URLSearchParams();
    if (params?.status) qs.set('status', params.status);
    if (params?.sport) qs.set('sport', params.sport);
    if (params?.hasStream) qs.set('has_stream', '1');
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    const resp = await fetch(`/api/sports/matches${suffix}`);
    if (!resp.ok) return { updatedAt: '', count: 0, matches: [] };
    return (await resp.json()) as { updatedAt: string; count: number; matches: OffsideMatch[] };
  } catch {
    return { updatedAt: '', count: 0, matches: [] };
  }
}

export async function fetchSportsScores(): Promise<{ fixtures: SportsFixture[]; updatedAt: number }> {
  try {
    const resp = await fetch('/api/sports/scores');
    if (!resp.ok) return { fixtures: [], updatedAt: Date.now() };
    return (await resp.json()) as { fixtures: SportsFixture[]; updatedAt: number };
  } catch {
    return { fixtures: [], updatedAt: Date.now() };
  }
}

const titleCache = new Map<string, TitleDetails>();
const inflight = new Map<string, Promise<TitleDetails | null>>();

export async function fetchAppConfig(): Promise<{
  tmdbConfigured: boolean;
  tmdbAuthMode?: 'v3' | 'v4' | null;
  moviesCatalogLive?: boolean;
  catalogSource?: 'tmdb' | 'cinemeta';
  playerOrigin: string;
}> {
  try {
    const resp = await fetch('/api/config');
    if (!resp.ok) {
      return {
        tmdbConfigured: false,
        tmdbAuthMode: null,
        moviesCatalogLive: true,
        catalogSource: 'cinemeta',
        playerOrigin: 'https://player.anthra.to',
      };
    }
    return (await resp.json()) as {
      tmdbConfigured: boolean;
      tmdbAuthMode?: 'v3' | 'v4' | null;
      moviesCatalogLive?: boolean;
      catalogSource?: 'tmdb' | 'cinemeta';
      playerOrigin: string;
    };
  } catch {
    return {
      tmdbConfigured: false,
      tmdbAuthMode: null,
      moviesCatalogLive: true,
      catalogSource: 'cinemeta',
      playerOrigin: 'https://player.anthra.to',
    };
  }
}

const trailerCache = new Map<string, TrailerResult | null>();

export async function fetchTrailer(
  item: Pick<MediaItem, 'kind' | 'id' | 'title' | 'year'>,
): Promise<TrailerResult | null> {
  const key = `${item.kind}:${item.id}`;
  if (trailerCache.has(key)) return trailerCache.get(key) ?? null;
  try {
    const params = new URLSearchParams({
      kind: item.kind,
      id: String(item.id),
      title: item.title,
      year: item.year || '',
    });
    const resp = await fetch(`/api/trailer?${params.toString()}`);
    if (!resp.ok) {
      trailerCache.set(key, null);
      return null;
    }
    const data = (await resp.json()) as { trailer?: TrailerResult | null };
    const result = data.trailer ?? null;
    trailerCache.set(key, result);
    return result;
  } catch {
    return null;
  }
}

const scenesCache = new Map<string, SceneClip[]>();

export async function fetchTitleScenes(
  item: Pick<MediaItem, 'kind' | 'id' | 'title' | 'year'>,
): Promise<SceneClip[]> {
  const key = `${item.kind}:${item.id}`;
  if (scenesCache.has(key)) return scenesCache.get(key) ?? [];
  try {
    const params = new URLSearchParams({
      kind: item.kind,
      id: String(item.id),
      title: item.title,
      year: item.year || '',
    });
    const resp = await fetch(`/api/scenes?${params.toString()}`);
    if (!resp.ok) {
      scenesCache.set(key, []);
      return [];
    }
    const data = (await resp.json()) as { scenes?: SceneClip[] };
    const result = Array.isArray(data.scenes) ? data.scenes : [];
    scenesCache.set(key, result);
    return result;
  } catch {
    return [];
  }
}

export async function fetchTopTen(
  kind: 'all' | 'movie' | 'tv' = 'all',
): Promise<TopTenResponse> {
  try {
    const resp = await fetch(`/api/top10?kind=${kind}`);
    if (!resp.ok) {
      return { items: [], source: 'cinemeta-top', updatedAt: '' };
    }
    return (await resp.json()) as TopTenResponse;
  } catch {
    return { items: [], source: 'cinemeta-top', updatedAt: '' };
  }
}

export interface DiscoverResponse extends SearchResponse {
  page: number;
  hasMore: boolean;
}

export async function fetchDiscoverTitles(
  kind: 'all' | 'movie' | 'tv' = 'all',
  sort: 'popular' | 'top_rated' | 'newest' = 'popular',
  page = 1,
  genre = 'All',
): Promise<DiscoverResponse> {
  try {
    const params = new URLSearchParams({ kind, sort, page: String(page) });
    if (genre && genre !== 'All') {
      params.set('genre', genre);
    }
    const resp = await fetch(`/api/discover?${params.toString()}`);
    if (!resp.ok) {
      return { results: [], tmdbConfigured: false, animeLive: true, moviesLive: false, page, hasMore: false };
    }
    const data = (await resp.json()) as {
      results?: Array<Omit<MediaItem, 'tone'>>;
      tmdbConfigured?: boolean;
      catalogSource?: 'tmdb' | 'cinemeta';
      page?: number;
      hasMore?: boolean;
    };
    return {
      results: data.results ?? [],
      tmdbConfigured: Boolean(data.tmdbConfigured),
      animeLive: true,
      moviesLive: true,
      catalogSource: data.catalogSource ?? (data.tmdbConfigured ? 'tmdb' : 'cinemeta'),
      page: data.page ?? page,
      hasMore: Boolean(data.hasMore),
    };
  } catch {
    return { results: [], tmdbConfigured: false, animeLive: true, moviesLive: false, page, hasMore: false };
  }
}

export async function fetchRemoteRecommendations(
  kind: 'movie' | 'tv',
  id: number,
): Promise<Array<Omit<MediaItem, 'tone'>>> {
  try {
    const resp = await fetch(`/api/recommendations?kind=${kind}&id=${id}`);
    if (!resp.ok) return [];
    const data = (await resp.json()) as { results?: Array<Omit<MediaItem, 'tone'>> };
    return data.results ?? [];
  } catch {
    return [];
  }
}

export async function fetchTvGuide(date?: string): Promise<TvGuideResponse | null> {
  try {
    const qs = date ? `?date=${encodeURIComponent(date)}` : '';
    const resp = await fetch(`/api/tv/guide${qs}`);
    if (!resp.ok) return null;
    return (await resp.json()) as TvGuideResponse;
  } catch {
    return null;
  }
}

export async function fetchEpisodeCalendar(
  shows: Array<{ id: number; title: string; posterUrl?: string | null }>,
): Promise<CalendarEpisode[]> {
  if (shows.length === 0) return [];
  try {
    const resp = await fetch('/api/calendar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ shows }),
    });
    if (!resp.ok) return [];
    const data = (await resp.json()) as { episodes?: CalendarEpisode[] };
    return data.episodes ?? [];
  } catch {
    return [];
  }
}

const personCache = new Map<string, PersonFilmography>();

export async function fetchPersonFilmography(name: string): Promise<PersonFilmography | null> {
  const clean = name.trim();
  if (clean.length < 2) return null;
  const key = clean.toLowerCase();
  const cached = personCache.get(key);
  if (cached) return cached;
  try {
    const resp = await fetch(`/api/person?name=${encodeURIComponent(clean)}`);
    if (!resp.ok) return null;
    const data = (await resp.json()) as PersonFilmography;
    personCache.set(key, data);
    return data;
  } catch {
    return null;
  }
}

export async function fetchTitleDetails(
  kind: MediaKind,
  id: number,
  season = 1,
): Promise<TitleDetails | null> {
  const key = `${kind}:${id}:${kind === 'tv' ? season : 0}`;
  const cached = titleCache.get(key);
  if (cached) return cached;

  const existingPromise = inflight.get(key);
  if (existingPromise) return existingPromise;

  const promise = (async () => {
    try {
      const params = new URLSearchParams({ kind, id: String(id) });
      if (kind === 'tv') params.set('season', String(season));
      const resp = await fetch(`/api/title?${params.toString()}`);
      if (!resp.ok) return null;
      const data = (await resp.json()) as { title?: TitleDetails };
      if (data.title) {
        titleCache.set(key, data.title);
        return data.title;
      }
      return null;
    } catch {
      return null;
    } finally {
      inflight.delete(key);
    }
  })();

  inflight.set(key, promise);
  return promise;
}

export interface SearchResponse {
  results: Array<Omit<MediaItem, 'tone'>>;
  tmdbConfigured: boolean;
  animeLive: boolean;
  moviesLive?: boolean;
  catalogSource?: 'tmdb' | 'cinemeta';
}

export async function searchRemoteTitles(
  query: string,
  kind: 'all' | MediaKind = 'all',
  signal?: AbortSignal,
): Promise<SearchResponse> {
  const params = new URLSearchParams({ q: query, kind });
  const resp = await fetch(`/api/search?${params.toString()}`, { signal });
  if (!resp.ok) {
    return { results: [], tmdbConfigured: false, animeLive: false };
  }
  return (await resp.json()) as SearchResponse;
}

export function paletteForTitle(kind: MediaKind, id: number): [string, string] {
  const palettes: Record<MediaKind, Array<[string, string]>> = {
    movie: [
      ['#261E19', '#0C0A09'],
      ['#182230', '#090C12'],
      ['#241C2A', '#0B090E'],
      ['#1C2623', '#090D0C'],
    ],
    tv: [
      ['#1B242B', '#090D11'],
      ['#27201A', '#0C0A08'],
      ['#20232B', '#0A0B0F'],
      ['#1D2824', '#090E0C'],
    ],
    anime: [
      ['#281B22', '#0D090C'],
      ['#1C2230', '#090C12'],
      ['#291E18', '#0D0A08'],
      ['#1F262A', '#0A0D10'],
    ],
  };
  const set = palettes[kind];
  return set[Math.abs(id) % set.length];
}
