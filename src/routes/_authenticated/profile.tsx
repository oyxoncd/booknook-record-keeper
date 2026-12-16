import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { LogOut } from "lucide-react";
import { PageCard } from "@/components/library/bits";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { formatDate, pageHead } from "@/lib/head";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => pageHead("Profil", "Tizimga kirgan foydalanuvchi ma'lumotlari."),
  component: ProfilePage,
});

function ProfilePage() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  if (!user) return null;

  const rows = [
    { label: "Ism", value: user.name },
    { label: "Email", value: user.email },
    { label: "Rol", value: user.role === "admin" ? "Administrator" : user.role },
    { label: "Ro'yxatdan o'tgan sana", value: formatDate(user.created_at) },
  ];

  return (
    <PageCard className="mx-auto max-w-2xl">
      <div className="flex items-center gap-4 border-b p-6">
        <div className="flex size-16 shrink-0 items-center justify-center rounded-full bg-primary font-display text-2xl font-semibold text-primary-foreground">
          {user.name.charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0">
          <p className="truncate font-display text-xl font-semibold">{user.name}</p>
          <p className="truncate text-sm text-muted-foreground">{user.email}</p>
        </div>
      </div>
      <dl className="divide-y px-6">
        {rows.map((row) => (
          <div key={row.label} className="grid gap-1 py-4 sm:grid-cols-[12rem_minmax(0,1fr)]">
            <dt className="text-sm text-muted-foreground">{row.label}</dt>
            <dd className="font-medium break-words text-foreground">{row.value}</dd>
          </div>
        ))}
      </dl>
      <div className="border-t p-6">
        <Button
          variant="destructive"
          onClick={() => {
            signOut();
            void navigate({ to: "/login" });
          }}
        >
          <LogOut /> Chiqish
        </Button>
      </div>
    </PageCard>
  );
}
