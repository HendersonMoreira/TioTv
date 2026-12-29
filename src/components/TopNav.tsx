import type { AuthUser } from '../services/auth';
import type { MediaItem } from '../types';
import type { ReleaseNotice } from '../utils/releases';
import {
  goToFilmes,
  goToInicio,
  goToSeries,
  openKidsPage,
  openMyListPage,
  openSettingsPage,
  openUpdatesPage,
} from '../utils/routes';
import { BellIcon, GearIcon, HeartIcon, SearchIcon } from './icons';
import { ReleaseNotificationsPanel } from './ReleaseNotificationsPanel';
import { SearchModal } from './SearchModal';
import { UserAvatar } from './UserAvatar';

type TopNavProps = {
  updatesActive?: boolean;
  authUser: AuthUser | null;
  userName?: string;
  genresOpen: boolean;
  onToggleGenres: () => void;
  notices: ReleaseNotice[];
  noticesOpen: boolean;
  onToggleNotices: () => void;
  onCloseNotices: () => void;
  searchOpen: boolean;
  searchQuery: string;
  searchResults: MediaItem[];
  onSearchToggle: () => void;
  onSearchChange: (query: string) => void;
  onSelectSearchItem: (item: MediaItem) => void;
  onLogin: () => void;
  onRegister: () => void;
  onLogout: () => void;
};

export function TopNav({
  updatesActive,
  authUser,
  userName,
  genresOpen,
  onToggleGenres,
  notices,
  noticesOpen,
  onToggleNotices,
  onCloseNotices,
  searchOpen,
  searchQuery,
  searchResults,
  onSearchToggle,
  onSearchChange,
  onSelectSearchItem,
  onLogin,
  onRegister,
  onLogout,
}: TopNavProps) {
  return (
    <header className="top-nav">
      <h1 className="brand">TioTV</h1>
      <nav className="main-nav">
        <button type="button" className="genres-nav-btn" onClick={goToInicio}>
          Inicio
        </button>
        <button type="button" className="genres-nav-btn" onClick={goToFilmes}>
          Filmes
        </button>
        <button type="button" className="genres-nav-btn" onClick={goToSeries}>
          Series
        </button>
        <button type="button" className="genres-nav-btn" onClick={openKidsPage}>
          Kids
        </button>
        <button
          type="button"
          className="genres-nav-btn"
          onClick={onToggleGenres}
          aria-expanded={genresOpen}
        >
          Generos
        </button>
        <button
          type="button"
          className={updatesActive ? 'genres-nav-btn active' : 'genres-nav-btn'}
          onClick={openUpdatesPage}
        >
          Atualizacoes
        </button>
      </nav>
      <div className="nav-actions">
        <button className="circle-btn mylist-nav-btn" onClick={openMyListPage} aria-label="Minha lista" title="Minha lista">
          <HeartIcon />
        </button>
        <div className="release-notification-wrap">
          <button
            className="circle-btn release-notification-btn"
            onClick={onToggleNotices}
            aria-label={`Abrir notificações de lançamentos (${notices.length})`}
          >
            <BellIcon />
            {notices.length > 0 && (
              <span className="release-notification-badge">{notices.length}</span>
            )}
          </button>
          {noticesOpen && <ReleaseNotificationsPanel notices={notices} onClose={onCloseNotices} />}
        </div>
        <button
          className="circle-btn"
          onClick={onSearchToggle}
          aria-label="Buscar"
        >
          <SearchIcon />
        </button>
        {authUser ? (
          <>
            <UserAvatar name={userName || 'Usuario'} photoURL={authUser.photoURL} />
            <button
              className="gear-btn circle-btn"
              aria-label="Configuracoes do perfil"
              onClick={openSettingsPage}
            >
              <GearIcon />
            </button>
            <button className="account-btn" onClick={onLogout}>Sair</button>
          </>
        ) : (
          <>
            <button className="ghost-account-btn" onClick={onLogin}>Entrar</button>
            <button className="account-btn" onClick={onRegister}>Criar Conta</button>
          </>
        )}
      </div>

      {searchOpen && (
        <SearchModal
          searchQuery={searchQuery}
          searchResults={searchResults}
          onSearchChange={onSearchChange}
          onSelectItem={onSelectSearchItem}
        />
      )}
    </header>
  );
}
