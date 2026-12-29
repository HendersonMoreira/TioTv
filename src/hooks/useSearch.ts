import { useRef, useState } from 'react';
import { searchTmdbContent } from '../services/tmdb';
import type { MediaItem } from '../types';
import { normalizeText } from '../utils/contentFilters';
import type { Catalog } from '../utils/homeRows';
import { isPureCategoryQuery, mergeRemoteResults, searchLocalItems } from '../utils/search';

export function useSearch(catalog: Catalog) {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<MediaItem[]>([]);
  const searchRequestIdRef = useRef(0);

  const handleSearch = async (query: string) => {
    setSearchQuery(query);

    const normalizedQuery = normalizeText(query);
    if (normalizedQuery.length === 0) {
      searchRequestIdRef.current += 1;
      setSearchResults([]);
      return;
    }

    const localResults = searchLocalItems(normalizedQuery, [
      ...catalog.filmes,
      ...catalog.terror,
      ...catalog.familia,
      ...catalog.animes,
      ...catalog.series,
    ]);
    setSearchResults(localResults);

    const requestId = searchRequestIdRef.current + 1;
    searchRequestIdRef.current = requestId;

    // Para buscas puramente por categoria, nao faz sentido buscar no TMDB por titulo.
    if (isPureCategoryQuery(normalizedQuery)) {
      return;
    }

    try {
      const remoteResults = await searchTmdbContent(query, 5);
      if (searchRequestIdRef.current !== requestId) {
        return;
      }

      setSearchResults(mergeRemoteResults(normalizedQuery, localResults, remoteResults));
    } catch (err) {
      if (searchRequestIdRef.current !== requestId) {
        return;
      }
      console.warn('Falha na busca remota:', err);
    }
  };

  return { searchQuery, searchResults, handleSearch };
}
