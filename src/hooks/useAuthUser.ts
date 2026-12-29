import { useEffect, useState } from 'react';
import { getCurrentAuthUser, startAuthSessionTracking, subscribeToAuth, type AuthUser } from '../services/auth';

export function useAuthUser() {
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const uid = authUser?.uid;

  useEffect(() => subscribeToAuth(setAuthUser), []);

  useEffect(() => {
    if (!uid) return;
    return startAuthSessionTracking();
  }, [uid]);

  const refreshAuthUser = () => {
    setAuthUser(getCurrentAuthUser());
  };

  return { authUser, refreshAuthUser };
}
