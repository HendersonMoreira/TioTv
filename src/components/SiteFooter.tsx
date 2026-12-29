import { getTitle } from '../services/api';
import type { MediaItem, MovieGenre } from '../types';
import {
  goToFilmes,
  goToInicio,
  goToSeries,
  openGenrePage,
  openKidsPage,
  openMyListPage,
  openUpdatesPage,
} from '../utils/routes';

type SiteFooterProps = {
  movies: MediaItem[];
  genres: MovieGenre[];
  onPlayMovie: (item: MediaItem) => void;
  onAccount: () => void;
};

export function SiteFooter({ movies, genres, onPlayMovie, onAccount }: SiteFooterProps) {
  return (
    <footer className="site-footer">
      <div className="site-footer-grid">
        <div className="sf-brand-col">
          <h2 className="site-footer-brand">TioTV</h2>
          <p className="sf-label">Conecte-se com a gente</p>
          <div className="sf-social">
            <span aria-label="Facebook" title="Facebook"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M13.5 21v-7.5H16l.5-3h-3V8.6c0-.9.3-1.6 1.6-1.6h1.5V4.3C16.3 4.2 15.4 4 14.4 4 12.2 4 10.5 5.3 10.5 8v2.5H8v3h2.5V21z"/></svg></span>
            <span aria-label="Twitter" title="Twitter"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M22 5.9c-.7.3-1.5.5-2.4.6.9-.5 1.5-1.3 1.8-2.3-.8.5-1.7.8-2.6 1a4.1 4.1 0 0 0-7 3.7A11.6 11.6 0 0 1 3.4 4.7a4.1 4.1 0 0 0 1.3 5.5c-.7 0-1.3-.2-1.9-.5 0 2 1.4 3.7 3.3 4.1-.6.2-1.2.2-1.8.1.5 1.6 2 2.8 3.8 2.8A8.2 8.2 0 0 1 2 18.3 11.6 11.6 0 0 0 8.3 20c7.5 0 11.7-6.3 11.7-11.7v-.5c.8-.6 1.5-1.3 2-2.2z"/></svg></span>
            <span aria-label="GitHub" title="GitHub"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M12 2a10 10 0 0 0-3.2 19.5c.5.1.7-.2.7-.5v-1.8c-2.8.6-3.4-1.2-3.4-1.2-.5-1.2-1.1-1.5-1.1-1.5-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.3 1.1 2.9.8.1-.7.4-1.1.6-1.4-2.2-.3-4.6-1.1-4.6-5 0-1.1.4-2 1-2.7-.1-.3-.4-1.3.1-2.7 0 0 .8-.3 2.8 1a9.6 9.6 0 0 1 5 0c1.9-1.3 2.8-1 2.8-1 .5 1.4.2 2.4.1 2.7.6.7 1 1.6 1 2.7 0 3.9-2.4 4.7-4.6 5 .4.3.7.9.7 1.8v2.7c0 .3.2.6.7.5A10 10 0 0 0 12 2z"/></svg></span>
          </div>
          <p className="sf-label">Baixe o app do TioTV</p>
          <div className="sf-stores">
            <span className="sf-store"><small>Baixar na</small><strong>App Store</strong></span>
            <span className="sf-store"><small>Disponivel no</small><strong>Google Play</strong></span>
          </div>
        </div>
        <div>
          <h4>Filmes em destaque</h4>
          {movies.slice(0, 5).map((item) => (
            <button key={item.id} type="button" onClick={() => onPlayMovie(item)}>{getTitle(item)}</button>
          ))}
        </div>
        <div className="sf-genres">
          <h4>Generos</h4>
          <div className="sf-genres-grid">
            {genres.slice(0, 12).map((genre) => (
              <button key={genre.id} type="button" onClick={() => openGenrePage(genre.id)}>{genre.name}</button>
            ))}
          </div>
        </div>
        <div>
          <h4>Ajuda</h4>
          <button type="button" onClick={onAccount}>Minha conta</button>
          <button type="button" onClick={openMyListPage}>Minha lista</button>
          <button type="button" onClick={openUpdatesPage}>Atualizacoes</button>
        </div>
        <div>
          <h4>Navegar</h4>
          <button type="button" onClick={goToInicio}>Inicio</button>
          <button type="button" onClick={goToFilmes}>Filmes</button>
          <button type="button" onClick={goToSeries}>Series</button>
          <button type="button" onClick={openKidsPage}>Kids</button>
        </div>
      </div>
      <div className="site-footer-bottom">
        <span>Copyright © {new Date().getFullYear()} TioTV. Todos os direitos reservados.</span>
        <button type="button" className="sf-top" aria-label="Voltar ao topo" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>↑</button>
      </div>
    </footer>
  );
}
