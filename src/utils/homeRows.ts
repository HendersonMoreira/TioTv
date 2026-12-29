import type { CatalogType, MediaItem } from '../types';
import { normalizeText } from './contentFilters';

export type Catalog = Record<CatalogType | 'terror' | 'familia', MediaItem[]>;

export type RowDefinition = {
  id: string;
  title: string;
  items: MediaItem[];
  openCategory?: boolean;
};

const RECOMMENDATION_STOP_WORDS = new Set([
  'para',
  'com',
  'uma',
  'das',
  'dos',
  'the',
  'and',
  'que',
  'por',
  'sem',
  'mais',
  'seu',
  'sua',
  'filme',
  'serie',
  'anime',
  'temporada',
  'episodio',
]);

const extractRecommendationTerms = (item: MediaItem): string[] => {
  const source = normalizeText(`${item.title || ''} ${item.name || ''} ${item.overview || ''}`);

  return source
    .split(/[^a-z0-9]+/)
    .filter((term) => term.length >= 4 && !RECOMMENDATION_STOP_WORDS.has(term));
};

export const buildHomeRows = (
  catalog: Catalog,
  userHistory: Array<{ key: string; item: MediaItem }>,
): RowDefinition[] => {
  const watchedKeys = new Set(userHistory.map((entry) => entry.key));
  const recommendationTerms = userHistory.reduce<Map<string, number>>((acc, entry) => {
    const terms = extractRecommendationTerms(entry.item);
    terms.forEach((term) => {
      acc.set(term, (acc.get(term) || 0) + 1);
    });
    return acc;
  }, new Map<string, number>());

  const recommendationSources: Array<{ item: MediaItem; type: 'movie' | 'tv' }> = [
    ...catalog.filmes.map((item) => ({ item, type: 'movie' as const })),
    ...catalog.series.map((item) => ({ item, type: 'tv' as const })),
  ];

  const recommendationScored: Array<{ item: MediaItem; score: number }> = [];

  recommendationSources.forEach(({ item, type }) => {
    const key = `${type}:${item.id}`;
    if (watchedKeys.has(key)) {
      return;
    }

    const candidateItem: MediaItem = { ...item, content_type: type };
    const terms = extractRecommendationTerms(candidateItem);
    const score = terms.reduce((acc, term) => acc + (recommendationTerms.get(term) || 0), 0);

    if (score <= 0) {
      return;
    }

    recommendationScored.push({ item: candidateItem, score });
  });

  const recommendationCandidates = recommendationScored
    .sort((a, b) => b.score - a.score)
    .filter((entry, index, arr) => index === arr.findIndex((ref) => ref.item.id === entry.item.id && ref.item.content_type === entry.item.content_type))
    .slice(0, 18)
    .map((entry) => entry.item);

  const desenhos = catalog.animes.slice(0, 18);
  const series = catalog.series.slice(0, 18);
  const topMovies = catalog.filmes.filter((item) => item.poster_path).slice(0, 10);
  const theatrical = catalog.filmes.filter((item) => item.poster_path).slice(10, 28);
  const newMovies = [...catalog.filmes]
    .filter((item) => item.poster_path)
    .sort((a, b) => (b.release_date || '').localeCompare(a.release_date || ''))
    .slice(0, 18);

  const nextRows: RowDefinition[] = [];

  if (recommendationCandidates.length > 0) {
    nextRows.push({ id: 'recommended-history', title: 'Filmes e series para voce', items: recommendationCandidates, openCategory: false });
  }

  nextRows.push(
    { id: 'terror', title: 'Filmes de Terror', items: catalog.terror.slice(0, 18), openCategory: true },
    { id: 'familia', title: 'Filmes pra Familia', items: catalog.familia.slice(0, 18), openCategory: true },
    { id: 'novos-filmes', title: 'Novos Filmes', items: newMovies, openCategory: false },
    { id: 'top-filmes', title: 'Top 10 Filmes Hoje', items: topMovies, openCategory: false },
    { id: 'em-cartaz', title: 'Filmes em Cartaz', items: theatrical, openCategory: false },
    { id: 'top-series', title: 'Top 10 Series Hoje', items: series.slice(0, 10), openCategory: false },
  );

  nextRows.splice(2, 0, { id: 'animes', title: 'Animes', items: desenhos, openCategory: true });

  return nextRows;
};
