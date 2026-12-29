import { create } from 'zustand';

type AppSessionState = {
  accessToken: string | null;
  revision: number;
  restoring: boolean;
  restoreError: string | null;
};

export const useAppSession = create<AppSessionState>(() => ({
  accessToken: null,
  revision: 0,
  restoring: true,
  restoreError: null,
}));
