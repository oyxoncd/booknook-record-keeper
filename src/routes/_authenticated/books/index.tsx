import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { BookOpen, BookPlus, Eye, Pencil, Search, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { BookCover, ConfirmDialog, PageCard, StatusBadge, fullName } from "@/components/library/bits";
import { EmptyState, ErrorState, PageLoader } from "@/components/library/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { GENRES, STATUS_LABELS } from "@/lib/constants";
import { pageHead, shortId } from "@/lib/head";
import { errorMessage } from "@/services/api";
import { authorsApi, booksApi, queryKeys, type BookListParams } from "@/services/library";
import type { Book } from "@/types";

const searchSchema = z.object({
  search: z.string().optional(),
  genre: z.string().optional(),
  status: z.string().optional(),
  author: z.string().optional(),
  sort: z.string().optional(),
  page: z.number().default(1).catch(1),
});

export const Route = createFileRoute("/_authenticated/books/")({
  validateSearch: searchSchema,
  head: () => pageHead("Kitoblar", "Kutubxonadagi kitoblar ro'yxati: qidiruv, filtr va saralash."),
  component: BooksPage,
});

const ALL = "all";
const PAGE_SIZE = 8;
const SORTS = [
  { value: "created_at:desc", label: "Avval yangi qo'shilganlar" },
  { value: "created_at:asc", label: "Avval eski qo'shilganlar" },
  { value: "title:asc", label: "Nomi (A–Z)" },
  { value: "title:desc", label: "Nomi (Z–A)" },
  { value: "publication_year:desc", label: "Nashr yili (yangi)" },
  { value: "publication_year:asc", label: "Nashr yili (eski)" },
];
type FilterKey = "search" | "genre" | "status" | "author" | "sort";

function BooksPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const queryClient = useQueryClient();
  const [text, setText] = useState(search.search ?? "");
  const [toDelete, setToDelete] = useState<Book | null>(null);

  const setFilter = (key: FilterKey, value: string, page = 1) =>
    void navigate({
      to: ".",
      replace: true,
      search: (prev) => {
        const next: Record<string, string | number> = { ...(prev as Record<string, string | number>), page };
        if (value) next[key] = value;
        else delete next[key];
        return next as typeof prev;
      },
    });

  // Follow the URL (the header search writes to it), and push typing to the URL after a short pause.
  useEffect(() => setText(search.search ?? ""), [search.search]);
  useEffect(() => {
    if (text.trim() === (search.search ?? "")) return;
    const timer = window.setTimeout(() => setFilter("search", text.trim()), 350);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  const [sortBy = "created_at", order = "desc"] = (search.sort ?? "created_at:desc").split(":");
  const params: BookListParams = {
    page: Math.max(1, search.page),
    limit: PAGE_SIZE,
    sortBy,
    order,
    ...(search.search ? { search: search.search } : {}),
    ...(search.genre ? { genre: search.genre } : {}),
    ...(search.status ? { status: search.status } : {}),
    ...(search.author ? { authorId: search.author } : {}),
  };
  const books = useQuery({ queryKey: queryKeys.bookList(params), queryFn: () => booksApi.list(params), placeholderData: keepPreviousData });
  const authors = useQuery({ queryKey: queryKeys.authorList({}), queryFn: () => authorsApi.list() });

  const remove = useMutation({
    mutationFn: (id: string) => booksApi.remove(id),
    onSuccess: async (result) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.books }),
        queryClient.invalidateQueries({ queryKey: queryKeys.authors }),
        queryClient.invalidateQueries({ queryKey: queryKeys.stats }),
      ]);
      toast.success(result.message ?? "Kitob o'chirildi");
      setToDelete(null);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const filtered = Boolean(search.search || search.genre || search.status || search.author);

  return (
    <div className="space-y-5">
      <PageCard className="p-4">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[minmax(0,2fr)_repeat(4,minmax(0,1fr))_auto]">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="Nomi, ISBN yoki avtor bo'yicha qidirish" aria-label="Kitob qidirish" className="pl-9" />
          </div>
          <Select value={search.genre ?? ALL} onValueChange={(v) => setFilter("genre", v === ALL ? "" : v)}>
            <SelectTrigger aria-label="Janr bo'yicha filtr"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Barcha janrlar</SelectItem>
              {GENRES.map((g) => <SelectItem key={g} value={g}>{g}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={search.status ?? ALL} onValueChange={(v) => setFilter("status", v === ALL ? "" : v)}>
            <SelectTrigger aria-label="Holat bo'yicha filtr"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Barcha holatlar</SelectItem>
              <SelectItem value="available">{STATUS_LABELS.available}</SelectItem>
              <SelectItem value="borrowed">{STATUS_LABELS.borrowed}</SelectItem>
            </SelectContent>
          </Select>
          <Select value={search.author ?? ALL} onValueChange={(v) => setFilter("author", v === ALL ? "" : v)}>
            <SelectTrigger aria-label="Avtor bo'yicha filtr"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Barcha avtorlar</SelectItem>
              {(authors.data ?? []).map((a) => <SelectItem key={a.id} value={a.id}>{fullName(a)}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={search.sort ?? "created_at:desc"} onValueChange={(v) => setFilter("sort", v === "created_at:desc" ? "" : v)}>
            <SelectTrigger aria-label="Saralash"><SelectValue /></SelectTrigger>
            <SelectContent>
              {SORTS.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button asChild>
            <Link to="/books/new"><BookPlus /> Yangi kitob</Link>
          </Button>
        </div>
      </PageCard>

      <PageCard>
        {books.isPending ? (
          <PageLoader label="Kitoblar yuklanmoqda..." />
        ) : books.isError ? (
          <ErrorState message={errorMessage(books.error)} onRetry={() => void books.refetch()} />
        ) : books.data.data.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title={filtered ? "Hech narsa topilmadi" : "Hozircha kitoblar mavjud emas"}
            description={filtered ? "Qidiruv yoki filtrlarni o'zgartirib ko'ring." : "Birinchi kitobni qo'shishdan boshlang."}
            action={filtered ? undefined : <Button asChild><Link to="/books/new"><BookPlus /> Yangi kitob</Link></Button>}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ID</TableHead>
                    <TableHead>Muqova</TableHead>
                    <TableHead>Kitob nomi</TableHead>
                    <TableHead>Avtor</TableHead>
                    <TableHead>ISBN</TableHead>
                    <TableHead>Janr</TableHead>
                    <TableHead>Nashr yili</TableHead>
                    <TableHead>Holati</TableHead>
                    <TableHead className="text-right">Amallar</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {books.data.data.map((book) => (
                    <TableRow key={book.id}>
                      <TableCell className="font-mono text-xs text-muted-foreground">{shortId(book.id)}</TableCell>
                      <TableCell><BookCover url={book.cover_url} title={book.title} className="h-12 w-9" /></TableCell>
                      <TableCell className="min-w-40 font-medium">{book.title}</TableCell>
                      <TableCell className="whitespace-nowrap">
                        <Link to="/authors/$id" params={{ id: book.author_id }} className="text-primary underline-offset-4 hover:underline">{fullName(book.author)}</Link>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">{book.isbn ?? "—"}</TableCell>
                      <TableCell className="whitespace-nowrap">{book.genre ?? "—"}</TableCell>
                      <TableCell>{book.publication_year ?? "—"}</TableCell>
                      <TableCell><StatusBadge status={book.status} /></TableCell>
                      <TableCell>
                        <div className="flex justify-end gap-1">
                          <Button asChild variant="ghost" size="icon" aria-label={`${book.title}: ko'rish`}>
                            <Link to="/books/$id" params={{ id: book.id }}><Eye /></Link>
                          </Button>
                          <Button asChild variant="ghost" size="icon" aria-label={`${book.title}: tahrirlash`}>
                            <Link to="/books/$id/edit" params={{ id: book.id }}><Pencil /></Link>
                          </Button>
                          <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive" aria-label={`${book.title}: o'chirish`} onClick={() => setToDelete(book)}>
                            <Trash2 />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3 text-sm">
              <p className="text-muted-foreground">Jami: {books.data.total} ta kitob</p>
              <div className="flex items-center gap-3">
                <Button variant="outline" size="sm" disabled={books.data.page <= 1} onClick={() => void navigate({ to: ".", search: (prev) => ({ ...prev, page: books.data.page - 1 }) })}>
                  Oldingi
                </Button>
                <span>Sahifa {books.data.page} / {books.data.totalPages}</span>
                <Button variant="outline" size="sm" disabled={books.data.page >= books.data.totalPages} onClick={() => void navigate({ to: ".", search: (prev) => ({ ...prev, page: books.data.page + 1 }) })}>
                  Keyingi
                </Button>
              </div>
            </div>
          </>
        )}
      </PageCard>

      <ConfirmDialog
        open={toDelete !== null}
        onOpenChange={(open) => { if (!open) setToDelete(null); }}
        title="Kitobni o'chirish"
        description={<>«{toDelete?.title}» kitobini o'chirmoqchimisiz? Bu amalni ortga qaytarib bo'lmaydi.</>}
        pending={remove.isPending}
        onConfirm={() => { if (toDelete) remove.mutate(toDelete.id); }}
      />
    </div>
  );
}
