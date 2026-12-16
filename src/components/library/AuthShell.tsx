import { Library } from "lucide-react";
import type { ReactNode } from "react";

/** Shared frame for the login and register pages. */
export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-sidebar p-12 text-sidebar-foreground lg:flex">
        <div className="flex items-center gap-3">
          <div className="flex size-11 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
            <Library className="size-6" aria-hidden />
          </div>
          <p className="font-display text-xl font-semibold text-sidebar-accent-foreground">Kutubxona boshqaruvi</p>
        </div>
        <div>
          <p className="font-display text-4xl leading-tight font-semibold text-sidebar-accent-foreground">
            Kitoblar va avtorlar — bitta tartibli javonda.
          </p>
          <p className="mt-4 max-w-md text-sidebar-foreground/80">
            Kitob qo'shing, qidiring, holatini kuzating va avtorlar bilan bog'lang. Barcha ma'lumotlar xavfsiz
            saqlanadi.
          </p>
        </div>
        <div aria-hidden className="flex items-end gap-2">
          {[64, 96, 80, 112, 72, 100, 88, 60, 104].map((height, index) => (
            <span
              key={index}
              className={index % 3 === 0 ? "w-6 rounded-t-sm bg-sidebar-primary" : "w-6 rounded-t-sm bg-sidebar-accent"}
              style={{ height }}
            />
          ))}
        </div>
      </div>
      <div className="flex items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Library className="size-5" aria-hidden />
            </div>
            <p className="font-display text-lg font-semibold">Kutubxona boshqaruvi</p>
          </div>
          <h1 className="font-display text-3xl font-semibold text-foreground">{title}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </div>
      </div>
    </div>
  );
}
