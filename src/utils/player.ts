import { fetchTVShowDetails } from '../services/api';
import type { MyListEntry } from '../components/MyListPage';
import type { MediaItem, PlayerContent } from '../types';

export type PlayerProgress = {
  type: 'movie' | 'tv' | 'anime';
  contentId: number;
  season?: number;
  episode?: number;
  completed: boolean;
  updatedAt: string;
  item: PlayerContent;
  positionSec?: number;
  durationSec?: number;
};

// Sem os episodios o player ainda abre, apenas sem a lista.
export async function loadPlayerData(item: MediaItem, mediaType: 'movie' | 'tv' | 'anime'): Promise<PlayerContent> {
  if (mediaType === 'movie') return item;

  try {
    const details = await fetchTVShowDetails(item.id);
    if (!details.success || !details.data) {
      console.warn('Resposta invalida ao buscar episodios', item.id);
      return item;
    }

    return {
      ...item,
      episodes: details.data.episodes || [],
      total_seasons: details.data.total_seasons || details.data.number_of_seasons || 1,
    };
  } catch (err) {
    console.error('Erro ao buscar detalhes de episodios:', err);
    return item;
  }
}

export function buildProgressEntry(progress: PlayerProgress, previous: MyListEntry | undefined): MyListEntry {
  const sameEpisode = previous && previous.season === progress.season && previous.episode === progress.episode;

  return {
    key: `${progress.type}:${progress.contentId}`,
    positionSec: progress.positionSec ?? (sameEpisode ? previous?.positionSec : undefined),
    durationSec: progress.durationSec ?? (sameEpisode ? previous?.durationSec : undefined),
    type: progress.type,
    contentId: progress.contentId,
    season: progress.season,
    episode: progress.episode,
    completed: progress.completed,
    updatedAt: progress.updatedAt,
    item: {
      id: progress.contentId,
      title: progress.item.title,
      name: progress.item.name,
      overview: progress.item.overview,
      poster_path: progress.item.poster_path,
      backdrop_path: progress.item.backdrop_path,
      release_date: progress.item.release_date,
      first_air_date: progress.item.first_air_date,
      media_type: progress.item.media_type,
      content_type: progress.type,
    },
  };
}
