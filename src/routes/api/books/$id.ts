import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/books/$id")({
  server: {
    handlers: {
      OPTIONS: async ({ request }) => (await import("@/api/http.server")).preflight(request),
      GET: async ({ request, params }) =>
        (await import("@/api/books.server")).getBook(request, params.id),
      PUT: async ({ request, params }) =>
        (await import("@/api/books.server")).updateBook(request, params.id, false),
      PATCH: async ({ request, params }) =>
        (await import("@/api/books.server")).updateBook(request, params.id, true),
      DELETE: async ({ request, params }) =>
        (await import("@/api/books.server")).deleteBook(request, params.id),
    },
  },
});
