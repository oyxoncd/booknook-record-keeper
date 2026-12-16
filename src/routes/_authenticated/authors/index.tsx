import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { Eye, Pencil, Search, Trash2, UserPlus, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AuthorAvatar, ConfirmDialog, PageCard, fullName } from "@/components/library/bits";
import { EmptyState, ErrorState, PageLoader } from "@/components/library/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { pageHead, shortId } from "@/lib/head";
import { errorMessage } from "@/services/api";
import { authorsApi, queryKeys } from "@/services/library";
import type { Author } from "@/types";

export const Route = createFileRoute("/_authenticated/authors/")({
  head: () => pageHead("Avtorlar", "Kutubxonadagi avtorlar ro'yxati va ularning kitoblari soni."),
  component: AuthorsPage,
});

function AuthorsPage() {
  const queryClient = useQueryClient();
  const [text, setText] = useState("");
  const [search, setSearch] = useState("");
  const [toDelete, setToDelete] = useState<Author | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(text.trim()), 350);
    return () => window.clearTimeout(timer);
  }, [text]);

  const params = search ? { search } : {};
  const authors = useQuery({ queryKey: queryKeys.authorList(params), queryFn: () => authorsApi.list(params) });

  const remove = useMutation({
    mutationFn: (id: string) => authorsApi.remove(id),
    onSuccess: async (result) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.authors }),
        queryClient.invalidateQueries({ queryKey: queryKeys.stats }),
      ]);
      toast.success(result.message ?? "Avtor o'chirildi");
      setToDelete(null);
    },
    onError: (error) => {
      toast.error(errorMessage(error));
      setToDelete(null);
    },
  });

  const bookCount = toDelete?.books_count ?? 0;

  return (
    <div className="space-y-5">
      <PageCard className="grid gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_auto]">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="Ism, familiya yoki davlat bo'yicha qidirish" aria-label="Avtor qidirish" className="pl-9" />
        </div>
        <Button asChild variant="success">
          <Link to="/authors/new"><UserPlus /> Yangi avtor</Link>
        </Button>
      </PageCard>

      <PageCard>
        {authors.isPending ? (
          <PageLoader label="Avtorlar yuklanmoqda..." />
        ) : authors.isError ? (
          <ErrorState message={errorMessage(authors.error)} onRetry={() => void authors.refetch()} />
        ) : authors.data.length === 0 ? (
          <EmptyState icon={Users} title={search ? "Hech narsa topilmadi" : "Hozircha avtorlar mavjud emas"} description={search ? "Qidiruv so'zini o'zgartirib ko'ring." : "Birinchi avtorni qo'shishdan boshlang."} />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>Ism-familiya</TableHead>
                  <TableHead>Tug'ilgan yil</TableHead>
                  <TableHead>Davlati</TableHead>
                  <TableHead>Kitoblari soni</TableHead>
                  <TableHead className="text-right">Amallar</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {authors.data.map((author) => (
                  <TableRow key={author.id}>
                    <TableCell className="font-mono text-xs text-muted-foreground">{shortId(author.id)}</TableCell>
                    <TableCell>
                      <div className="flex min-w-44 items-center gap-3">
                        <AuthorAvatar url={author.photo_url} name={fullName(author)} className="size-9 shrink-0" />
                        <span className="font-medium">{fullName(author)}</span>
                      </div>
                    </TableCell>
                    <TableCell>{author.birth_year ?? "—"}</TableCell>
                    <TableCell className="whitespace-nowrap">{author.country ?? "—"}</TableCell>
                    <TableCell>{author.books_count ?? 0}</TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-1">
                        <Button asChild variant="ghost" size="icon" aria-label={`${fullName(author)}: ko'rish`}>
                          <Link to="/authors/$id" params={{ id: author.id }}><Eye /></Link>
                        </Button>
                        <Button asChild variant="ghost" size="icon" aria-label={`${fullName(author)}: tahrirlash`}>
                          <Link to="/authors/$id/edit" params={{ id: author.id }}><Pencil /></Link>
                        </Button>
                        <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive" aria-label={`${fullName(author)}: o'chirish`} onClick={() => setToDelete(author)}>
                          <Trash2 />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </PageCard>

      <ConfirmDialog
        open={toDelete !== null}
        onOpenChange={(open) => { if (!open) setToDelete(null); }}
        title="Avtorni o'chirish"
        description={
          bookCount > 0 ? (
            <>
              <strong>{fullName(toDelete)}</strong>ga {bookCount} ta kitob biriktirilgan, shuning uchun uni o'chirib bo'lmaydi. Avval kitoblarni boshqa
              avtorga biriktiring yoki o'chiring.
            </>
          ) : (
            <>{fullName(toDelete)}ni o'chirmoqchimisiz? Bu amalni ortga qaytarib bo'lmaydi.</>
          )
        }
        confirmLabel={bookCount > 0 ? "Baribir urinib ko'rish" : "O'chirish"}
        pending={remove.isPending}
        onConfirm={() => { if (toDelete) remove.mutate(toDelete.id); }}
      />
    </div>
  );
}
