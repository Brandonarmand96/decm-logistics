const API = import.meta.env.VITE_API_URL || "/api";

export const STAGES = ["Agreed", "Documents", "Customs", "On the road", "Delivered", "Signed off"] as const;
export type Stage = (typeof STAGES)[number];
export type User = { id: number; name: string; email: string; role: string; organisation: string };
export type Session = { token: string; user: User };
export type Job = {
  id: number; reference: string; client: string; goods: string; service: string; origin: string; destination: string;
  status: Stage; held: number; waiting_for: string; next_step: string; client_note: string; location: string;
  reminded_at: string | null; owner: string; promise: string; value: number; cost: number;
};
export type Row = Record<string, any>;

export class ApiError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}

export function getSession(): Session | null {
  try { return JSON.parse(localStorage.getItem("decm-session") || "null"); } catch { return null; }
}
export function saveSession(session: Session | null) {
  if (session) localStorage.setItem("decm-session", JSON.stringify(session));
  else localStorage.removeItem("decm-session");
}

/** Status 0 means the server could not be reached. */
export async function api<T = unknown>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (!(options.body instanceof FormData)) headers.set("Content-Type", "application/json");
  const token = getSession()?.token;
  if (token) headers.set("Authorization", `Bearer ${token}`);
  let response: Response;
  try {
    response = await fetch(`${API}${path}`, { ...options, headers, signal: AbortSignal.timeout(20000) });
  } catch {
    throw new ApiError("We could not reach the server. Check your connection and try again.", 0);
  }
  if (response.status === 401 && token) {
    saveSession(null);
    window.dispatchEvent(new Event("decm:logout"));
  }
  const json = response.headers.get("content-type")?.includes("application/json");
  const data = json ? await response.json() : await response.blob();
  if (!response.ok) throw new ApiError((json && data.error) || `The server could not complete this (${response.status}).`, response.status);
  return data as T;
}
export const send = <T = unknown>(path: string, body: unknown = {}, method = "POST") => api<T>(path, { method, body: JSON.stringify(body) });

export async function login(email: string, password: string) {
  const session = await send<Session>("/auth/login", { email, password });
  saveSession(session);
  return session;
}

/** Documents need a sign-in, so they are fetched first and then opened. The tab is opened early to avoid the pop-up blocker. */
export async function openDocument(id: number) {
  const tab = window.open("", "_blank");
  try {
    const url = URL.createObjectURL(await api<Blob>(`/documents/file/${id}`));
    if (tab) tab.location.href = url;
    else window.location.href = url;
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch (e) {
    tab?.close();
    throw e;
  }
}

export const number = (n: number) => new Intl.NumberFormat("en-GB", { maximumFractionDigits: 0 }).format(n);
export const money = (n: number) => `XAF ${number(n)}`;
const parse = (value: string) => new Date(/[TZ]/.test(value) ? value : `${value.replace(" ", "T")}Z`);
export const dateTime = (value: string, lang = "en") =>
  new Intl.DateTimeFormat(lang === "fr" ? "fr-FR" : "en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Douala" }).format(parse(value));
export const date = (value: string) => new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "Africa/Douala" }).format(parse(value.length === 10 ? `${value} 12:00:00` : value));
