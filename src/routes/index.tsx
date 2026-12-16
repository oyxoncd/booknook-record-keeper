import { createFileRoute, redirect } from "@tanstack/react-router";
import { pageHead } from "@/lib/head";

// "/" only forwards: the dashboard checks the session and sends guests to /login.
export const Route = createFileRoute("/")({
  head: () => pageHead("Bosh sahifa", "Kutubxonadagi kitoblar va avtorlarni boshqarish tizimi."),
  beforeLoad: () => {
    throw redirect({ to: "/dashboard" });
  },
});
