import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowLeft, BookOpen, Pencil } from "lucide-react";
import { AuthorAvatar, BookCover, PageCard, StatusBadge, fullName } from "@/components/library/bits";
import { EmptyState, ErrorState, PageLoader } from "@/components/library/states";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/head";
import { errorMessage } from "@/services/api";
import { authorsApi, queryKeys } from "@/services/library";

export const Route = createFileRoute("/_authenticated/authors/$id")({
  head: () => pageHead("Avtor profili", "Avtor haqida ma'lumot va uning kitoblari."),
  component: AuthorDetailsPage,
});

function AuthorDetailsPage() {
  const { id } = Route.useParams();
  const author = useQuery({ queryKey: queryKeys.author(id), queryFn: () => authorsApi.get(id), retry: false });

  if (author.isPending) return <PageCard><PageLoader /></PageCard>;
  if (author.isError) return <PageCard><ErrorState message={errorMessage(author.error)} onRetry={() => void author.refetch()} /></PageCard>;
  const a = author.data;
  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button asChild variant="ghost"><Link to="/authors"><ArrowLeft /> Avtorlar ro'yxati</Link></Button>
        <Button asChild><Link to="/authors/$id/edit" params={{ id: a.id }}><Pencil /> Tahrirlash</Link></Button>
      </div>
      <PageCard className="grid gap-5 p-6 sm:grid-cols-[auto_minmax(0,1fr)]">
        <AuthorAvatar url={a.photo_url} name={fullName(a)} className="size-24" />
        <div className="min-w-0">
          <h2 className="font-display text-3xl font-semibold break-words">{fullName(a)}</h2>
          <p className="mt-1 text-muted-foreground">
            {[a.country, a.birth_year ? `${a.birth_year}-yilda tug'ilgan` : null].filter(Boolean).join(" · ") || "Qo'shimcha ma'lumot kiritilmagan"}
          </p>
          <p className="mt-4 whitespace-pre-line">{a.biography ?? "Biografiya kiritilmagan."}</p>
        </div>
      </PageCard>
      <PageCard>
        <h3 className="border-b px-5 py-4 font-display text-lg font-semibold">Kitoblari ({a.books.length})</h3>
        {a.books.length === 0 ? (
          <EmptyState icon={BookOpen} title="Bu avtorning kitoblari hozircha yo'q" />
        ) : (
          <ul className="divide-y">
            {a.books.map((book) => (
              <li key={book.id}>
                <Link to="/books/$id" params={{ id: book.id }} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-5 py-3 transition-colors hover:bg-muted/60">
                  <BookCover url={book.cover_url} title={book.title} className="h-12 w-9" />
                  <div className="min-w-0">
                    <p className="truncate font-medium">{book.title}</p>
                    <p className="truncate text-sm text-muted-foreground">{[book.genre, book.publication_year].filter(Boolean).join(" · ") || "—"}</p>
                  </div>
                  <StatusBadge status={book.status} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </PageCard>
    </div>
  );
}
