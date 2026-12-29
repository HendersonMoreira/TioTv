import type { CatalogType } from '../types';

export type CategoryPageId = 'terror' | 'familia' | 'desenhos' | 'series' | 'animes' | 'adulto';

type CategoryConfig = {
  title: string;
  type: CatalogType;
  genre?: string;
};

export const CATEGORY_MAP: Record<CategoryPageId, CategoryConfig> = {
  terror: { title: 'Filmes de Terror', type: 'filmes', genre: 'terror' },
  familia: { title: 'Filmes pra Familia', type: 'filmes', genre: 'familia' },
  desenhos: { title: 'Desenhos e Animes', type: 'animes' },
  series: { title: 'Series para Maratonar', type: 'series' },
  animes: { title: 'Animes', type: 'animes' },
  adulto: { title: 'Area Adulto (+18)', type: 'filmes' },
};

export const parseCategoryFromHash = (): CategoryPageId | null => {
  const match = window.location.hash.match(/^#\/categoria\/(terror|familia|desenhos|series|animes|adulto)$/);
  if (!match) return null;
  return match[1] as CategoryPageId;
};

export const parseGenreFromHash = (): number | null => {
  const match = window.location.hash.match(/^#\/genero\/(\d+)$/);
  if (!match) return null;
  const id = Number.parseInt(match[1], 10);
  if (!Number.isFinite(id) || id <= 0) return null;
  return id;
};

export const isKidsHash = (): boolean => window.location.hash === '#/kids';
export const isSettingsHash = (): boolean => window.location.hash.startsWith('#/configuracoes');
export const isUpdatesHash = (): boolean => window.location.hash === '#/atualizacoes';
export const isMyListHash = (): boolean => window.location.hash === '#/minha-lista';
export const isForgotPasswordHash = (): boolean => window.location.hash === '#/esqueci-senha';

export const parseDetailsFromHash = (): { id: number; type: 'movie' | 'tv' | 'anime' } | null => {
  const match = window.location.hash.match(/^#\/info\/(movie|tv|anime)\/([1-9]\d*)$/);
  if (!match) return null;
  const id = Number(match[2]);
  if (!Number.isSafeInteger(id)) return null;
  return { type: match[1] as 'movie' | 'tv' | 'anime', id };
};

export const goHome = () => {
  window.location.hash = '';
};

export const openMyListPage = () => {
  window.location.hash = '#/minha-lista';
};

export const openCategoryPage = (id: CategoryPageId) => {
  window.location.hash = `#/categoria/${id}`;
};

export const openGenrePage = (genreId: number) => {
  window.location.hash = `#/genero/${genreId}`;
};

export const openKidsPage = () => {
  window.location.hash = '#/kids';
};

export const openUpdatesPage = () => {
  window.location.hash = '#/atualizacoes';
};

export const openSettingsPage = () => {
  window.location.hash = '#/configuracoes';
};

export const openPremiumCheckoutPage = () => {
  window.location.hash = '#/configuracoes?secao=plano';
};

const navigateToHomeSection = (rowId?: string) => {
  const scrollAction = () => {
    if (rowId) {
      document.getElementById(`row-${rowId}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (window.location.hash) {
    window.location.hash = '';
    window.setTimeout(scrollAction, 90);
    return;
  }

  scrollAction();
};

export const goToInicio = () => navigateToHomeSection();
export const goToFilmes = () => navigateToHomeSection('terror');
export const goToSeries = () => navigateToHomeSection('series');
