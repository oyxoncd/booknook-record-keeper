import { useQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { BookForm } from "@/components/library/BookForm";
import { PageCard } from "@/components/library/bits";
import { ErrorState, PageLoader } from "@/components/library/states";
import { pageHead } from "@/lib/head";
import { errorMessage } from "@/services/api";
import { booksApi, queryKeys } from "@/services/library";

export const Route = createFileRoute("/_authenticated/books/$id_/edit")({
  head: () => pageHead("Kitobni tahrirlash", "Kitob ma'lumotlarini o'zgartirish formasi."),
  component: EditBookPage,
});

function EditBookPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const book = useQuery({ queryKey: queryKeys.book(id), queryFn: () => booksApi.get(id), retry: false });
  const back = () => void navigate({ to: "/books" });
  return (
    <PageCard className="mx-auto max-w-3xl p-6">
      {book.isPending ? (
        <PageLoader />
      ) : book.isError ? (
        <ErrorState message={errorMessage(book.error)} onRetry={() => void book.refetch()} />
      ) : (
        <BookForm key={book.data.updated_at} book={book.data} onSaved={back} onCancel={back} />
      )}
    </PageCard>
  );
}
