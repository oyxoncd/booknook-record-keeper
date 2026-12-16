// Book CRUD. Search, filters, sorting and paging run in the database (list_books).
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { TablesUpdate } from "@/integrations/supabase/types";
import { BOOK_STATUSES } from "@/lib/constants";
import { requireAuth } from "./auth.server";
import {
  ApiError,
  PG_FOREIGN_KEY_VIOLATION,
  PG_UNIQUE_VIOLATION,
  handle,
  isUuid,
  readBody,
  validate,
} from "./http.server";
import { bookSchema } from "./validators";

const BOOK_COLUMNS =
  "id, title, author_id, isbn, genre, publication_year, description, cover_url, status, created_at, updated_at, author:authors(id, first_name, last_name, country, photo_url)";

const SORT_FIELDS: Record<string, string> = {
  title: "title",
  publication_year: "publication_year",
  publicationYear: "publication_year",
  created_at: "created_at",
  createdAt: "created_at",
};

// The generated RPC types mark every argument as required; the SQL treats NULL as "no filter".
const orNull = (value: string | null) => value as unknown as string;

const escapeLike = (value: string) => value.replace(/[\\%_]/g, "\\$&");

function positiveInt(raw: string | null, fallback: number, max: number): number {
  const n = raw === null ? NaN : Number(raw);
  if (!Number.isInteger(n) || n < 1) return fallback;
  return Math.min(n, max);
}

function writeError(error: { code?: string; message: string }): never {
  if (error.code === PG_UNIQUE_VIOLATION) {
    throw new ApiError(409, "Bu ISBN bilan kitob allaqachon mavjud", [
      { field: "isbn", message: "Bu ISBN boshqa kitobga tegishli" },
    ]);
  }
  if (error.code === PG_FOREIGN_KEY_VIOLATION) {
    throw new ApiError(400, "Tanlangan avtor topilmadi", [
      { field: "author_id", message: "Bunday avtor mavjud emas" },
    ]);
  }
  throw new Error(error.message);
}

function requireId(id: string | undefined): string {
  if (!isUuid(id)) throw new ApiError(404, "Kitob topilmadi");
  return id;
}

export function listBooks(request: Request): Promise<Response> {
  return handle(request, async () => {
    await requireAuth(request);
    const q = new URL(request.url).searchParams;
    const page = positiveInt(q.get("page"), 1, 100000);
    const limit = positiveInt(q.get("limit"), 10, 100);
    const search = q.get("search")?.trim() || null;
    const genre = q.get("genre")?.trim() || null;
    const status = q.get("status")?.trim() || null;
    const authorId = q.get("authorId")?.trim() || null;
    if (status && !(BOOK_STATUSES as readonly string[]).includes(status)) {
      throw new ApiError(400, "status qiymati available yoki borrowed bo'lishi kerak");
    }
    if (authorId && !isUuid(authorId)) throw new ApiError(400, "authorId noto'g'ri");

    const { data, error } = await supabaseAdmin.rpc("list_books", {
      p_search: orNull(search ? escapeLike(search) : null),
      p_genre: orNull(genre),
      p_status: orNull(status),
      p_author_id: orNull(authorId),
      p_sort_by: SORT_FIELDS[q.get("sortBy") ?? ""] ?? "created_at",
      p_order: q.get("order") === "asc" ? "asc" : "desc",
      p_limit: limit,
      p_offset: (page - 1) * limit,
    });
    if (error) throw new Error(error.message);
    const result = data as { total: number; data: unknown[] };
    return {
      data: result.data,
      extra: {
        page,
        limit,
        total: result.total,
        totalPages: Math.max(1, Math.ceil(result.total / limit)),
      },
    };
  });
}

export function getBook(request: Request, id: string | undefined): Promise<Response> {
  return handle(request, async () => {
    await requireAuth(request);
    const { data, error } = await supabaseAdmin
      .from("books")
      .select(BOOK_COLUMNS)
      .eq("id", requireId(id))
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) throw new ApiError(404, "Kitob topilmadi");
    return { data };
  });
}

export function createBook(request: Request): Promise<Response> {
  return handle(request, async () => {
    await requireAuth(request);
    const input = validate(bookSchema, await readBody(request));
    const { data, error } = await supabaseAdmin
      .from("books")
      .insert({
        title: input.title,
        author_id: input.author_id,
        isbn: input.isbn ?? null,
        genre: input.genre ?? null,
        publication_year: input.publication_year ?? null,
        description: input.description ?? null,
        cover_url: input.cover_url ?? null,
        status: input.status,
      })
      .select(BOOK_COLUMNS)
      .single();
    if (error) writeError(error);
    return { status: 201, message: "Kitob muvaffaqiyatli qo'shildi", data };
  });
}

/** PUT replaces every field (missing optional fields become empty); PATCH changes only the fields sent. */
export function updateBook(request: Request, id: string | undefined, partial: boolean): Promise<Response> {
  return handle(request, async () => {
    await requireAuth(request);
    const bookId = requireId(id);
    const body = await readBody(request);
    let changes: Record<string, unknown>;
    if (partial) {
      const input = validate(bookSchema.partial(), body);
      const sent = body !== null && typeof body === "object" ? Object.keys(body) : [];
      changes = Object.fromEntries(
        Object.entries(input).filter(([key, value]) => sent.includes(key) && value !== undefined),
      );
      if (Object.keys(changes).length === 0) {
        throw new ApiError(400, "Yangilash uchun kamida bitta maydon yuboring");
      }
    } else {
      const input = validate(bookSchema, body);
      changes = {
        title: input.title,
        author_id: input.author_id,
        isbn: input.isbn ?? null,
        genre: input.genre ?? null,
        publication_year: input.publication_year ?? null,
        description: input.description ?? null,
        cover_url: input.cover_url ?? null,
        status: input.status,
      };
    }
    const { data, error } = await supabaseAdmin
      .from("books")
      .update(changes as TablesUpdate<"books">)
      .eq("id", bookId)
      .select(BOOK_COLUMNS)
      .maybeSingle();
    if (error) writeError(error);
    if (!data) throw new ApiError(404, "Kitob topilmadi");
    return { message: "Kitob ma'lumotlari yangilandi", data };
  });
}

export function deleteBook(request: Request, id: string | undefined): Promise<Response> {
  return handle(request, async () => {
    await requireAuth(request);
    const { data, error } = await supabaseAdmin
      .from("books")
      .delete()
      .eq("id", requireId(id))
      .select("id")
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) throw new ApiError(404, "Kitob topilmadi");
    return { message: "Kitob o'chirildi", data };
  });
}
