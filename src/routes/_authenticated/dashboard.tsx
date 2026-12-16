import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { BookCheck, BookOpen, BookPlus, BookUp, UserPlus, Users, type LucideIcon } from "lucide-react";
import { AuthorAvatar, BookCover, PageCard, StatusBadge, fullName } from "@/components/library/bits";
import { EmptyState, ErrorState, PageLoader } from "@/components/library/states";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/AuthContext";
import { pageHead } from "@/lib/head";
import { errorMessage } from "@/services/api";
import { authorsApi, booksApi, dashboardApi, queryKeys } from "@/services/library";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => pageHead("Bosh sahifa", "Kitoblar va avtorlar statistikasi hamda yaqinda qo'shilganlar."),
  component: DashboardPage,
});

const RECENT_BOOKS = { limit: 5, sortBy: "created_at", order: "desc" } as const;
const RECENT_AUTHORS = { limit: 5 } as const;

function StatCard({ label, value, icon: Icon, tone }: { label: string; value: number | undefined; icon: LucideIcon; tone: string }) {
  return (
    <PageCard className="flex items-center gap-4 p-5">
      <div className={`flex size-12 shrink-0 items-center justify-center rounded-xl ${tone}`}>
        <Icon className="size-6" aria-hidden />
      </div>
      <div className="min-w-0">
        <p className="truncate text-sm text-muted-foreground">{label}</p>
        {value === undefined ? (
          <Skeleton className="mt-1 h-8 w-14" />
        ) : (
          <p className="font-display text-3xl font-semibold text-foreground">{value}</p>
        )}
      </div>
    </PageCard>
  );
}

function DashboardPage() {
  const { user } = useAuth();
  const stats = useQuery({ queryKey: queryKeys.stats, queryFn: dashboardApi.stats });
  const books = useQuery({ queryKey: queryKeys.bookList(RECENT_BOOKS), queryFn: () => booksApi.list(RECENT_BOOKS) });
  const authors = useQuery({ queryKey: queryKeys.authorList(RECENT_AUTHORS), queryFn: () => authorsApi.list(RECENT_AUTHORS) });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="font-display text-2xl font-semibold text-foreground">Xush kelibsiz, {user?.name}!</p>
          <p className="mt-1 text-sm text-muted-foreground">Kutubxonangizning bugungi holati.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button asChild>
            <Link to="/books/new">
              <BookPlus /> Kitob qo'shish
            </Link>
          </Button>
          <Button asChild variant="success">
            <Link to="/authors/new">
              <UserPlus /> Avtor qo'shish
            </Link>
          </Button>
        </div>
      </div>

      {stats.isError ? (
        <PageCard>
          <ErrorState message={errorMessage(stats.error)} onRetry={() => void stats.refetch()} />
        </PageCard>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Jami kitoblar" value={stats.data?.totalBooks} icon={BookOpen} tone="bg-accent text-primary" />
          <StatCard label="Jami avtorlar" value={stats.data?.totalAuthors} icon={Users} tone="bg-secondary text-secondary-foreground" />
          <StatCard label="Mavjud kitoblar" value={stats.data?.availableBooks} icon={BookCheck} tone="bg-success-soft text-success-soft-foreground" />
          <StatCard label="Hozirda berilgan kitoblar" value={stats.data?.borrowedBooks} icon={BookUp} tone="bg-warning-soft text-warning-soft-foreground" />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <PageCard>
          <div className="flex items-center justify-between gap-3 border-b px-5 py-4">
            <h2 className="font-display text-lg font-semibold">Yaqinda qo'shilgan kitoblar</h2>
            <Link to="/books" className="shrink-0 text-sm font-medium text-primary underline-offset-4 hover:underline">
              Barchasi
            </Link>
          </div>
          {books.isPending ? (
            <PageLoader />
          ) : books.isError ? (
            <ErrorState message={errorMessage(books.error)} onRetry={() => void books.refetch()} />
          ) : books.data.data.length === 0 ? (
            <EmptyState icon={BookOpen} title="Hozircha kitoblar mavjud emas" />
          ) : (
            <ul className="divide-y">
              {books.data.data.map((book) => (
                <li key={book.id}>
                  <Link to="/books/$id" params={{ id: book.id }} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-5 py-3 transition-colors hover:bg-muted/60">
                    <BookCover url={book.cover_url} title={book.title} className="h-12 w-9 shrink-0" />
                    <div className="min-w-0">
                      <p className="truncate font-medium text-foreground">{book.title}</p>
                      <p className="truncate text-sm text-muted-foreground">{fullName(book.author)}</p>
                    </div>
                    <StatusBadge status={book.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </PageCard>

        <PageCard>
          <div className="flex items-center justify-between gap-3 border-b px-5 py-4">
            <h2 className="font-display text-lg font-semibold">Yaqinda qo'shilgan avtorlar</h2>
            <Link to="/authors" className="shrink-0 text-sm font-medium text-primary underline-offset-4 hover:underline">
              Barchasi
            </Link>
          </div>
          {authors.isPending ? (
            <PageLoader />
          ) : authors.isError ? (
            <ErrorState message={errorMessage(authors.error)} onRetry={() => void authors.refetch()} />
          ) : authors.data.length === 0 ? (
            <EmptyState icon={Users} title="Hozircha avtorlar mavjud emas" />
          ) : (
            <ul className="divide-y">
              {authors.data.map((author) => (
                <li key={author.id}>
                  <Link to="/authors/$id" params={{ id: author.id }} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-5 py-3 transition-colors hover:bg-muted/60">
                    <AuthorAvatar url={author.photo_url} name={fullName(author)} className="size-10 shrink-0" />
                    <div className="min-w-0">
                      <p className="truncate font-medium text-foreground">{fullName(author)}</p>
                      <p className="truncate text-sm text-muted-foreground">{author.country ?? "Davlati ko'rsatilmagan"}</p>
                    </div>
                    <span className="text-sm whitespace-nowrap text-muted-foreground">{author.books_count ?? 0} ta kitob</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </PageCard>
      </div>
    </div>
  );
}
