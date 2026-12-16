import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { BookForm } from "@/components/library/BookForm";
import { PageCard } from "@/components/library/bits";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/_authenticated/books/new")({
  head: () => pageHead("Yangi kitob qo'shish", "Kutubxonaga yangi kitob qo'shish formasi."),
  component: NewBookPage,
});

function NewBookPage() {
  const navigate = useNavigate();
  const back = () => void navigate({ to: "/books" });
  return (
    <PageCard className="mx-auto max-w-3xl p-6">
      <BookForm onSaved={back} onCancel={back} />
    </PageCard>
  );
}
