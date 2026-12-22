import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { apiFetch } from "@/lib/api";
import type { Catalog, UserListItem } from "@/lib/types";

type CatalogContextValue = {
  catalog: Catalog | null;
  user: UserListItem | null;
  loading: boolean;
  error: string | null;
  refresh: (options?: { passive?: boolean }) => Promise<void>;
};

const CatalogContext = createContext<CatalogContextValue | null>(null);

export function CatalogProvider({ children }: { children: ReactNode }) {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [user, setUser] = useState<UserListItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async (options?: { passive?: boolean }) => {
    try {
      const response = await apiFetch(options?.passive ? "/api/catalog?passive=1" : "/api/catalog");
      if (!response.ok) {
        throw new Error(`Failed to load data (${response.status})`);
      }
      const data = (await response.json()) as { catalog: Catalog; user: UserListItem | null };
      setCatalog(data.catalog);
      setUser(data.user);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to connect to API server");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return (
    <CatalogContext.Provider value={{ catalog, user, loading, error, refresh }}>
      {children}
    </CatalogContext.Provider>
  );
}

export function useCatalog(): CatalogContextValue {
  const ctx = useContext(CatalogContext);
  if (!ctx) throw new Error("useCatalog must be used inside CatalogProvider");
  return ctx;
}
