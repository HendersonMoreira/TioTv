import { useEffect, useMemo, useState } from 'react';
import {
  loadUpcomingEpisodeReleases,
  loadUpcomingReleases,
  type UpcomingEpisodeRelease,
} from '../services/api';
import type { MediaItem } from '../types';
import { buildReleaseNotices } from '../utils/releases';

export function useReleaseNotices(series: MediaItem[], animes: MediaItem[]) {
  const [upcomingReleases, setUpcomingReleases] = useState<MediaItem[]>([]);
  const [upcomingEpisodeReleases, setUpcomingEpisodeReleases] = useState<UpcomingEpisodeRelease[]>([]);

  useEffect(() => {
    let isMounted = true;

    const loadUpcoming = async () => {
      try {
        const releases = await loadUpcomingReleases(15);
        if (!isMounted) return;
        setUpcomingReleases(releases);
      } catch (err) {
        if (!isMounted) return;
        console.error('Falha ao carregar lançamentos próximos', err);
        setUpcomingReleases([]);
      }
    };

    loadUpcoming();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;

    const loadUpcomingEpisodes = async () => {
      const sourceItems = [...series, ...animes];

      if (sourceItems.length === 0) {
        if (isMounted) {
          setUpcomingEpisodeReleases([]);
        }
        return;
      }

      try {
        const releases = await loadUpcomingEpisodeReleases(sourceItems, 15);
        if (!isMounted) return;
        setUpcomingEpisodeReleases(releases);
      } catch (err) {
        if (!isMounted) return;
        console.error('Falha ao carregar episodios proximos', err);
        setUpcomingEpisodeReleases([]);
      }
    };

    void loadUpcomingEpisodes();

    return () => {
      isMounted = false;
    };
  }, [series, animes]);

  return useMemo(
    () => buildReleaseNotices(upcomingReleases, upcomingEpisodeReleases),
    [upcomingEpisodeReleases, upcomingReleases],
  );
}
