import * as SecureStore from 'expo-secure-store';

const REFRESH_TOKEN_KEY = 'careely.refreshToken';
let pending: Promise<unknown> = Promise.resolve();

function enqueue<T>(operation: () => Promise<T>): Promise<T> {
  const result = pending.then(operation);
  pending = result.catch(() => undefined);
  return result;
}

export const tokenStorage = {
  getRefreshToken: () => enqueue(() => SecureStore.getItemAsync(REFRESH_TOKEN_KEY)),
  setRefreshToken: (token: string) =>
    enqueue(() => SecureStore.setItemAsync(REFRESH_TOKEN_KEY, token)),
  deleteRefreshToken: () => enqueue(() => SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY)),
};
