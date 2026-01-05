declare global {
  interface Window {
    meliAPI: {
      setCredentials: (creds: any) => Promise<any>;
      saveConfig: (config: any) => Promise<any>;
      getConfig: () => Promise<any>;
      authUrl: () => Promise<{ url: string }>;
      authExchange: (code: string) => Promise<any>;
      createItem: (body: any) => Promise<any>;
      updateItem: (itemId: string, body: any) => Promise<any>;
      getOrders: (filters: any) => Promise<any[]>;
      getFulfillmentStock: (input: any) => Promise<any[]>;
      searchItems: (q: string, siteId: string) => Promise<any[]>;
      itemPrices: (itemId: string) => Promise<any>;
      searchLocalProduct: (term: string) => Promise<any[]>;
      pickImages: () => Promise<string[]>;
      uploadImage: (filePath: string) => Promise<any>;
    };
  }
}
export {};

declare module '*.svg' {
  const src: string;
  export default src;
}

declare module 'node-firebird' {
  export interface DatabaseError extends Error {}
  export interface Database {
    query(sql: string, params: any[], cb: (err: DatabaseError | null, result: any[]) => void): void;
    detach(): void;
  }
  export interface Pool {
    get(cb: (err: DatabaseError | null, db: Database) => void): void;
  }
  export interface PoolOptions {
    database: string;
    user?: string;
    password?: string;
    role?: string;
    pageSize?: number;
    lowercase_keys?: boolean;
    charset?: string;
  }
  export function pool(size: number, options: PoolOptions): Pool;
  const firebird: { pool: typeof pool };
  export default firebird;
}
