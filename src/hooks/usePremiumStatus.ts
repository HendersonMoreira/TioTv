import { useEffect, useState } from 'react';
import { doc, onSnapshot, updateDoc, Timestamp } from 'firebase/firestore';
import { db } from '../services/firebase';

const PREMIUM_TRIAL_DAYS = 3;

export function usePremiumStatus(uid: string | undefined) {
  // Guarda o dono do status para nunca mostrar o plano de outra conta.
  const [status, setStatus] = useState<{ uid: string; expiresAt: Date | null } | null>(null);

  useEffect(() => {
    if (!uid) return;

    const userRef = doc(db, 'Users', uid);
    const unsubscribeProfile = onSnapshot(
      userRef,
      (snapshot) => {
        const data = snapshot.data() as {
          isPremium?: boolean;
          isPremiumPlus?: boolean;
          premiumExpiresAt?: Timestamp | null;
          premiumActivatedAt?: Timestamp | null;
          premiumTrialEligible?: boolean;
          premiumTrialUsed?: boolean;
          premiumTrialStartedAt?: Timestamp | null;
          premiumTrialEndsAt?: Timestamp | null;
        } | undefined;

        const rawPremium = Boolean(data?.isPremium);
        const rawPremiumPlus = Boolean(data?.isPremiumPlus);
        const isTrialEligible = Boolean(data?.premiumTrialEligible);
        const hasUsedTrial = Boolean(data?.premiumTrialUsed);

        if (snapshot.exists() && isTrialEligible && !rawPremium && !hasUsedTrial) {
          const now = new Date();
          const trialEndsAt = new Date(now.getTime() + PREMIUM_TRIAL_DAYS * 24 * 60 * 60 * 1000);

          updateDoc(userRef, {
            isPremium: true,
            isPremiumPlus: false,
            premiumActivatedAt: Timestamp.fromDate(now),
            premiumExpiresAt: Timestamp.fromDate(trialEndsAt),
            premiumTrialUsed: true,
            premiumTrialStartedAt: Timestamp.fromDate(now),
            premiumTrialEndsAt: Timestamp.fromDate(trialEndsAt),
          }).catch((err) => {
            console.error('Falha ao ativar teste premium de 3 dias', err);
          });

          return;
        }

        if (snapshot.exists() && data?.isPremiumPlus === undefined) {
          updateDoc(userRef, {
            isPremiumPlus: false,
          }).catch((err) => {
            console.error('Falha ao definir padrao de premium plus', err);
          });
        }

        // Determinar data de expiracao
        let expiresAt: Date | null = null;

        if (rawPremium) {
          if (data?.premiumExpiresAt) {
            // Ja tem data de expiracao salva
            expiresAt = data.premiumExpiresAt.toDate();
          } else {
            // Premium sem data — define agora como ativado hoje + 30 dias
            const now = new Date();
            expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
            updateDoc(userRef, {
              premiumActivatedAt: Timestamp.fromDate(now),
              premiumExpiresAt: Timestamp.fromDate(expiresAt),
            }).catch((err) => {
              console.error('Falha ao salvar data de expiracao do premium', err);
            });
          }

          // Verificar se ja expirou
          if (expiresAt <= new Date()) {
            setStatus(null);
            updateDoc(userRef, {
              isPremium: false,
              isPremiumPlus: false,
              premiumExpiresAt: null,
            }).catch((err) => {
              console.error('Falha ao expirar premium', err);
            });
            return;
          }
        }

        // Premium Plus segue a mesma validade do Premium.
        if (!rawPremium && rawPremiumPlus) {
          updateDoc(userRef, {
            isPremiumPlus: false,
          }).catch((err) => {
            console.error('Falha ao sincronizar premium plus com premium', err);
          });
        }

        setStatus(rawPremium ? { uid, expiresAt } : null);
      },
      () => {
        setStatus(null);
      },
    );

    return () => {
      unsubscribeProfile();
    };
  }, [uid]);

  const isPremiumUser = Boolean(uid) && status?.uid === uid;
  return { isPremiumUser, premiumExpiresAt: isPremiumUser ? status?.expiresAt ?? null : null };
}
