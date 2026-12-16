import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { bookSchema, toFieldErrors } from "@/api/validators";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { GENRES, STATUS_LABELS, type BookStatus } from "@/lib/constants";
import { toErrorMap, type FieldErrors } from "@/lib/form";
import { ApiRequestError, errorMessage } from "@/services/api";
import { authorsApi, booksApi, queryKeys } from "@/services/library";
import type { Book } from "@/types";
import { Field, fullName } from "./bits";
import { ErrorState, PageLoader } from "./states";

const NO_GENRE = "none";

export function BookForm({ book, onSaved, onCancel }: { book?: Book; onSaved: (saved: Book) => void; onCancel: () => void }) {
  const queryClient = useQueryClient();
  const authors = useQuery({ queryKey: queryKeys.authorList({}), queryFn: () => authorsApi.list() });

  const [values, setValues] = useState({
    title: book?.title ?? "",
    author_id: book?.author_id ?? "",
    isbn: book?.isbn ?? "",
    genre: book?.genre ?? "",
    publication_year: book?.publication_year?.toString() ?? "",
    description: book?.description ?? "",
    cover_url: book?.cover_url ?? "",
    status: (book?.status ?? "available") as BookStatus,
  });
  const [errors, setErrors] = useState<FieldErrors>({});

  const set = (key: keyof typeof values, value: string) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!(key in prev)) return prev;
      const { [key]: _removed, ...rest } = prev;
      return rest;
    });
  };

  const save = useMutation({
    mutationFn: (payload: unknown) => (book ? booksApi.update(book.id, payload) : booksApi.create(payload)),
    onSuccess: async (result) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.books }),
        queryClient.invalidateQueries({ queryKey: queryKeys.authors }),
        queryClient.invalidateQueries({ queryKey: queryKeys.stats }),
      ]);
      toast.success(result.message ?? "Kitob saqlandi");
      onSaved(result.data);
    },
    onError: (error) => {
      if (error instanceof ApiRequestError && error.errors.length > 0) setErrors(toErrorMap(error.errors));
      toast.error(errorMessage(error));
    },
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const parsed = bookSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(toErrorMap(toFieldErrors(parsed.error)));
      toast.error("Kiritilgan ma'lumotlarni tekshiring");
      return;
    }
    setErrors({});
    save.mutate(parsed.data);
  };

  if (authors.isPending) return <PageLoader label="Avtorlar yuklanmoqda..." />;
  if (authors.isError) return <ErrorState message={errorMessage(authors.error)} onRetry={() => void authors.refetch()} />;

  const genreOptions: string[] = [...GENRES];
  if (values.genre && !genreOptions.includes(values.genre)) genreOptions.unshift(values.genre);
  const invalid = (key: string) => (errors[key] ? { "aria-invalid": true, "aria-describedby": `${key}-error` } : {});

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <div className="grid gap-5 md:grid-cols-2">
        <div className="md:col-span-2">
          <Field id="title" label="Kitob nomi" required error={errors["title"]}>
            <Input id="title" value={values.title} onChange={(e) => set("title", e.target.value)} maxLength={255} {...invalid("title")} />
          </Field>
        </div>

        <Field
          id="author_id"
          label="Avtor"
          required
          error={errors["author_id"]}
          {...(authors.data.length === 0 ? { hint: "Hozircha avtorlar yo'q. Avval avtor qo'shing." } : {})}
        >
          <Select value={values.author_id} onValueChange={(v) => set("author_id", v)}>
            <SelectTrigger id="author_id" {...invalid("author_id")}>
              <SelectValue placeholder="Avtorni tanlang" />
            </SelectTrigger>
            <SelectContent>
              {authors.data.map((author) => (
                <SelectItem key={author.id} value={author.id}>
                  {fullName(author)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {authors.data.length === 0 ? (
            <Link to="/authors/new" className="text-sm font-medium text-primary underline-offset-4 hover:underline">
              Yangi avtor qo'shish
            </Link>
          ) : null}
        </Field>

        <Field id="isbn" label="ISBN" error={errors["isbn"]} hint="Ixtiyoriy. 10 yoki 13 ta raqam, masalan 978-9943-01-001-1">
          <Input id="isbn" value={values.isbn} onChange={(e) => set("isbn", e.target.value)} maxLength={20} {...invalid("isbn")} />
        </Field>

        <Field id="genre" label="Janr" error={errors["genre"]}>
          <Select value={values.genre || NO_GENRE} onValueChange={(v) => set("genre", v === NO_GENRE ? "" : v)}>
            <SelectTrigger id="genre">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NO_GENRE}>Ko'rsatilmagan</SelectItem>
              {genreOptions.map((genre) => (
                <SelectItem key={genre} value={genre}>
                  {genre}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field id="publication_year" label="Nashr yili" error={errors["publication_year"]}>
          <Input
            id="publication_year"
            inputMode="numeric"
            value={values.publication_year}
            onChange={(e) => set("publication_year", e.target.value)}
            placeholder="Masalan, 1926"
            {...invalid("publication_year")}
          />
        </Field>

        <Field id="status" label="Holati" required error={errors["status"]}>
          <Select value={values.status} onValueChange={(v) => set("status", v)}>
            <SelectTrigger id="status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(STATUS_LABELS) as BookStatus[]).map((status) => (
                <SelectItem key={status} value={status}>
                  {STATUS_LABELS[status]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field id="cover_url" label="Muqova URL" error={errors["cover_url"]} hint="Ixtiyoriy. Rasmning internetdagi manzili">
          <Input id="cover_url" type="url" value={values.cover_url} onChange={(e) => set("cover_url", e.target.value)} placeholder="https://..." {...invalid("cover_url")} />
        </Field>

        <div className="md:col-span-2">
          <Field id="description" label="Tavsif" error={errors["description"]}>
            <Textarea id="description" rows={5} value={values.description} onChange={(e) => set("description", e.target.value)} {...invalid("description")} />
          </Field>
        </div>
      </div>

      <div className="flex flex-wrap justify-end gap-3 border-t pt-5">
        <Button type="button" variant="outline" onClick={onCancel} disabled={save.isPending}>
          Bekor qilish
        </Button>
        <Button type="submit" variant="success" disabled={save.isPending}>
          {save.isPending ? "Saqlanmoqda..." : "Saqlash"}
        </Button>
      </div>
    </form>
  );
}
