import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  BookOpen,
  BookPlus,
  LayoutDashboard,
  Library,
  LogOut,
  Menu,
  Search,
  UserCircle,
  UserPlus,
  Users,
} from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useAuth } from "@/context/AuthContext";

const NAV_ITEMS = [
  { to: "/dashboard", label: "Bosh sahifa", icon: LayoutDashboard, exact: true },
  { to: "/books", label: "Kitoblar", icon: BookOpen, exact: true },
  { to: "/authors", label: "Avtorlar", icon: Users, exact: true },
  { to: "/books/new", label: "Yangi kitob qo'shish", icon: BookPlus, exact: true },
  { to: "/authors/new", label: "Yangi avtor qo'shish", icon: UserPlus, exact: true },
  { to: "/profile", label: "Profil", icon: UserCircle, exact: true },
] as const;

function pageTitle(pathname: string): string {
  if (pathname.startsWith("/dashboard")) return "Bosh sahifa";
  if (pathname === "/books/new") return "Yangi kitob qo'shish";
  if (pathname === "/authors/new") return "Yangi avtor qo'shish";
  if (/^\/books\/[^/]+\/edit/.test(pathname)) return "Kitobni tahrirlash";
  if (/^\/authors\/[^/]+\/edit/.test(pathname)) return "Avtorni tahrirlash";
  if (/^\/books\/[^/]+/.test(pathname)) return "Kitob tafsilotlari";
  if (/^\/authors\/[^/]+/.test(pathname)) return "Avtor profili";
  if (pathname.startsWith("/books")) return "Kitoblar";
  if (pathname.startsWith("/authors")) return "Avtorlar";
  if (pathname.startsWith("/profile")) return "Profil";
  return "Kutubxona boshqaruvi";
}

function Brand() {
  return (
    <div className="flex items-center gap-3 px-5 py-5">
      <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
        <Library className="size-5" aria-hidden />
      </div>
      <div className="min-w-0">
        <p className="truncate font-display text-base font-semibold text-sidebar-accent-foreground">Kutubxona</p>
        <p className="truncate text-xs text-sidebar-foreground/70">boshqaruvi tizimi</p>
      </div>
    </div>
  );
}

function NavList({ onNavigate, onLogout }: { onNavigate?: () => void; onLogout: () => void }) {
  const base =
    "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-sidebar-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground";
  return (
    <nav aria-label="Asosiy menyu" className="flex flex-1 flex-col gap-1 px-3 pb-4">
      {NAV_ITEMS.map((item) => (
        <Link
          key={item.to}
          to={item.to}
          activeOptions={{ exact: item.exact, includeSearch: false }}
          activeProps={{ className: "bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary" }}
          className={base}
          {...(onNavigate ? { onClick: onNavigate } : {})}
        >
          <item.icon className="size-4 shrink-0" aria-hidden />
          <span className="truncate">{item.label}</span>
        </Link>
      ))}
      <div className="mt-auto border-t border-sidebar-border pt-3">
        <button type="button" onClick={onLogout} className={base}>
          <LogOut className="size-4 shrink-0" aria-hidden />
          Tizimdan chiqish
        </button>
      </div>
    </nav>
  );
}

export function AppLayout({ children }: { children: ReactNode }) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState("");

  const logout = () => {
    setMenuOpen(false);
    signOut();
    void navigate({ to: "/login" });
  };

  const submitSearch = (event: FormEvent) => {
    event.preventDefault();
    const text = query.trim();
    void navigate({ to: "/books", search: text ? { search: text, page: 1 } : { page: 1 } });
  };

  const initials = (user?.name ?? "?")
    .split(/\s+/)
    .map((part) => part.charAt(0))
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-sidebar lg:flex">
        <Brand />
        <NavList onLogout={logout} />
      </aside>

      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="left" className="flex w-72 flex-col border-sidebar-border bg-sidebar p-0 text-sidebar-foreground">
          <SheetHeader className="sr-only">
            <SheetTitle>Menyu</SheetTitle>
            <SheetDescription>Sahifalar ro'yxati</SheetDescription>
          </SheetHeader>
          <Brand />
          <NavList onNavigate={() => setMenuOpen(false)} onLogout={logout} />
        </SheetContent>
      </Sheet>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 border-b bg-card/95 backdrop-blur">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 sm:px-6">
            <Button
              variant="outline"
              size="icon"
              className="shrink-0 lg:hidden"
              onClick={() => setMenuOpen(true)}
              aria-label="Menyuni ochish"
            >
              <Menu />
            </Button>
            <h1 className="min-w-0 flex-1 truncate font-display text-xl font-semibold text-foreground sm:text-2xl">
              {pageTitle(pathname)}
            </h1>
            <form
              role="search"
              onSubmit={submitSearch}
              className="relative order-last w-full sm:order-none sm:w-64 lg:w-80"
            >
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <Input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Kitob, avtor yoki ISBN..."
                aria-label="Kitoblarni qidirish"
                className="bg-background pl-9"
              />
            </form>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="flex shrink-0 items-center gap-2 rounded-full p-1 pr-1 transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden sm:pr-3"
                  aria-label="Foydalanuvchi menyusi"
                >
                  <span className="flex size-9 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                    {initials}
                  </span>
                  <span className="hidden max-w-36 truncate text-sm font-medium sm:block">{user?.name}</span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>
                  <p className="truncate">{user?.name}</p>
                  <p className="truncate text-xs font-normal text-muted-foreground">{user?.email}</p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link to="/profile">
                    <UserCircle /> Profil
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={logout}>
                  <LogOut /> Tizimdan chiqish
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
        <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
