import { useEffect, useState } from 'react';
import { loadAdultCatalogPage, loadCatalogPage } from '../services/api';
import type { MediaItem } from '../types';
import { sanitizeCatalogItems, tagCatalogItems } from '../utils/contentFilters';
import { CATEGORY_MAP, type CategoryPageId } from '../utils/routes';

const MAX_CATEGORY_PAGES = 1000;

export function useCategoryPage(currentCategory: CategoryPageId | null, currentGenreId: number | null) {
  const [items, setItems] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    if (!currentCategory && !currentGenreId) return;

    setItems([]);
    setError(null);
    setPage(1);
    setTotalPages(1);
  }, [currentCategory, currentGenreId]);

  useEffect(() => {
    if (!currentCategory && !currentGenreId) return;
    if (page > MAX_CATEGORY_PAGES) {
      return;
    }

    let isMounted = true;
    const config = currentCategory ? CATEGORY_MAP[currentCategory] : null;

    const loadPage = async () => {
      try {
        setLoading(true);

        if (currentCategory === 'adulto') {
          const adultData = await loadAdultCatalogPage(page);
          if (!isMounted) return;
          setItems(adultData.items);
          setTotalPages(Math.min(Math.max(adultData.totalPages, 1), MAX_CATEGORY_PAGES));
          setError(null);
          return;
        }

        const data = await loadCatalogPage(
          config?.type ?? 'filmes',
          page,
          config?.genre,
          currentGenreId ?? undefined
        );

        if (!isMounted) {
          return;
        }

        const contentType: 'movie' | 'tv' | 'anime' =
          config?.type === 'series' ? 'tv' : config?.type === 'animes' ? 'anime' : 'movie';
        setItems(sanitizeCatalogItems(tagCatalogItems(data.items, contentType)));
        setTotalPages(Math.min(Math.max(data.totalPages, 1), MAX_CATEGORY_PAGES));
        setError(null);
      } catch (err) {
        if (!isMounted) return;
        setError(err instanceof Error ? err.message : 'Erro ao carregar categoria');
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadPage();
    return () => {
      isMounted = false;
    };
  }, [currentCategory, currentGenreId, page]);

  const goToPage = (target: number) => {
    if (loading) return;
    if (!Number.isFinite(target)) return;

    const nextPage = Math.min(Math.max(Math.floor(target), 1), totalPages);
    if (nextPage === page) return;
    setPage(nextPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return { items, loading, error, page, totalPages, goToPage };
}
