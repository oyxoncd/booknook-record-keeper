import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/books/")({
  server: {
    handlers: {
      OPTIONS: async ({ request }) => (await import("@/api/http.server")).preflight(request),
      GET: async ({ request }) => (await import("@/api/books.server")).listBooks(request),
      POST: async ({ request }) => (await import("@/api/books.server")).createBook(request),
    },
  },
});
