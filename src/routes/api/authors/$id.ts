import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/authors/$id")({
  server: {
    handlers: {
      OPTIONS: async ({ request }) => (await import("@/api/http.server")).preflight(request),
      GET: async ({ request, params }) =>
        (await import("@/api/authors.server")).getAuthor(request, params.id),
      PUT: async ({ request, params }) =>
        (await import("@/api/authors.server")).updateAuthor(request, params.id, false),
      PATCH: async ({ request, params }) =>
        (await import("@/api/authors.server")).updateAuthor(request, params.id, true),
      DELETE: async ({ request, params }) =>
        (await import("@/api/authors.server")).deleteAuthor(request, params.id),
    },
  },
});
