import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/auth/me")({
  server: {
    handlers: {
      OPTIONS: async ({ request }) => (await import("@/api/http.server")).preflight(request),
      GET: async ({ request }) => (await import("@/api/auth.server")).me(request),
    },
  },
});
