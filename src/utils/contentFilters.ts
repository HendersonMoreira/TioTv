import type { MediaItem } from '../types';

const FREE_TIER_YEAR = '2025';

export const normalizeText = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

export const getMediaYear = (item: MediaItem): string => {
  const rawDate = item.release_date || item.first_air_date || '';
  return rawDate.slice(0, 4);
};

export const isAllowedForFreeTier = (
  item: MediaItem,
  mediaType: 'movie' | 'tv' | 'anime',
): boolean => {
  if (mediaType === 'anime') {
    return false;
  }

  return getMediaYear(item) === FREE_TIER_YEAR;
};

const KIDS_BLOCKED_TERMS = [
  'terror',
  'horror',
  'slasher',
  'morte',
  'matar',
  'assassin',
  'sangue',
  'sexo',
  'erot',
  'adult',
  'crime pesado',
  'demonio',
  'demoni',
  'gore',
];

const KIDS_ALLOWED_HINTS = [
  'famil',
  'kids',
  'infantil',
  'crianca',
  'desenho',
  'animacao',
  'anime',
  'aventura',
  'comedia',
  'magia',
];

const ADULT_CONTENT_TERMS = [
  '+18',
  '18 anos',
  'adulto',
  'adult',
  'porn',
  'porno',
  'pornografia',
  'sexo',
  'nude',
  'nudity',
  'hentai',
  'ecchi',
  'doujin',
  'yaoi',
  'yuri',
  'erot',
  'erotico',
  'sexual',
  'nsfw',
];

const ADULT_CONTENT_TOKEN_TERMS = [
  'adulto',
  'adult',
  'porn',
  'porno',
  'pornografia',
  'sexo',
  'nude',
  'nudity',
  'hentai',
  'ecchi',
  'doujin',
  'yaoi',
  'yuri',
  'erotico',
  'sexual',
  'nsfw',
];

const ADULT_CONTENT_PHRASE_TERMS = [
  '+18',
  '18 anos',
  'conteudo adulto',
  'adult content',
  'sem censura',
];

const ADULT_FORCED_TITLE_TERMS = ['hentai', 'porn', 'porno', 'xxx', 'nsfw'];

const ADULT_TITLE_EXCEPTIONS: string[] = [];

export const isAdultContentItem = (item: MediaItem): boolean => {
  if (item.adult) {
    return true;
  }

  const title = normalizeText(`${item.title || ''} ${item.name || ''}`);
  if (ADULT_TITLE_EXCEPTIONS.some((term) => title.includes(term))) {
    return false;
  }

  if (ADULT_FORCED_TITLE_TERMS.some((term) => title.includes(term))) {
    return true;
  }

  const text = normalizeText(`${item.title || ''} ${item.name || ''} ${item.overview || ''}`);
  if (ADULT_CONTENT_PHRASE_TERMS.some((term) => text.includes(term))) {
    return true;
  }

  const textTokens = text.split(/[^a-z0-9]+/).filter(Boolean);
  if (ADULT_CONTENT_TOKEN_TERMS.some((term) => textTokens.includes(term))) {
    return true;
  }

  return ADULT_CONTENT_TERMS.some((term) => text.includes(term));
};

export const sanitizeCatalogItems = (items: MediaItem[]): MediaItem[] => items.filter((item) => !isAdultContentItem(item));

export const tagCatalogItems = (items: MediaItem[], type: 'movie' | 'tv' | 'anime'): MediaItem[] =>
  items.map((item) => ({ ...item, content_type: type }));

export const isKidsSafeItem = (item: MediaItem): boolean => {
  const text = normalizeText(`${item.title || ''} ${item.name || ''} ${item.overview || ''}`);
  if (!text) return true;

  return !KIDS_BLOCKED_TERMS.some((term) => text.includes(term));
};

export const prioritizeKidsItems = (items: MediaItem[]): MediaItem[] => {
  return [...items].sort((a, b) => {
    const textA = normalizeText(`${a.title || ''} ${a.name || ''} ${a.overview || ''}`);
    const textB = normalizeText(`${b.title || ''} ${b.name || ''} ${b.overview || ''}`);

    const scoreA = KIDS_ALLOWED_HINTS.reduce((acc, hint) => (textA.includes(hint) ? acc + 1 : acc), 0);
    const scoreB = KIDS_ALLOWED_HINTS.reduce((acc, hint) => (textB.includes(hint) ? acc + 1 : acc), 0);

    return scoreB - scoreA;
  });
};
