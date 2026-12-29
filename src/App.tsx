import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { AdultPinModal } from './components/AdultPinModal';
import { GenresOverlay } from './components/GenresOverlay';
import { HomePage } from './components/HomePage';
import { lazyPage } from './components/lazyPage';
import { LoginModal } from './components/LoginModal';
import type { MyListEntry } from './components/MyListPage';
import { PremiumUpsellModal } from './components/PremiumUpsellModal';
import { RegisterModal } from './components/RegisterModal';
import { SiteFooter } from './components/SiteFooter';
import { TopNav } from './components/TopNav';
import { useAuthUser } from './hooks/useAuthUser';
import { useCatalog, useMovieGenres } from './hooks/useCatalog';
import { useCategoryPage } from './hooks/useCategoryPage';
import { usePremiumStatus } from './hooks/usePremiumStatus';
import { useReleaseNotices } from './hooks/useReleaseNotices';
import { useSearch } from './hooks/useSearch';
import { getBackdropUrlBySize } from './services/api';
import { logout } from './services/auth';
import { createLibraryStore } from './services/library';
import type { MediaItem, PlayerContent } from './types';
import { isAllowedForFreeTier, isKidsSafeItem, prioritizeKidsItems } from './utils/contentFilters';
import { buildHomeRows } from './utils/homeRows';
import { buildProgressEntry, loadPlayerData, type PlayerProgress } from './utils/player';
import {
  CATEGORY_MAP,
  goHome,
  isForgotPasswordHash,
  isKidsHash,
  isMyListHash,
  isSettingsHash,
  isUpdatesHash,
  openGenrePage,
  openPremiumCheckoutPage,
  openSettingsPage,
  parseCategoryFromHash,
  parseDetailsFromHash,
  parseGenreFromHash,
} from './utils/routes';

const PlayerPage = lazyPage(() => import('./components/PlayerPage').then((m) => m.PlayerPage));
const MediaDetailsPage = lazyPage(() => import('./components/MediaDetailsPage').then((m) => m.MediaDetailsPage));
const CategoryPageView = lazyPage(() => import('./components/CategoryPageView').then((m) => m.CategoryPageView));
const KidsPageView = lazyPage(() => import('./components/KidsPageView').then((m) => m.KidsPageView));
const MyListPage = lazyPage(() => import('./components/MyListPage').then((m) => m.MyListPage));
const AccountSettingsPage = lazyPage(() => import('./components/AccountSettingsPage').then((m) => m.AccountSettingsPage));
const ForgotPasswordPage = lazyPage(() => import('./components/ForgotPasswordPage').then((m) => m.ForgotPasswordPage));
const UpdatesPage = lazyPage(() => import('./components/UpdatesPage').then((m) => m.UpdatesPage));

const ADULT_PIN = '1425';
const ADULT_SESSION_KEY = 'tiotv_adult_unlocked';
const PREMIUM_UPSELL_MESSAGE = 'Seja Premium e desbloqueie todo o catalogo. Nao perca essa chance. Assine nosso plano premium.';

function App() {
  const [heroIndex, setHeroIndex] = useState(0);
  const [searchOpen, setSearchOpen] = useState(false);
  const [upcomingNotificationsOpen, setUpcomingNotificationsOpen] = useState(false);
  const [currentCategory, setCurrentCategory] = useState(parseCategoryFromHash);
  const [currentGenreId, setCurrentGenreId] = useState(parseGenreFromHash);
  const [kidsPageOpen, setKidsPageOpen] = useState(isKidsHash);
  const [genresOpen, setGenresOpen] = useState(false);
  const [registerOpen, setRegisterOpen] = useState(false);
  const [registerContextMessage, setRegisterContextMessage] = useState<string | null>(null);
  const [loginOpen, setLoginOpen] = useState(false);
  const [forgotPasswordOpen, setForgotPasswordOpen] = useState(isForgotPasswordHash);
  const [settingsOpen, setSettingsOpen] = useState(isSettingsHash);
  const [updatesOpen, setUpdatesOpen] = useState(isUpdatesHash);
  const [myListOpen, setMyListOpen] = useState(isMyListHash);
  const [detailsRoute, setDetailsRoute] = useState(parseDetailsFromHash);
  const detailsOrigin = useRef('');
  const [detailsInitialItem, setDetailsInitialItem] = useState<{ item: MediaItem; type: 'movie' | 'tv' | 'anime' }>();
  const [premiumUpsellOpen, setPremiumUpsellOpen] = useState(false);
  const [adultPinModalOpen, setAdultPinModalOpen] = useState(false);
  const [adultPinInput, setAdultPinInput] = useState('');
  const [adultPinError, setAdultPinError] = useState<string | null>(null);
  const [adultUnlocked, setAdultUnlocked] = useState<boolean>(() => window.sessionStorage.getItem(ADULT_SESSION_KEY) === '1');
  const [playerContent, setPlayerContent] = useState<{
    type: 'movie' | 'tv' | 'anime';
    contentId: number;
    data: PlayerContent;
    savedProgress?: MyListEntry;
  } | null>(null);

  const { authUser, refreshAuthUser } = useAuthUser();
  const { isPremiumUser, premiumExpiresAt } = usePremiumStatus(authUser?.uid);
  const { catalog, loading, error } = useCatalog();
  const movieGenres = useMovieGenres();
  const upcomingNotifications = useReleaseNotices(catalog.series, catalog.animes);
  const category = useCategoryPage(currentCategory, currentGenreId);
  const { searchQuery, searchResults, handleSearch } = useSearch(catalog);

  const libraryStore = useMemo(() => createLibraryStore(authUser?.uid ?? null), [authUser?.uid]);
  const { favorites, history: watchHistory } = useSyncExternalStore(libraryStore.subscribe, libraryStore.getSnapshot);

  useEffect(() => libraryStore.connect(), [libraryStore]);

  useEffect(() => {
    if (!playerContent) void libraryStore.flush();
  }, [libraryStore, playerContent]);

  const shouldRestrictByPlan = Boolean(authUser && !isPremiumUser);

  const isItemPremiumLocked = (
    item: MediaItem,
    mediaType: 'movie' | 'tv' | 'anime',
  ): boolean => shouldRestrictByPlan && !isAllowedForFreeTier(item, mediaType);

  useEffect(() => {
    const onHashChange = () => {
      const nextCategory = parseCategoryFromHash();
      if (nextCategory === 'adulto' && !adultUnlocked) {
        setAdultPinModalOpen(true);
        setAdultPinError('Area protegida. Fale comigo para receber o PIN de 4 digitos.');
        setAdultPinInput('');
        window.location.hash = '';
        return;
      }

      setCurrentCategory(parseCategoryFromHash());
      setCurrentGenreId(parseGenreFromHash());
      setKidsPageOpen(isKidsHash());
      setForgotPasswordOpen(isForgotPasswordHash());
      setSettingsOpen(isSettingsHash());
      setUpdatesOpen(isUpdatesHash());
      setMyListOpen(isMyListHash());
      setDetailsRoute(parseDetailsFromHash());
      setGenresOpen(false);
    };

    window.addEventListener('hashchange', onHashChange);
    return () => {
      window.removeEventListener('hashchange', onHashChange);
    };
  }, [adultUnlocked]);

  const heroItems = useMemo(() => catalog.filmes.slice(0, 5), [catalog.filmes]);
  const firstHero = heroItems[0];
  const firstHeroSrc = firstHero ? getBackdropUrlBySize(firstHero.backdrop_path, 'w1280', 0) : '';
  const firstHeroSrcSet = firstHero
    ? `${getBackdropUrlBySize(firstHero.backdrop_path, 'w500', 0)} 500w, ${getBackdropUrlBySize(firstHero.backdrop_path, 'w780', 0)} 780w, ${getBackdropUrlBySize(firstHero.backdrop_path, 'w1280', 0)} 1280w`
    : '';

  useEffect(() => {
    if (!firstHeroSrc) return;

    const preloadLink = document.createElement('link');
    preloadLink.rel = 'preload';
    preloadLink.as = 'image';
    preloadLink.href = firstHeroSrc;
    preloadLink.setAttribute('data-hero-lcp-preload', 'true');
    preloadLink.setAttribute('imagesrcset', firstHeroSrcSet);
    preloadLink.setAttribute('imagesizes', '100vw');
    document.head.appendChild(preloadLink);

    return () => {
      preloadLink.remove();
    };
  }, [firstHeroSrc, firstHeroSrcSet]);

  const rows = useMemo(
    () => buildHomeRows(catalog, authUser ? watchHistory : []),
    [authUser, catalog, watchHistory],
  );

  const toggleSearchOpen = () => {
    setUpcomingNotificationsOpen(false);
    setSearchOpen((prev) => !prev);
  };

  const toggleUpcomingNotifications = () => {
    setSearchOpen(false);
    setUpcomingNotificationsOpen((prev) => !prev);
  };

  const handleSearchItemSelect = (item: MediaItem) => {
    const resolvedType: 'movie' | 'tv' | 'anime' =
      item.content_type || (item.media_type === 'tv' ? 'tv' : 'movie');

    setSearchOpen(false);
    void playContent(item, resolvedType);
  };

  const toggleFavorite = (id: number) => {
    libraryStore.toggleFavorite(id);
  };

  const removeFromMyList = (entry: MyListEntry) => {
    libraryStore.removeFromHistory(entry.key);
  };

  const openAdultPage = () => {
    setGenresOpen(false);

    if (adultUnlocked) {
      window.location.hash = '#/categoria/adulto';
      return;
    }

    setAdultPinModalOpen(true);
    setAdultPinInput('');
    setAdultPinError(null);
  };

  const closeAdultPinModal = () => {
    setAdultPinModalOpen(false);
    setAdultPinInput('');
    setAdultPinError(null);
  };

  const submitAdultPin = () => {
    if (adultPinInput !== ADULT_PIN) {
      setAdultPinError('PIN incorreto. Entre em contato comigo para receber o acesso.');
      return;
    }

    window.sessionStorage.setItem(ADULT_SESSION_KEY, '1');
    setAdultUnlocked(true);
    closeAdultPinModal();
    window.location.hash = '#/categoria/adulto';
  };

  const openLoginModal = () => {
    setRegisterOpen(false);
    setRegisterContextMessage(null);
    if (!detailsRoute) window.location.hash = '';
    setLoginOpen(true);
  };

  const openForgotPasswordPage = () => {
    setRegisterOpen(false);
    setLoginOpen(false);
    window.location.hash = '#/esqueci-senha';
  };

  const backToLoginFromForgotPassword = () => {
    window.location.hash = '';
    setForgotPasswordOpen(false);
    setLoginOpen(true);
  };

  const openRegisterModal = (message?: string) => {
    setLoginOpen(false);
    setRegisterContextMessage(message ?? null);
    setRegisterOpen(true);
  };

  const closeRegisterModal = () => {
    setRegisterOpen(false);
    setRegisterContextMessage(null);
  };

  const onAuthSuccess = () => {
    closeRegisterModal();
    setLoginOpen(false);
  };

  const openMediaDetails = (item: MediaItem, type: 'movie' | 'tv' | 'anime') => {
    detailsOrigin.current = window.location.hash;
    setDetailsInitialItem({ item, type });
    window.location.hash = `#/info/${type}/${item.id}`;
    window.scrollTo({ top: 0 });
  };

  const playContent = async (item: MediaItem, mediaType: 'movie' | 'tv' | 'anime') => {
    if (!authUser) {
      openRegisterModal('Voce precisa criar uma conta para assistir aos filmes e series.');
      return;
    }

    if (isItemPremiumLocked(item, mediaType)) {
      setPremiumUpsellOpen(true);
      return;
    }

    const playerData = await loadPlayerData(item, mediaType);

    setPlayerContent({
      type: mediaType,
      contentId: item.id,
      data: { ...playerData, content_type: mediaType },
      savedProgress: libraryStore.getSnapshot().history.find((entry) => entry.key === `${mediaType}:${item.id}`),
    });
  };

  const handlePlayerProgressChange = useCallback((progress: PlayerProgress) => {
    libraryStore.saveProgress(
      `${progress.type}:${progress.contentId}`,
      (previous) => buildProgressEntry(progress, previous),
    );
  }, [libraryStore]);

  const handleLogout = async () => {
    try {
      await logout();
    } catch (err) {
      console.error('Falha ao sair da conta', err);
    }
  };

  const userFirstName = authUser
    ? (authUser.displayName || authUser.email || 'Usuario').split(' ')[0]
    : undefined;

  // Renderizar player se aberto
  if (playerContent) {
    return (
      <PlayerPage
        key={`${playerContent.type}:${playerContent.contentId}`}
        type={playerContent.type}
        contentId={playerContent.contentId}
        content={playerContent.data}
        savedProgress={playerContent.savedProgress}
        onBack={() => setPlayerContent(null)}
        currentUserName={userFirstName}
        currentUserPhotoURL={authUser?.photoURL}
        onOpenSettings={openSettingsPage}
        onLogout={handleLogout}
        onProgressChange={handlePlayerProgressChange}
      />
    );
  }

  const registerModal = (
    <RegisterModal
      open={registerOpen}
      contextMessage={registerContextMessage}
      onClose={closeRegisterModal}
      onLogin={openLoginModal}
      onSuccess={onAuthSuccess}
    />
  );

  const loginModal = (
    <LoginModal
      open={loginOpen}
      onClose={() => setLoginOpen(false)}
      onRegister={() => openRegisterModal()}
      onForgotPassword={openForgotPasswordPage}
      onSuccess={onAuthSuccess}
    />
  );

  const premiumUpsellModal = premiumUpsellOpen && (
    <PremiumUpsellModal
      message={PREMIUM_UPSELL_MESSAGE}
      onClose={() => setPremiumUpsellOpen(false)}
      onSubscribe={openPremiumCheckoutPage}
    />
  );

  if (detailsRoute) {
    const initialItem = detailsInitialItem?.item.id === detailsRoute.id
      && detailsInitialItem.type === detailsRoute.type
      ? detailsInitialItem.item
      : undefined;
    return (
      <>
        <MediaDetailsPage
          key={`${detailsRoute.type}:${detailsRoute.id}`}
          id={detailsRoute.id}
          type={detailsRoute.type}
          initialItem={initialItem}
          isFavorite={favorites.includes(detailsRoute.id)}
          onBack={() => { window.location.hash = detailsOrigin.current; }}
          onPlay={playContent}
          onToggleFavorite={toggleFavorite}
        />
        {registerModal}
        {loginModal}
        {premiumUpsellModal}
      </>
    );
  }

  if (currentCategory || currentGenreId) {
    const pageConfig = currentCategory ? CATEGORY_MAP[currentCategory] : null;
    const currentGenreName = currentGenreId
      ? movieGenres.find((genre) => genre.id === currentGenreId)?.name ?? `Genero ${currentGenreId}`
      : null;
    return (
      <>
        <CategoryPageView
          title={pageConfig?.title ?? `Filmes de ${currentGenreName}`}
          items={category.items}
          favorites={favorites}
          loading={category.loading}
          error={category.error}
          currentPage={category.page}
          totalPages={category.totalPages}
          onBack={goHome}
          onPageChange={category.goToPage}
          onToggleFavorite={toggleFavorite}
          onPlayItem={playContent}
          searchOpen={searchOpen}
          searchQuery={searchQuery}
          searchResults={searchResults}
          onSearchToggle={toggleSearchOpen}
          onSearchChange={handleSearch}
          onSelectSearchItem={handleSearchItemSelect}
          currentUserName={userFirstName}
          currentUserPhotoURL={authUser?.photoURL}
          onOpenSettings={openSettingsPage}
          onLogout={handleLogout}
          isItemLocked={isItemPremiumLocked}
        />
        {premiumUpsellModal}
      </>
    );
  }

  if (myListOpen) {
    return (
      <>
        <MyListPage
          entries={watchHistory}
          loggedIn={Boolean(authUser)}
          onBack={goHome}
          onLogin={openLoginModal}
          onPlayItem={playContent}
          onRemove={removeFromMyList}
          currentUserName={authUser ? userFirstName : undefined}
          currentUserPhotoURL={authUser?.photoURL}
          onOpenSettings={openSettingsPage}
          onLogout={handleLogout}
          isItemLocked={isItemPremiumLocked}
        />
        {loginModal}
      </>
    );
  }

  if (kidsPageOpen) {
    const safeCartoons = prioritizeKidsItems(catalog.animes.filter(isKidsSafeItem));
    const safeFamily = prioritizeKidsItems(catalog.familia.filter(isKidsSafeItem));

    return (
      <>
        <KidsPageView
          cartoons={safeCartoons}
          family={safeFamily}
          favorites={favorites}
          onBack={goHome}
          onToggleFavorite={toggleFavorite}
          onPlayItem={playContent}
          currentUserName={userFirstName}
          currentUserPhotoURL={authUser?.photoURL}
          onOpenSettings={openSettingsPage}
          onLogout={handleLogout}
          isItemLocked={isItemPremiumLocked}
        />
        {premiumUpsellModal}
      </>
    );
  }

  if (settingsOpen && authUser) {
    return (
      <AccountSettingsPage
        user={authUser}
        isPremium={isPremiumUser}
        premiumExpiresAt={premiumExpiresAt}
        onBack={goHome}
        onUserUpdated={refreshAuthUser}
        onLogout={handleLogout}
      />
    );
  }

  if (forgotPasswordOpen) {
    return <ForgotPasswordPage onBackToLogin={backToLoginFromForgotPassword} />;
  }

  const header = (
    <>
      <TopNav
        updatesActive={updatesOpen}
        authUser={authUser}
        userName={userFirstName}
        genresOpen={genresOpen}
        onToggleGenres={() => setGenresOpen((prev) => !prev)}
        notices={upcomingNotifications}
        noticesOpen={upcomingNotificationsOpen}
        onToggleNotices={toggleUpcomingNotifications}
        onCloseNotices={() => setUpcomingNotificationsOpen(false)}
        searchOpen={searchOpen}
        searchQuery={searchQuery}
        searchResults={searchResults}
        onSearchToggle={toggleSearchOpen}
        onSearchChange={handleSearch}
        onSelectSearchItem={handleSearchItemSelect}
        onLogin={openLoginModal}
        onRegister={() => openRegisterModal()}
        onLogout={handleLogout}
      />

      <GenresOverlay
        open={genresOpen}
        genres={movieGenres}
        onClose={() => setGenresOpen(false)}
        onSelectGenre={openGenrePage}
        onOpenAdultArea={openAdultPage}
      />

      {adultPinModalOpen && (
        <AdultPinModal
          pin={adultPinInput}
          error={adultPinError}
          onPinChange={setAdultPinInput}
          onClose={closeAdultPinModal}
          onSubmit={submitAdultPin}
        />
      )}
    </>
  );

  if (updatesOpen) {
    return (
      <div className="app-shell updates-page-shell">
        {header}
        <UpdatesPage />
        {registerModal}
        {loginModal}
      </div>
    );
  }

  return (
    <HomePage
      heroChildren={(
        <>
          {header}
          {registerModal}
          {loginModal}
          {premiumUpsellModal}
        </>
      )}
      footer={(
        <SiteFooter
          movies={catalog.filmes}
          genres={movieGenres}
          onPlayMovie={(item) => void playContent(item, 'movie')}
          onAccount={authUser ? openSettingsPage : openLoginModal}
        />
      )}
      heroItems={heroItems}
      heroIndex={heroIndex < heroItems.length ? heroIndex : 0}
      onSelectHero={setHeroIndex}
      catalog={catalog}
      rows={rows}
      loading={loading}
      error={error}
      genres={movieGenres}
      favorites={favorites}
      onToggleFavorite={toggleFavorite}
      onPlayItem={playContent}
      onMoreInfo={openMediaDetails}
      isItemLocked={isItemPremiumLocked}
    />
  );
}

export default App;
