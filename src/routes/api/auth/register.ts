import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/auth/register")({
  server: {
    handlers: {
      OPTIONS: async ({ request }) => (await import("@/api/http.server")).preflight(request),
      POST: async ({ request }) => (await import("@/api/auth.server")).register(request),
    },
  },
});
