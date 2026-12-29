// @vitest-environment jsdom
import { signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getAuthErrorMessage, loginWithEmail } from './auth';

const cloud = vi.hoisted(() => ({
  activeSessions: {} as Record<string, number>,
  error: null as null | { code: string },
}));

vi.mock('./firebase', () => ({ auth: {}, db: {} }));

vi.mock('firebase/auth', () => ({
  signInWithEmailAndPassword: vi.fn(),
  signOut: vi.fn(),
}));

vi.mock('firebase/firestore', () => ({
  doc: vi.fn(),
  getDoc: vi.fn(async () => ({ exists: () => true })),
  setDoc: vi.fn(),
  serverTimestamp: vi.fn(),
  runTransaction: vi.fn(async (_db, run) => {
    if (cloud.error) throw cloud.error;
    await run({
      get: async () => ({ data: () => ({ activeSessions: cloud.activeSessions }) }),
      set: (_ref: unknown, data: { activeSessions: Record<string, number> }) => {
        cloud.activeSessions = data.activeSessions;
      },
    });
  }),
}));

const login = () => loginWithEmail('ana@exemplo.com', 'senha123');

describe('login', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(signInWithEmailAndPassword).mockResolvedValue({
      user: { uid: 'u1', email: 'ana@exemplo.com', displayName: 'Ana', photoURL: null },
    } as never);
    localStorage.setItem('tiotv_device_session_id', 'este-pc');
    document.cookie = 'tiotv_auth_session=; Max-Age=0; Path=/';
    cloud.activeSessions = {};
    cloud.error = null;
  });

  it('entra e registra este aparelho', async () => {
    await expect(login()).resolves.toMatchObject({ uid: 'u1' });
    expect(Object.keys(cloud.activeSessions)).toEqual(['este-pc']);
    expect(document.cookie).toContain('tiotv_auth_session=');
  });

  it('bloqueia o terceiro aparelho e desfaz o login', async () => {
    cloud.activeSessions = { pc: Date.now(), celular: Date.now() };

    const error = await login().catch((err: unknown) => err);

    expect(getAuthErrorMessage(error)).toContain('Desconecte de outros dispositivos');
    expect(signOut).toHaveBeenCalled();
    expect(document.cookie).not.toContain('tiotv_auth_session=');
  });

  it('nao conta sessoes vencidas no limite', async () => {
    const old = Date.now() - 25 * 60 * 60 * 1000;
    cloud.activeSessions = { pc: old, celular: old };

    await expect(login()).resolves.toMatchObject({ uid: 'u1' });
    expect(Object.keys(cloud.activeSessions)).toEqual(['este-pc']);
  });

  it('segue com o login se o Firestore negar o registro da sessao', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    cloud.error = { code: 'permission-denied' };

    await expect(login()).resolves.toMatchObject({ uid: 'u1' });
    expect(signOut).not.toHaveBeenCalled();
  });
});
