import { useEffect, useState } from 'react';
import { authenticatedAppRequest } from '@/lib/auth/appSession';

type Status = 'checking' | 'pending' | 'ready' | 'error';

export function useProfileReadiness(signedIn: boolean, revision: number) {
  const [result, setResult] = useState<{ revision: number; status: Status }>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!signedIn) return;
    const request = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;

    async function check() {
      try {
        const { ready } = await authenticatedAppRequest<{ ready: boolean }>(
          '/api/members/me/profile-readiness',
          { signal: request.signal },
        );
        if (request.signal.aborted) return;
        setResult({ revision, status: ready ? 'ready' : 'pending' });
        if (!ready) timer = setTimeout(() => void check(), 2000);
      } catch {
        if (!request.signal.aborted) setResult({ revision, status: 'error' });
      }
    }

    void check();
    return () => {
      request.abort();
      clearTimeout(timer);
    };
  }, [signedIn, revision, attempt]);

  return {
    status: result?.revision === revision ? result.status : 'checking',
    retry: () => {
      setResult({ revision, status: 'checking' });
      setAttempt((value) => value + 1);
    },
  };
}
