export type ProfileReadinessStatus = 'pending' | 'ready' | 'error' | 'timeout';

const POLL_INTERVAL_MS = 2000;
const POLL_TIMEOUT_MS = 30_000;

export function startProfileReadinessPolling(
  load: (signal: AbortSignal) => Promise<{ ready: boolean }>,
  onStatus: (status: ProfileReadinessStatus) => void,
): () => void {
  const request = new AbortController();
  let nextCheck: ReturnType<typeof setTimeout> | undefined;
  const deadline = setTimeout(() => {
    stop();
    onStatus('timeout');
  }, POLL_TIMEOUT_MS);

  function stop() {
    clearTimeout(deadline);
    clearTimeout(nextCheck);
    request.abort();
  }

  async function check() {
    try {
      const { ready } = await load(request.signal);
      if (request.signal.aborted) return;
      if (ready) {
        stop();
        onStatus('ready');
      } else {
        onStatus('pending');
        nextCheck = setTimeout(() => void check(), POLL_INTERVAL_MS);
      }
    } catch {
      if (!request.signal.aborted) {
        stop();
        onStatus('error');
      }
    }
  }

  void check();
  return stop;
}
