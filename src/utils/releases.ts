import { getTitle, type UpcomingEpisodeRelease } from '../services/api';
import type { MediaItem } from '../types';

export type ReleaseNotice = {
  id: string;
  title: string;
  kindLabel: string;
  releaseDate: string;
  daysLeft: number;
  posterPath: string | null;
  headline: string;
};

const VISIBLE_DAYS = 15;

const getDaysUntilRelease = (releaseDate: string): number | null => {
  if (!releaseDate) return null;

  const parsed = new Date(`${releaseDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return null;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return Math.ceil((parsed.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
};

export const formatReleaseDateLabel = (releaseDate: string): string => {
  if (!releaseDate) return 'Data indefinida';

  const parsed = new Date(`${releaseDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return 'Data indefinida';

  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'short',
  }).format(parsed);
};

export const buildReleaseNotices = (
  upcomingReleases: MediaItem[],
  upcomingEpisodeReleases: UpcomingEpisodeRelease[],
): ReleaseNotice[] => {
  const movieNotifications = upcomingReleases
    .map((item) => {
      const releaseDate = item.release_date || item.first_air_date || '';
      const daysLeft = getDaysUntilRelease(releaseDate);

      if (!releaseDate || daysLeft === null || daysLeft < 0 || daysLeft > VISIBLE_DAYS) {
        return null;
      }

      const kindLabel = item.content_type === 'anime' ? 'Anime' : item.content_type === 'tv' ? 'Serie' : 'Filme';

      return {
        id: `${item.content_type || 'movie'}:${item.id}`,
        title: getTitle(item),
        kindLabel,
        releaseDate,
        daysLeft,
        posterPath: item.poster_path ?? null,
        headline:
          daysLeft === 0
            ? 'Lança hoje'
            : daysLeft === 1
              ? 'Falta 1 dia'
              : `Faltam ${daysLeft} dias`,
      } satisfies ReleaseNotice;
    })
    .filter((entry): entry is ReleaseNotice => entry !== null);

  const episodeNotifications = upcomingEpisodeReleases
    .map((item) => {
      const releaseDate = item.release_date;
      const daysLeft = getDaysUntilRelease(releaseDate);

      if (!releaseDate || daysLeft === null || daysLeft < 0 || daysLeft > VISIBLE_DAYS) {
        return null;
      }

      const episodeLabel = item.season_number && item.episode_number
        ? `T${item.season_number} E${item.episode_number}`
        : 'Episódio novo';

      const episodeName = item.episode_name ? ` - ${item.episode_name}` : '';

      return {
        id: `${item.content_type}:${item.id}:${releaseDate}`,
        title: `${item.title} • ${episodeLabel}${episodeName}`,
        kindLabel: item.content_type === 'anime' ? 'Anime' : 'Serie',
        releaseDate,
        daysLeft,
        posterPath: item.poster_path ?? null,
        headline:
          daysLeft === 0
            ? 'Novo episódio hoje'
            : daysLeft === 1
              ? 'Novo episódio em 1 dia'
              : `Novo episódio em ${daysLeft} dias`,
      } satisfies ReleaseNotice;
    })
    .filter((entry): entry is ReleaseNotice => entry !== null);

  return [...movieNotifications, ...episodeNotifications]
    .sort((left, right) => left.releaseDate.localeCompare(right.releaseDate))
    .slice(0, 15);
};
