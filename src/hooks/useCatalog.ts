import { useEffect, useState } from 'react';
import {
  getTodayIso,
  loadBrazilUpcomingMovies,
  loadCatalog,
  loadMovieGenres,
} from '../services/api';
import type { MediaItem, MovieGenre } from '../types';
import { sanitizeCatalogItems, tagCatalogItems } from '../utils/contentFilters';
import type { Catalog } from '../utils/homeRows';

export function useCatalog() {
  const [catalog, setCatalog] = useState<Catalog>({
    filmes: [],
    animes: [],
    series: [],
    terror: [],
    familia: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    const loadAll = async () => {
      try {
        setLoading(true);
        const [filmesRaw, terrorRaw, familiaRaw, animes, series, brUpcoming] = await Promise.all([
          loadCatalog('filmes'),
          loadCatalog('filmes', 1, 'terror'),
          loadCatalog('filmes', 1, 'familia'),
          loadCatalog('animes'),
          loadCatalog('series'),
          loadBrazilUpcomingMovies().catch(() => [] as MediaItem[]),
        ]);

        const todayBr = getTodayIso();
        const upcomingIds = new Set(brUpcoming.map((entry) => entry.id));
        const markSoon = (list: MediaItem[]) =>
          list.map((entry) => (upcomingIds.has(entry.id) || (entry.release_date || '') > todayBr ? { ...entry, coming_soon: true } : entry));
        const filmes = markSoon(filmesRaw);
        const terror = markSoon(terrorRaw);
        const familia = markSoon(familiaRaw);

        if (!isMounted) return;

        setCatalog({
          filmes: sanitizeCatalogItems(tagCatalogItems(filmes, 'movie')),
          terror: sanitizeCatalogItems(tagCatalogItems(terror, 'movie')),
          familia: sanitizeCatalogItems(tagCatalogItems(familia, 'movie')),
          animes: sanitizeCatalogItems(tagCatalogItems(animes, 'anime')),
          series: sanitizeCatalogItems(tagCatalogItems(series, 'tv')),
        });
        setError(null);
      } catch (err) {
        if (!isMounted) return;
        setError(err instanceof Error ? err.message : 'Erro inesperado');
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadAll();
    return () => {
      isMounted = false;
    };
  }, []);

  return { catalog, loading, error };
}

export function useMovieGenres() {
  const [movieGenres, setMovieGenres] = useState<MovieGenre[]>([]);

  useEffect(() => {
    let isMounted = true;

    loadMovieGenres()
      .then((genres) => {
        if (isMounted) setMovieGenres(genres);
      })
      .catch(() => {
        if (isMounted) setMovieGenres([]);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  return movieGenres;
}
