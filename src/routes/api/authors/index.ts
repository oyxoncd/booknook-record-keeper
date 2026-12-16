import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/authors/")({
  server: {
    handlers: {
      OPTIONS: async ({ request }) => (await import("@/api/http.server")).preflight(request),
      GET: async ({ request }) => (await import("@/api/authors.server")).listAuthors(request),
      POST: async ({ request }) => (await import("@/api/authors.server")).createAuthor(request),
    },
  },
});
