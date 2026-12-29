import { arrayRemove, arrayUnion, doc, FieldPath, onSnapshot, updateDoc } from 'firebase/firestore';
import type { MyListEntry } from '../components/MyListPage';
import { db } from './firebase';

const FAVORITES_KEY = 'tiotv_favorites';
const HISTORY_KEY = 'tiotv_watch_history_v1';
const MIGRATED_KEY = 'tiotv_cloud_migrated';
const MAX_HISTORY = 50;
// O player avisa o progresso a cada 5s; agrupa os envios para economizar escritas no Firestore.
const SYNC_DELAY_MS = 30 * 1000;

export type Library = {
  favorites: number[];
  history: MyListEntry[];
};

const readList = (key: string): unknown[] => {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const isEntry = (value: unknown): value is MyListEntry => {
  const entry = value as Partial<MyListEntry> | null;
  return Boolean(
    entry &&
    typeof entry.key === 'string' &&
    typeof entry.contentId === 'number' &&
    typeof entry.type === 'string' &&
    typeof entry.updatedAt === 'string' &&
    typeof entry.item === 'object',
  );
};

const newestFirst = (entries: MyListEntry[]): MyListEntry[] =>
  [...entries].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

/** Favoritos e historico de uma conta: cache local + documento Users/{uid} no Firestore. */
export function createLibraryStore(uid: string | null) {
  const favoritesKey = uid ? `${FAVORITES_KEY}:${uid}` : FAVORITES_KEY;
  const historyKey = `${HISTORY_KEY}:${uid}`;

  let library: Library = {
    favorites: readList(favoritesKey).filter((id): id is number => typeof id === 'number'),
    history: uid ? readList(historyKey).filter(isEntry) : [],
  };
  let cloud: Library | null = null;
  let timer: number | undefined;
  const pendingFavorites = new Map<number, boolean>();
  const pendingHistory = new Map<string, MyListEntry | null>();
  const listeners = new Set<() => void>();

  // O que esta na nuvem, com as alteracoes ainda nao enviadas por cima.
  const render = () => {
    const base = cloud ?? library;

    const favorites = new Set(base.favorites);
    pendingFavorites.forEach((saved, id) => (saved ? favorites.add(id) : favorites.delete(id)));

    const history = new Map(base.history.map((entry) => [entry.key, entry]));
    pendingHistory.forEach((entry, key) => {
      const current = history.get(key);
      if (!entry) history.delete(key);
      else if (!current || entry.updatedAt >= current.updatedAt) history.set(key, entry);
    });

    const next = { favorites: [...favorites], history: newestFirst([...history.values()]).slice(0, MAX_HISTORY) };
    if (JSON.stringify(next) === JSON.stringify(library)) return;

    library = next;
    localStorage.setItem(favoritesKey, JSON.stringify(library.favorites));
    if (uid) localStorage.setItem(historyKey, JSON.stringify(library.history));
    listeners.forEach((listener) => listener());
  };

  const flush = (): Promise<boolean> => {
    window.clearTimeout(timer);
    timer = undefined;
    // So envia depois de conhecer a nuvem, para nao criar o perfil antes do cadastro.
    if (!uid || !cloud) return Promise.resolve(false);

    const userRef = doc(db, 'Users', uid);
    const favorites = [...pendingFavorites];
    const history = [...pendingHistory];
    pendingFavorites.clear();
    pendingHistory.clear();

    const writes: Promise<void>[] = [];
    const added = favorites.filter(([, saved]) => saved).map(([id]) => id);
    const removed = favorites.filter(([, saved]) => !saved).map(([id]) => id);
    if (added.length) writes.push(updateDoc(userRef, { favorites: arrayUnion(...added) }));
    if (removed.length) writes.push(updateDoc(userRef, { favorites: arrayRemove(...removed) }));

    // Cada titulo e um campo proprio, entao um PC nao apaga o que outro gravou.
    const fields = history.map(([key, entry]): [string, unknown] => [
      key,
      // JSON remove os campos undefined, que o Firestore rejeita.
      entry ? JSON.parse(JSON.stringify(entry)) : null,
    ]);
    if (fields.length) {
      const [[firstKey, firstValue], ...rest] = fields;
      writes.push(updateDoc(
        userRef,
        new FieldPath('watchHistory', firstKey),
        firstValue,
        ...rest.flatMap(([key, value]) => [new FieldPath('watchHistory', key), value]),
      ));
    }

    return Promise.all(writes).then(
      () => true,
      (err) => {
        console.error('Falha ao sincronizar a Minha lista com a conta', err);
        favorites.forEach(([id, saved]) => { if (!pendingFavorites.has(id)) pendingFavorites.set(id, saved); });
        history.forEach(([key, entry]) => { if (!pendingHistory.has(key)) pendingHistory.set(key, entry); });
        render();
        return false;
      },
    );
  };

  // Envia uma unica vez o que ja estava salvo somente neste navegador.
  const migrate = (remote: Library) => {
    const migratedKey = `${MIGRATED_KEY}:${uid}`;
    if (localStorage.getItem(migratedKey)) return;

    readList(FAVORITES_KEY).concat(library.favorites).forEach((id) => {
      if (typeof id === 'number' && !remote.favorites.includes(id) && !pendingFavorites.has(id)) {
        pendingFavorites.set(id, true);
      }
    });
    library.history.forEach((entry) => {
      const saved = remote.history.find((current) => current.key === entry.key);
      if ((!saved || saved.updatedAt < entry.updatedAt) && !pendingHistory.has(entry.key)) {
        pendingHistory.set(entry.key, entry);
      }
    });

    render();
    void flush().then((ok) => {
      if (!ok) return;
      localStorage.setItem(migratedKey, '1');
      // Os favoritos sem conta passam a ser desta conta.
      localStorage.removeItem(FAVORITES_KEY);
    });
  };

  return {
    getSnapshot: (): Library => library,

    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },

    connect: () => {
      if (!uid) return () => {};

      const unsubscribe = onSnapshot(
        doc(db, 'Users', uid),
        { includeMetadataChanges: true },
        (snapshot) => {
          if (!snapshot.exists() || (!cloud && snapshot.metadata.fromCache)) return;

          const data = snapshot.data() as { favorites?: unknown; watchHistory?: Record<string, unknown> };
          const first = !cloud;
          cloud = {
            favorites: Array.isArray(data.favorites) ? data.favorites.filter((id) => typeof id === 'number') : [],
            history: newestFirst(Object.values(data.watchHistory ?? {}).filter(isEntry)),
          };

          if (first) {
            migrate(cloud);
            void flush();
          }
          render();
        },
        (err) => console.error('Falha ao carregar a Minha lista da conta', err),
      );

      const onHide = () => { void flush(); };
      window.addEventListener('pagehide', onHide);
      document.addEventListener('visibilitychange', onHide);

      return () => {
        window.removeEventListener('pagehide', onHide);
        document.removeEventListener('visibilitychange', onHide);
        unsubscribe();
        window.clearTimeout(timer);
        cloud = null;
      };
    },

    flush,

    toggleFavorite: (id: number) => {
      const saved = !library.favorites.includes(id);
      if (uid) {
        pendingFavorites.set(id, saved);
        render();
        void flush();
        return;
      }

      library = {
        ...library,
        favorites: saved ? [...library.favorites, id] : library.favorites.filter((current) => current !== id),
      };
      localStorage.setItem(favoritesKey, JSON.stringify(library.favorites));
      listeners.forEach((listener) => listener());
    },

    saveProgress: (key: string, build: (previous?: MyListEntry) => MyListEntry) => {
      if (!uid) return;

      const previous = library.history.find((entry) => entry.key === key);
      const next = build(previous);
      const changedEpisode = !previous
        || previous.season !== next.season
        || previous.episode !== next.episode
        || previous.completed !== next.completed;

      pendingHistory.set(key, next);
      // Titulo novo pode empurrar o mais antigo para fora do limite.
      if (!previous && library.history.length >= MAX_HISTORY) {
        pendingHistory.set(library.history[library.history.length - 1].key, null);
      }
      render();

      if (changedEpisode) void flush();
      else timer ??= window.setTimeout(() => { void flush(); }, SYNC_DELAY_MS);
    },

    removeFromHistory: (key: string) => {
      if (!uid) return;
      pendingHistory.set(key, null);
      render();
      void flush();
    },
  };
}
