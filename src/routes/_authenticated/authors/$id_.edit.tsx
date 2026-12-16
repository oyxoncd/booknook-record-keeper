import { useQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { AuthorForm } from "@/components/library/AuthorForm";
import { PageCard } from "@/components/library/bits";
import { ErrorState, PageLoader } from "@/components/library/states";
import { pageHead } from "@/lib/head";
import { errorMessage } from "@/services/api";
import { authorsApi, queryKeys } from "@/services/library";

export const Route = createFileRoute("/_authenticated/authors/$id_/edit")({
  head: () => pageHead("Avtorni tahrirlash", "Avtor ma'lumotlarini o'zgartirish formasi."),
  component: EditAuthorPage,
});

function EditAuthorPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const author = useQuery({ queryKey: queryKeys.author(id), queryFn: () => authorsApi.get(id), retry: false });
  const back = () => void navigate({ to: "/authors" });
  return (
    <PageCard className="mx-auto max-w-3xl p-6">
      {author.isPending ? (
        <PageLoader />
      ) : author.isError ? (
        <ErrorState message={errorMessage(author.error)} onRetry={() => void author.refetch()} />
      ) : (
        <AuthorForm key={author.data.updated_at} author={author.data} onSaved={back} onCancel={back} />
      )}
    </PageCard>
  );
}
