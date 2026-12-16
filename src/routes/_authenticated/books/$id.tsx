import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowLeft, Pencil } from "lucide-react";
import { BookCover, PageCard, StatusBadge, fullName } from "@/components/library/bits";
import { ErrorState, PageLoader } from "@/components/library/states";
import { Button } from "@/components/ui/button";
import { formatDate, pageHead } from "@/lib/head";
import { errorMessage } from "@/services/api";
import { booksApi, queryKeys } from "@/services/library";

export const Route = createFileRoute("/_authenticated/books/$id")({
  head: () => pageHead("Kitob tafsilotlari", "Kitob haqida to'liq ma'lumot."),
  component: BookDetailsPage,
});

function BookDetailsPage() {
  const { id } = Route.useParams();
  const book = useQuery({ queryKey: queryKeys.book(id), queryFn: () => booksApi.get(id), retry: false });

  if (book.isPending) return <PageCard><PageLoader /></PageCard>;
  if (book.isError) return <PageCard><ErrorState message={errorMessage(book.error)} onRetry={() => void book.refetch()} /></PageCard>;
  const b = book.data;
  const rows = [
    { label: "ISBN", value: b.isbn ?? "—" },
    { label: "Janr", value: b.genre ?? "—" },
    { label: "Nashr yili", value: b.publication_year?.toString() ?? "—" },
    { label: "Qo'shilgan sana", value: formatDate(b.created_at) },
  ];
  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button asChild variant="ghost"><Link to="/books"><ArrowLeft /> Kitoblar ro'yxati</Link></Button>
        <Button asChild><Link to="/books/$id/edit" params={{ id: b.id }}><Pencil /> Tahrirlash</Link></Button>
      </div>
      <PageCard className="grid gap-6 p-6 sm:grid-cols-[12rem_minmax(0,1fr)]">
        <BookCover url={b.cover_url} title={b.title} className="aspect-[2/3] w-40 sm:w-full" />
        <div className="min-w-0 space-y-4">
          <div>
            <h2 className="font-display text-3xl font-semibold break-words">{b.title}</h2>
            <p className="mt-1 text-muted-foreground">
              Avtor:{" "}
              <Link to="/authors/$id" params={{ id: b.author_id }} className="font-medium text-primary underline-offset-4 hover:underline">{fullName(b.author)}</Link>
              {b.author?.country ? ` · ${b.author.country}` : ""}
            </p>
          </div>
          <StatusBadge status={b.status} />
          <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
            {rows.map((row) => (
              <div key={row.label}>
                <dt className="text-sm text-muted-foreground">{row.label}</dt>
                <dd className="font-medium">{row.value}</dd>
              </div>
            ))}
          </dl>
          <div>
            <h3 className="text-sm text-muted-foreground">Tavsif</h3>
            <p className="mt-1 whitespace-pre-line">{b.description ?? "Tavsif kiritilmagan."}</p>
          </div>
        </div>
      </PageCard>
    </div>
  );
}
