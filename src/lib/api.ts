const RAW_API_BASE = (import.meta.env.VITE_API_URL ?? "").trim();

export const API_BASE_URL = RAW_API_BASE.replace(/\/+$/, "");

const CSRF_COOKIE = "meridian_csrf";

export function apiUrl(path: string): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return API_BASE_URL ? `${API_BASE_URL}${normalized}` : normalized;
}

function readCookie(name: string): string {
  if (typeof document === "undefined") return "";
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${escaped}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : "";
}

async function ensureCsrfToken(): Promise<string> {
  const existing = readCookie(CSRF_COOKIE);
  if (existing) return existing;
  try {
    const res = await fetch(apiUrl("/api/csrf"), { credentials: "include" });
    if (!res.ok) return "";
    const data = (await res.json()) as { csrfToken?: string };
    return data.csrfToken ?? readCookie(CSRF_COOKIE);
  } catch {
    return "";
  }
}

export async function apiFetch(path: string, init?: RequestInit): Promise<Response> {
  const method = (init?.method ?? "GET").toUpperCase();
  const isMutating = !["GET", "HEAD", "OPTIONS"].includes(method);
  const headers = new Headers(init?.headers);

  if (isMutating && !path.startsWith("/api/translate") && !headers.has("X-CSRF-Token")) {
    const token = await ensureCsrfToken();
    if (token) headers.set("X-CSRF-Token", token);
  }

  return fetch(apiUrl(path), {
    credentials: "include",
    ...init,
    headers,
  });
}
