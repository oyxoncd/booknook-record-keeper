import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/dashboard/stats")({
  server: {
    handlers: {
      OPTIONS: async ({ request }) => (await import("@/api/http.server")).preflight(request),
      GET: async ({ request }) => (await import("@/api/dashboard.server")).stats(request),
    },
  },
});
