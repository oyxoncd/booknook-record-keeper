// Typed calls for each REST endpoint, plus the query keys the pages share.
import { apiRequest } from "./api";
import type {
  AuthResult,
  Author,
  AuthorDetails,
  Book,
  DashboardStats,
  Paginated,
  User,
} from "@/types";

export const queryKeys = {
  stats: ["stats"] as const,
  books: ["books"] as const,
  bookList: (params: BookListParams) => ["books", "list", params] as const,
  book: (id: string) => ["books", "detail", id] as const,
  authors: ["authors"] as const,
  authorList: (params: { search?: string; limit?: number }) => ["authors", "list", params] as const,
  author: (id: string) => ["authors", "detail", id] as const,
};

export type BookListParams = {
  search?: string;
  genre?: string;
  status?: string;
  authorId?: string;
  sortBy?: string;
  order?: string;
  page?: number;
  limit?: number;
};

function toQuery(params: Record<string, string | number | undefined>): string {
  const q = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") q.set(key, String(value));
  }
  const text = q.toString();
  return text ? `?${text}` : "";
}

export const authApi = {
  login: async (body: { email: string; password: string }) =>
    (await apiRequest<AuthResult>("/auth/login", { method: "POST", body, auth: false })).data,
  register: async (body: { name: string; email: string; password: string; confirmPassword: string }) =>
    (await apiRequest<AuthResult>("/auth/register", { method: "POST", body, auth: false })).data,
  me: async () => (await apiRequest<User>("/auth/me")).data,
};

export const booksApi = {
  list: async (params: BookListParams): Promise<Paginated<Book>> => {
    const res = await apiRequest<Book[]>(`/books${toQuery(params)}`);
    return {
      data: res.data,
      page: Number(res["page"] ?? 1),
      limit: Number(res["limit"] ?? res.data.length),
      total: Number(res["total"] ?? res.data.length),
      totalPages: Number(res["totalPages"] ?? 1),
    };
  },
  get: async (id: string) => (await apiRequest<Book>(`/books/${id}`)).data,
  create: (body: unknown) => apiRequest<Book>("/books", { method: "POST", body }),
  update: (id: string, body: unknown) => apiRequest<Book>(`/books/${id}`, { method: "PUT", body }),
  remove: (id: string) => apiRequest<{ id: string }>(`/books/${id}`, { method: "DELETE" }),
};

export const authorsApi = {
  list: async (params: { search?: string; limit?: number } = {}) =>
    (await apiRequest<Author[]>(`/authors${toQuery(params)}`)).data,
  get: async (id: string) => (await apiRequest<AuthorDetails>(`/authors/${id}`)).data,
  create: (body: unknown) => apiRequest<Author>("/authors", { method: "POST", body }),
  update: (id: string, body: unknown) => apiRequest<Author>(`/authors/${id}`, { method: "PUT", body }),
  remove: (id: string) => apiRequest<{ id: string }>(`/authors/${id}`, { method: "DELETE" }),
};

export const dashboardApi = {
  stats: async () => (await apiRequest<DashboardStats>("/dashboard/stats")).data,
};
