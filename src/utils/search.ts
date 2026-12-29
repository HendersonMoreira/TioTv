import { getTitle } from '../services/api';
import type { MediaItem } from '../types';
import { getMediaYear, isAdultContentItem, normalizeText } from './contentFilters';

const levenshteinDistance = (a: string, b: string): number => {
  const rows = a.length + 1;
  const cols = b.length + 1;
  const dp: number[][] = Array.from({ length: rows }, () => Array<number>(cols).fill(0));

  for (let i = 0; i < rows; i += 1) dp[i][0] = i;
  for (let j = 0; j < cols; j += 1) dp[0][j] = j;

  for (let i = 1; i < rows; i += 1) {
    for (let j = 1; j < cols; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }

  return dp[a.length][b.length];
};

const computeSearchScore = (queryRaw: string, titleRaw: string): number => {
  const query = normalizeText(queryRaw);
  const title = normalizeText(titleRaw);
  if (!query || !title) return -1;

  if (title === query) return 100;
  if (title.startsWith(query)) return 90;

  const words = title.split(/\s+/).filter(Boolean);
  if (words.some((word) => word.startsWith(query))) return 80;

  if (title.includes(query)) return 72;

  if (query.length === 1) {
    return title.includes(query) ? 65 : -1;
  }

  let bestDistance = Infinity;
  for (const word of words) {
    const distance = levenshteinDistance(query, word);
    if (distance < bestDistance) bestDistance = distance;
  }
  bestDistance = Math.min(bestDistance, levenshteinDistance(query, title));

  const tolerance = query.length <= 4 ? 1 : 2;
  if (bestDistance <= tolerance) {
    return 60 - bestDistance * 8;
  }

  return -1;
};

type SearchIntent = {
  wantsMovies: boolean;
  wantsSeries: boolean;
  wantsAnimes: boolean;
  wantsCartoons: boolean;
  wantsDisney: boolean;
  wantsOld: boolean;
  minYear?: number;
  maxYear?: number;
};

const MOVIE_HINTS = ['filme', 'filmes', 'movie', 'movies', 'cinema'];
const SERIES_HINTS = ['serie', 'series', 'seriado', 'seriados', 'tv'];
const ANIME_HINTS = ['anime', 'animes', 'manga', 'otaku'];
const CARTOON_HINTS = ['desenho', 'desenhos', 'animacao', 'animacoes', 'cartoon', 'cartoons', 'animado', 'animados'];
const DISNEY_HINTS = ['disney', 'disney+', 'disney plus', 'pixar', 'marvel', 'star wars'];
const OLD_HINTS = ['antigo', 'antiga', 'antigos', 'antigas', 'classico', 'classicos', 'retro', 'nostalgia', 'velho', 'velhos'];
const ANIMATION_GENRE_ID = 16;
const DISNEY_CONTENT_TERMS = [
  'disney',
  'pixar',
  'marvel',
  'star wars',
  'avengers',
  'mickey',
  'minnie',
  'frozen',
  'moana',
  'toy story',
  'princesa',
  'princess',
];
const SEARCH_FILLER_TERMS = new Set([
  'de', 'da', 'do', 'das', 'dos', 'e', 'ou', 'a', 'o', 'as', 'os', 'um', 'uma', 'pra', 'para', 'com',
  ...MOVIE_HINTS,
  ...SERIES_HINTS,
  ...ANIME_HINTS,
  ...CARTOON_HINTS,
  ...OLD_HINTS,
]);
const OLD_CONTENT_YEAR_CUTOFF = 2012;

const includesAnyHint = (text: string, hints: string[]): boolean => hints.some((hint) => text.includes(hint));

const parseSearchYearRange = (query: string): { minYear?: number; maxYear?: number } => {
  const explicitYears = Array.from(query.matchAll(/\b(19\d{2}|20\d{2})\b/g))
    .map((match) => Number.parseInt(match[1], 10))
    .filter((year) => Number.isFinite(year));

  if (explicitYears.length >= 2) {
    const sorted = [...explicitYears].sort((a, b) => a - b);
    return { minYear: sorted[0], maxYear: sorted[sorted.length - 1] };
  }

  if (explicitYears.length === 1) {
    return { minYear: explicitYears[0], maxYear: explicitYears[0] };
  }

  const decadeMatch = query.match(/anos?\s*(60|70|80|90|2000|2010)/);
  if (decadeMatch) {
    const decade = Number.parseInt(decadeMatch[1], 10);
    if (Number.isFinite(decade)) {
      return { minYear: decade, maxYear: decade + 9 };
    }
  }

  return {};
};

const detectSearchIntent = (queryRaw: string): SearchIntent => {
  const query = normalizeText(queryRaw);
  const yearRange = parseSearchYearRange(query);

  return {
    wantsMovies: includesAnyHint(query, MOVIE_HINTS),
    wantsSeries: includesAnyHint(query, SERIES_HINTS),
    wantsAnimes: includesAnyHint(query, ANIME_HINTS),
    wantsCartoons: includesAnyHint(query, CARTOON_HINTS),
    wantsDisney: includesAnyHint(query, DISNEY_HINTS),
    wantsOld: includesAnyHint(query, OLD_HINTS),
    minYear: yearRange.minYear,
    maxYear: yearRange.maxYear,
  };
};

const isLikelyAnimeItem = (item: MediaItem): boolean => {
  if (item.content_type === 'anime') {
    return true;
  }

  const mediaType = item.content_type || item.media_type || 'movie';
  const genres = Array.isArray(item.genre_ids) ? item.genre_ids : [];
  return mediaType === 'tv' && genres.includes(ANIMATION_GENRE_ID);
};

const isLikelyCartoonItem = (item: MediaItem): boolean => {
  const genres = Array.isArray(item.genre_ids) ? item.genre_ids : [];
  return genres.includes(ANIMATION_GENRE_ID);
};

const getItemMediaKind = (item: MediaItem): 'movie' | 'tv' | 'anime' => {
  if (isLikelyAnimeItem(item)) {
    return 'anime';
  }

  const mediaType = item.content_type || item.media_type || 'movie';
  return mediaType === 'tv' ? 'tv' : 'movie';
};

const applySearchIntentFilters = (items: MediaItem[], intent: SearchIntent): MediaItem[] => {
  let filtered = [...items];

  if (intent.wantsAnimes) {
    filtered = filtered.filter((item) => isLikelyAnimeItem(item));
  } else if (intent.wantsCartoons) {
    // desenhos = conteúdo animado (filmes e séries), mas não animes
    filtered = filtered.filter((item) => isLikelyCartoonItem(item) && !isLikelyAnimeItem(item));
  } else {
    if (intent.wantsMovies && !intent.wantsSeries) {
      filtered = filtered.filter((item) => getItemMediaKind(item) === 'movie');
    }

    if (intent.wantsSeries && !intent.wantsMovies) {
      filtered = filtered.filter((item) => getItemMediaKind(item) === 'tv');
    }
  }

  if (intent.wantsDisney) {
    filtered = filtered.filter((item) => {
      const text = normalizeText(`${item.title || ''} ${item.name || ''} ${item.overview || ''}`);
      return DISNEY_CONTENT_TERMS.some((term) => text.includes(term));
    });
  }

  if (intent.minYear !== undefined || intent.maxYear !== undefined || intent.wantsOld) {
    const minYear = intent.minYear;
    const maxYear = intent.maxYear ?? (intent.wantsOld ? OLD_CONTENT_YEAR_CUTOFF : undefined);

    filtered = filtered.filter((item) => {
      const year = Number.parseInt(getMediaYear(item), 10);
      if (!Number.isFinite(year)) {
        return false;
      }

      if (minYear !== undefined && year < minYear) {
        return false;
      }

      if (maxYear !== undefined && year > maxYear) {
        return false;
      }

      return true;
    });
  }

  return filtered;
};

const extractSearchTokens = (queryRaw: string): string[] => {
  const query = normalizeText(queryRaw);

  return query
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length >= 2 && !SEARCH_FILLER_TERMS.has(token));
};

const computeItemSearchScore = (queryRaw: string, item: MediaItem): number => {
  const title = getTitle(item);
  const normalizedTitle = normalizeText(title);
  const normalizedOverview = normalizeText(item.overview || '');
  const tokens = extractSearchTokens(queryRaw);

  let bestScore = computeSearchScore(queryRaw, title);
  for (const token of tokens) {
    bestScore = Math.max(bestScore, computeSearchScore(token, title));
  }

  const tokenHits = tokens.reduce((acc, token) => {
    let bonus = 0;
    if (normalizedTitle.includes(token)) {
      bonus += 8;
    }
    if (normalizedOverview.includes(token)) {
      bonus += 4;
    }
    return acc + bonus;
  }, 0);

  if (bestScore < 0 && tokenHits === 0) {
    return -1;
  }

  return Math.max(bestScore, 30) + tokenHits;
};

const rankByScore = (normalizedQuery: string, items: MediaItem[]): MediaItem[] =>
  items
    .map((item) => ({ item, score: computeItemSearchScore(normalizedQuery, item) }))
    .filter((entry) => entry.score >= 0)
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.item);

// Busca somente com palavras de intencao (ex: "desenhos antigos", "filmes 2000")
// nao tem titulo para comparar, entao funciona como navegacao por categoria.
export const isPureCategoryQuery = (normalizedQuery: string): boolean =>
  extractSearchTokens(normalizedQuery).length === 0;

export const searchLocalItems = (normalizedQuery: string, items: MediaItem[]): MediaItem[] => {
  const intent = detectSearchIntent(normalizedQuery);
  const uniqueItems = items.filter((item, index, arr) => index === arr.findIndex((ref) => ref.id === item.id));
  const filtered = applySearchIntentFilters(uniqueItems, intent);

  if (isPureCategoryQuery(normalizedQuery)) {
    // Mais recentes primeiro, ou mais antigos quando o usuario pede conteudo antigo.
    return [...filtered]
      .sort((a, b) => {
        const yA = Number.parseInt(getMediaYear(a), 10) || 0;
        const yB = Number.parseInt(getMediaYear(b), 10) || 0;
        return intent.wantsOld ? yA - yB : yB - yA;
      })
      .slice(0, 20);
  }

  return rankByScore(normalizedQuery, filtered).slice(0, 20);
};

export const mergeRemoteResults = (
  normalizedQuery: string,
  localResults: MediaItem[],
  remoteResults: MediaItem[],
): MediaItem[] => {
  const merged = [...localResults, ...remoteResults].filter(
    (item, index, arr) =>
      index ===
      arr.findIndex(
        (ref) =>
          ref.id === item.id &&
          (ref.media_type || ref.content_type || 'movie') ===
            (item.media_type || item.content_type || 'movie')
      )
  );

  const safeMerged = merged.filter((item) => !isAdultContentItem(item));
  const filtered = applySearchIntentFilters(safeMerged, detectSearchIntent(normalizedQuery));

  return rankByScore(normalizedQuery, filtered).slice(0, 80);
};
