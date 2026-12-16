import type { BookStatus } from "@/lib/constants";

export type User = { id: string; name: string; email: string; role: string; created_at: string };

export type AuthorSummary = {
  id: string;
  first_name: string;
  last_name: string;
  country: string | null;
  photo_url: string | null;
};

export type Author = AuthorSummary & {
  birth_year: number | null;
  biography: string | null;
  created_at: string;
  updated_at: string;
  books_count?: number;
};

export type AuthorBook = {
  id: string;
  title: string;
  isbn: string | null;
  genre: string | null;
  publication_year: number | null;
  cover_url: string | null;
  status: BookStatus;
  created_at: string;
};

export type AuthorDetails = Author & { books: AuthorBook[] };

export type Book = {
  id: string;
  title: string;
  author_id: string;
  isbn: string | null;
  genre: string | null;
  publication_year: number | null;
  description: string | null;
  cover_url: string | null;
  status: BookStatus;
  created_at: string;
  updated_at: string;
  author: AuthorSummary | null;
};

export type Paginated<T> = { data: T[]; page: number; limit: number; total: number; totalPages: number };

export type DashboardStats = {
  totalBooks: number;
  totalAuthors: number;
  availableBooks: number;
  borrowedBooks: number;
};

export type AuthResult = { token: string; user: User };
