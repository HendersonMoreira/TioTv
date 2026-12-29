import type { ReactNode } from 'react';
import { getBackdropUrlBySize, getPosterUrlBySize, getTitle } from '../services/api';
import type { MediaItem, MovieGenre } from '../types';
import type { Catalog, RowDefinition } from '../utils/homeRows';
import { openCategoryPage, type CategoryPageId } from '../utils/routes';
import { AnimeFeature } from './AnimeFeature';
import { ContentRow } from './ContentRow';
import { HoverPreviewHost } from './HoverPreview';
import { PanelRows } from './PanelRows';
import { Top10Row } from './Top10Row';

type HomePageProps = {
  heroChildren: ReactNode;
  footer: ReactNode;
  heroItems: MediaItem[];
  heroIndex: number;
  onSelectHero: (index: number) => void;
  catalog: Catalog;
  rows: RowDefinition[];
  loading: boolean;
  error: string | null;
  genres: MovieGenre[];
  favorites: number[];
  onToggleFavorite: (id: number) => void;
  onPlayItem: (item: MediaItem, type: 'movie' | 'tv' | 'anime') => void;
  onMoreInfo: (item: MediaItem, type: 'movie' | 'tv' | 'anime') => void;
  isItemLocked: (item: MediaItem, type: 'movie' | 'tv' | 'anime') => boolean;
};

export function HomePage({
  heroChildren,
  footer,
  heroItems,
  heroIndex,
  onSelectHero,
  catalog,
  rows,
  loading,
  error,
  genres,
  favorites,
  onToggleFavorite,
  onPlayItem,
  onMoreInfo,
  isItemLocked,
}: HomePageProps) {
  const currentHero = heroItems[heroIndex];
  const currentHeroSrc = currentHero ? getBackdropUrlBySize(currentHero.backdrop_path, 'w780', heroIndex) : '';
  const currentHeroSrcSet = currentHero
    ? `${getBackdropUrlBySize(currentHero.backdrop_path, 'w500', heroIndex)} 500w, ${getBackdropUrlBySize(currentHero.backdrop_path, 'w780', heroIndex)} 780w, ${getBackdropUrlBySize(currentHero.backdrop_path, 'w1280', heroIndex)} 1280w`
    : '';
  const isLcpHero = heroIndex === 0;
  const panelRows = rows.filter((row) => row.openCategory).slice(0, 3);
  const panelRowIds = new Set(panelRows.map((row) => row.id));
  const openCategory = (id: string) => openCategoryPage(id as CategoryPageId);

  return (
    <div className="app-shell">
      <section className="hero-section">
        {currentHero && (
          <>
            <img
              className="hero-bg"
              src={currentHeroSrc}
              srcSet={currentHeroSrcSet}
              sizes="100vw"
              alt={getTitle(currentHero)}
              loading={isLcpHero ? 'eager' : 'lazy'}
              fetchPriority={isLcpHero ? 'high' : 'auto'}
              decoding="async"
            />
            <div className="hero-overlay" />
            <div className="hero-vignette" />
          </>
        )}

        {heroChildren}

        <div className="hero-content">
          <h2>{currentHero ? getTitle(currentHero) : 'Carregando destaque...'}</h2>
          {currentHero && (
            <div className="hero-badges">
              <span className="hero-badge hot">Top 5</span>
              <span className="hero-badge">
                {(currentHero.release_date || currentHero.first_air_date || '').slice(0, 4) || 'Novo'}
              </span>
              <span className="hero-badge">Filme</span>
            </div>
          )}
          {currentHero?.overview && <p className="hero-overview">{currentHero.overview}</p>}
          <div className="hero-actions">
            <button
              type="button"
              className="hero-play-btn"
              onClick={() => {
                if (!currentHero) return;
                onPlayItem(currentHero, 'movie');
              }}
            >
              Assistir agora
            </button>
            <button
              type="button"
              className="hero-info-btn"
              onClick={() => {
                if (!currentHero) return;
                onMoreInfo(currentHero, 'movie');
              }}
            >
              Mais info
            </button>
          </div>
        </div>

        <div className="hero-thumbs" role="tablist" aria-label="Selecionar destaque">
          {heroItems.map((item, index) => (
            <button
              key={item.id}
              className={index === heroIndex ? 'hero-thumb active' : 'hero-thumb'}
              onClick={() => onSelectHero(index)}
              aria-label={`Abrir ${getTitle(item)}`}
            >
              <img src={getBackdropUrlBySize(item.backdrop_path, 'w300', index)} alt="" />
            </button>
          ))}
        </div>
      </section>

      <main className="catalog-layout">
        {loading && <p className="status">Carregando catalogo...</p>}
        {error && <p className="status error">{error}</p>}

        {!loading && !error && (
          <section className="topics-section">
            <div className="topics-head">
              <h2>O que voce quer assistir?</h2>
            </div>
            <div className="topics-row">
              {[
                { id: 'terror', label: 'Terror', tone: 'blue', item: catalog.terror[0] },
                { id: 'familia', label: 'Para a familia', tone: 'green', item: catalog.familia[0] },
                { id: 'series', label: 'Series', tone: 'orange', item: catalog.series[0] },
                { id: 'animes', label: 'Animes', tone: 'pink', item: catalog.animes[0] },
                { id: 'desenhos', label: 'Desenhos', tone: 'teal', item: catalog.animes[1] },
              ].map((topic) => (
                <button
                  key={topic.id}
                  type="button"
                  className={'topic-card topic-' + topic.tone}
                  onClick={() => openCategory(topic.id)}
                >
                  <span className="topic-text">
                    <strong>{topic.label}</strong>
                    <small>Ver topico</small>
                  </span>
                  {topic.item?.poster_path && (
                    <img src={getPosterUrlBySize(topic.item.poster_path, 'w342', 0)} alt="" />
                  )}
                </button>
              ))}
            </div>
          </section>
        )}
        {!loading && !error && (
          <PanelRows
            rows={panelRows}
            genres={genres}
            onOpenCategory={openCategory}
            onPlayItem={onPlayItem}
            isItemLocked={isItemLocked}
          />
        )}

        {!loading &&
          !error &&
          rows.filter((row) => !panelRowIds.has(row.id)).map((row) => row.id.startsWith('top-') ? (
            <Top10Row key={row.id} title={row.title} items={row.items} mediaType={row.id === 'top-series' ? 'tv' : 'movie'} onPlayItem={onPlayItem} />
          ) : (
            <ContentRow
              key={row.id}
              id={row.id}
              title={row.title}
              items={row.items}
              favorites={favorites}
              onToggleFavorite={onToggleFavorite}
              onOpenCategory={row.openCategory ? openCategory : undefined}
              onPlayItem={onPlayItem}
              isItemLocked={isItemLocked}
            />
          ))}

        {!loading && !error && (
          <AnimeFeature
            title="Biblioteca de Animes"
            items={catalog.animes}
            genres={genres}
            favorites={favorites}
            onToggleFavorite={onToggleFavorite}
            onPlayItem={onPlayItem}
            onMoreInfo={onMoreInfo}
            onViewAll={() => openCategory('animes')}
          />
        )}
      </main>

      <HoverPreviewHost
        items={[...catalog.filmes, ...catalog.series, ...catalog.animes, ...catalog.terror, ...catalog.familia]}
        genres={genres}
        favorites={favorites}
        onToggleFavorite={onToggleFavorite}
        onPlay={onPlayItem}
        onMoreInfo={onMoreInfo}
        isLocked={isItemLocked}
      />

      {footer}
    </div>
  );
}
