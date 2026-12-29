// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { MyListEntry } from '../components/MyListPage';
import { createLibraryStore } from './library';

type CloudDoc = { favorites: number[]; watchHistory: Record<string, unknown> };
type ArrayChange = { union?: number[]; remove?: number[] };

const cloud = vi.hoisted(() => ({
  data: { favorites: [], watchHistory: {} } as CloudDoc,
  listeners: new Set<(snapshot: unknown) => void>(),
  writes: 0,
}));

const snapshot = vi.hoisted(() => () => ({
  exists: () => true,
  metadata: { fromCache: false },
  data: () => structuredClone(cloud.data),
}));

vi.mock('./firebase', () => ({ db: {} }));

vi.mock('firebase/firestore', () => ({
  doc: vi.fn(),
  FieldPath: class {
    key: string;
    constructor(_field: string, key: string) {
      this.key = key;
    }
  },
  arrayUnion: (...ids: number[]) => ({ union: ids }),
  arrayRemove: (...ids: number[]) => ({ remove: ids }),
  onSnapshot: (_ref: unknown, _options: unknown, next: (value: unknown) => void) => {
    cloud.listeners.add(next);
    next(snapshot());
    return () => cloud.listeners.delete(next);
  },
  updateDoc: async (_ref: unknown, ...args: unknown[]) => {
    cloud.writes += 1;
    if (args.length === 1) {
      const { union = [], remove = [] } = (args[0] as { favorites: ArrayChange }).favorites;
      cloud.data.favorites = [...new Set([...cloud.data.favorites, ...union])].filter((id) => !remove.includes(id));
    } else {
      for (let i = 0; i < args.length; i += 2) {
        cloud.data.watchHistory[(args[i] as { key: string }).key] = args[i + 1];
      }
    }
    cloud.listeners.forEach((listener) => listener(snapshot()));
  },
}));

const entry = (key: string, extra: Partial<MyListEntry> = {}): MyListEntry => ({
  key,
  contentId: 1,
  type: 'movie',
  updatedAt: new Date().toISOString(),
  item: { id: 1 } as MyListEntry['item'],
  ...extra,
} as MyListEntry);

// Cada PC tem o proprio localStorage; a nuvem e compartilhada.
const openOnNewComputer = () => {
  localStorage.clear();
  const store = createLibraryStore('u1');
  store.connect();
  return store;
};

const keys = (store: ReturnType<typeof createLibraryStore>) =>
  store.getSnapshot().history.map((item) => item.key);

describe('Minha lista', () => {
  beforeEach(() => {
    localStorage.clear();
    cloud.data = { favorites: [], watchHistory: {} };
    cloud.listeners.clear();
    cloud.writes = 0;
  });

  it('leva favoritos e historico para outro PC', () => {
    const first = openOnNewComputer();
    first.toggleFavorite(10);
    first.saveProgress('movie:1', () => entry('movie:1'));

    const second = openOnNewComputer();

    expect(second.getSnapshot().favorites).toEqual([10]);
    expect(keys(second)).toEqual(['movie:1']);
  });

  it('envia para a conta o que estava salvo so no navegador', () => {
    localStorage.setItem('tiotv_favorites', '[7]');
    localStorage.setItem('tiotv_watch_history_v1:u1', JSON.stringify([entry('movie:2')]));

    createLibraryStore('u1').connect();

    expect(cloud.data.favorites).toEqual([7]);
    expect(Object.keys(cloud.data.watchHistory)).toEqual(['movie:2']);
  });

  it('remove nos outros PCs tambem', () => {
    const first = openOnNewComputer();
    first.toggleFavorite(10);
    first.saveProgress('movie:1', () => entry('movie:1'));

    first.toggleFavorite(10);
    first.removeFromHistory('movie:1');
    const second = openOnNewComputer();

    expect(second.getSnapshot().favorites).toEqual([]);
    expect(keys(second)).toEqual([]);
  });

  it('agrupa as atualizacoes de progresso do mesmo titulo', async () => {
    const store = openOnNewComputer();
    store.saveProgress('movie:1', () => entry('movie:1'));
    const writes = cloud.writes;

    store.saveProgress('movie:1', () => entry('movie:1'));
    expect(cloud.writes).toBe(writes);

    await store.flush();
    expect(cloud.writes).toBe(writes + 1);
  });
});
