// Author CRUD. An author who still has books cannot be deleted.
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { TablesUpdate } from "@/integrations/supabase/types";
import { requireAuth } from "./auth.server";
import { ApiError, PG_FOREIGN_KEY_VIOLATION, handle, isUuid, readBody, validate } from "./http.server";
import { authorSchema } from "./validators";

const AUTHOR_COLUMNS =
  "id, first_name, last_name, birth_year, country, biography, photo_url, created_at, updated_at";
const AUTHOR_BOOK_COLUMNS = "id, title, isbn, genre, publication_year, cover_url, status, created_at";

const escapeLike = (value: string) => value.replace(/[\\%_]/g, "\\$&");

function requireId(id: string | undefined): string {
  if (!isUuid(id)) throw new ApiError(404, "Avtor topilmadi");
  return id;
}

export function listAuthors(request: Request): Promise<Response> {
  return handle(request, async () => {
    await requireAuth(request);
    const q = new URL(request.url).searchParams;
    const search = q.get("search")?.trim() || null;
    const { data, error } = await supabaseAdmin.rpc("list_authors", {
      // The generated RPC types mark the argument as required; the SQL treats NULL as "no filter".
      p_search: (search ? escapeLike(search) : null) as unknown as string,
    });
    if (error) throw new Error(error.message);
    const all = (data ?? []) as unknown[];
    const limit = Number(q.get("limit"));
    return { data: Number.isInteger(limit) && limit > 0 ? all.slice(0, limit) : all };
  });
}

export function getAuthor(request: Request, id: string | undefined): Promise<Response> {
  return handle(request, async () => {
    await requireAuth(request);
    const authorId = requireId(id);
    const { data: author, error } = await supabaseAdmin
      .from("authors")
      .select(AUTHOR_COLUMNS)
      .eq("id", authorId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!author) throw new ApiError(404, "Avtor topilmadi");
    const { data: books, error: booksError } = await supabaseAdmin
      .from("books")
      .select(AUTHOR_BOOK_COLUMNS)
      .eq("author_id", authorId)
      .order("title")
      .limit(200);
    if (booksError) throw new Error(booksError.message);
    return { data: { ...author, books_count: books.length, books } };
  });
}

export function createAuthor(request: Request): Promise<Response> {
  return handle(request, async () => {
    await requireAuth(request);
    const input = validate(authorSchema, await readBody(request));
    const { data, error } = await supabaseAdmin
      .from("authors")
      .insert({
        first_name: input.first_name,
        last_name: input.last_name,
        birth_year: input.birth_year ?? null,
        country: input.country ?? null,
        biography: input.biography ?? null,
        photo_url: input.photo_url ?? null,
      })
      .select(AUTHOR_COLUMNS)
      .single();
    if (error) throw new Error(error.message);
    return { status: 201, message: "Avtor muvaffaqiyatli qo'shildi", data };
  });
}

/** PUT replaces every field (missing optional fields become empty); PATCH changes only the fields sent. */
export function updateAuthor(request: Request, id: string | undefined, partial: boolean): Promise<Response> {
  return handle(request, async () => {
    await requireAuth(request);
    const authorId = requireId(id);
    const body = await readBody(request);
    let changes: Record<string, unknown>;
    if (partial) {
      const input = validate(authorSchema.partial(), body);
      const sent = body !== null && typeof body === "object" ? Object.keys(body) : [];
      changes = Object.fromEntries(
        Object.entries(input).filter(([key, value]) => sent.includes(key) && value !== undefined),
      );
      if (Object.keys(changes).length === 0) {
        throw new ApiError(400, "Yangilash uchun kamida bitta maydon yuboring");
      }
    } else {
      const input = validate(authorSchema, body);
      changes = {
        first_name: input.first_name,
        last_name: input.last_name,
        birth_year: input.birth_year ?? null,
        country: input.country ?? null,
        biography: input.biography ?? null,
        photo_url: input.photo_url ?? null,
      };
    }
    const { data, error } = await supabaseAdmin
      .from("authors")
      .update(changes as TablesUpdate<"authors">)
      .eq("id", authorId)
      .select(AUTHOR_COLUMNS)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) throw new ApiError(404, "Avtor topilmadi");
    return { message: "Avtor ma'lumotlari yangilandi", data };
  });
}

export function deleteAuthor(request: Request, id: string | undefined): Promise<Response> {
  return handle(request, async () => {
    await requireAuth(request);
    const authorId = requireId(id);
    const { count, error: countError } = await supabaseAdmin
      .from("books")
      .select("id", { count: "exact", head: true })
      .eq("author_id", authorId);
    if (countError) throw new Error(countError.message);
    const blocked = (n: number) =>
      new ApiError(
        409,
        `Bu avtorga ${n} ta kitob biriktirilgan. Avval kitoblarni boshqa avtorga biriktiring yoki o'chiring.`,
      );
    if (count && count > 0) throw blocked(count);
    const { data, error } = await supabaseAdmin
      .from("authors")
      .delete()
      .eq("id", authorId)
      .select("id")
      .maybeSingle();
    if (error) {
      // A book added between the check and the delete: the foreign key still protects it.
      if (error.code === PG_FOREIGN_KEY_VIOLATION) throw blocked(1);
      throw new Error(error.message);
    }
    if (!data) throw new ApiError(404, "Avtor topilmadi");
    return { message: "Avtor o'chirildi", data };
  });
}
