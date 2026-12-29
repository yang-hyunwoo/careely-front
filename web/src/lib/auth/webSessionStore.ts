'use client';

import { create } from 'zustand';

type WebSessionState = {
  accessToken: string | null;
  revision: number;
  expired: boolean;
  restoring: boolean;
  restoreError: string | null;
};

export const useWebSession = create<WebSessionState>(() => ({
  accessToken: null,
  revision: 0,
  expired: false,
  restoring: true,
  restoreError: null,
}));
