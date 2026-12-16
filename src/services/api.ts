// The one place that talks HTTP to the REST API: adds the JWT, reads the standard JSON answer.
import type { FieldError } from "@/api/validators";

// "/api" is the API built into this app. Set VITE_API_URL to use another server,
// for example the Express backend in backend/ (http://localhost:4000/api).
const configured = import.meta.env["VITE_API_URL"] as string | undefined;
const BASE_URL = (configured && configured.trim() !== "" ? configured : "/api").replace(/\/$/, "");

const TOKEN_KEY = "kutubxona_token";
export const UNAUTHORIZED_EVENT = "kutubxona:unauthorized";

export const tokenStore = {
  get: (): string | null => (typeof window === "undefined" ? null : window.localStorage.getItem(TOKEN_KEY)),
  set: (token: string) => window.localStorage.setItem(TOKEN_KEY, token),
  clear: () => window.localStorage.removeItem(TOKEN_KEY),
};

export class ApiRequestError extends Error {
  status: number;
  errors: FieldError[];
  constructor(status: number, message: string, errors: FieldError[] = []) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

export type Envelope<T> = { success: true; message?: string; data: T } & Record<string, unknown>;

type Options = { method?: string; body?: unknown; auth?: boolean };

export async function apiRequest<T>(path: string, options: Options = {}): Promise<Envelope<T>> {
  const { method = "GET", body, auth = true } = options;
  const headers: Record<string, string> = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const token = tokenStore.get();
  if (auth && token) headers["Authorization"] = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
  } catch {
    throw new ApiRequestError(0, "Server bilan bog'lanib bo'lmadi. Internet aloqasini tekshiring.");
  }

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }
  const parsed = (payload ?? {}) as { success?: boolean; message?: string; errors?: FieldError[] };

  if (!response.ok || parsed.success !== true) {
    if (response.status === 401 && auth) {
      // The session ended: forget the token and let the auth context send the user to login.
      tokenStore.clear();
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
    }
    throw new ApiRequestError(
      response.status,
      parsed.message ?? "Kutilmagan xatolik yuz berdi",
      Array.isArray(parsed.errors) ? parsed.errors : [],
    );
  }
  return payload as Envelope<T>;
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Kutilmagan xatolik yuz berdi";
}
