import { useEffect, useState } from 'react';
import { authenticatedWebRequest } from '@/lib/auth/webSession';

import {
  type ProfileReadinessStatus,
  startProfileReadinessPolling,
} from './profileReadinessPolling';

type Status = 'checking' | ProfileReadinessStatus;

export function useProfileReadiness(signedIn: boolean, revision: number) {
  const [result, setResult] = useState<{ revision: number; status: Status }>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!signedIn) return;
    return startProfileReadinessPolling(
      (signal) =>
        authenticatedWebRequest<{ ready: boolean }>('/api/members/v1/me/profile-readiness', {
          signal,
        }),
      (status) => setResult({ revision, status }),
    );
  }, [signedIn, revision, attempt]);

  return {
    status: result?.revision === revision ? result.status : 'checking',
    retry: () => {
      setResult({ revision, status: 'checking' });
      setAttempt((value) => value + 1);
    },
  };
}
