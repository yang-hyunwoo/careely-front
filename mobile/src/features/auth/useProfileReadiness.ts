import { useEffect, useState } from 'react';
import { authenticatedAppRequest } from '@/lib/auth/appSession';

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
        authenticatedAppRequest<{ ready: boolean }>('/api/members/v1/me/profile-readiness', {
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
