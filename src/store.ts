import { create } from 'zustand';

interface Credentials {
  appId: string;
  appSecret: string;
  redirectUri: string;
  siteId: string;
  dbPath: string;
  dbUser: string;
  dbPassword: string;
}

interface Tokens {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
  obtained_at: number;
}

interface StoreState {
  creds: Credentials;
  tokens: Tokens | null;
  setCredentials: (creds: Credentials) => void;
  setTokens: (tokens: Tokens) => void;
}

export const useStore = create<StoreState>((set) => ({
  creds: {
    appId: '',
    appSecret: '',
    redirectUri: '',
    siteId: 'MLB',
    dbPath: '',
    dbUser: 'SYSDBA',
    dbPassword: 'masterkey',
  },
  tokens: null,
  setCredentials: (creds) =>
    set((state) => ({
      creds: { ...state.creds, ...creds },
    })),
  setTokens: (tokens) => set({ tokens }),
}));
