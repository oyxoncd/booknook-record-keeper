import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { AuthorForm } from "@/components/library/AuthorForm";
import { PageCard } from "@/components/library/bits";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/_authenticated/authors/new")({
  head: () => pageHead("Yangi avtor qo'shish", "Kutubxonaga yangi avtor qo'shish formasi."),
  component: NewAuthorPage,
});

function NewAuthorPage() {
  const navigate = useNavigate();
  const back = () => void navigate({ to: "/authors" });
  return (
    <PageCard className="mx-auto max-w-3xl p-6">
      <AuthorForm onSaved={back} onCancel={back} />
    </PageCard>
  );
}
