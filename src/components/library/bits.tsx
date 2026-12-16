import { BookOpen, UserRound } from "lucide-react";
import { useState, type ReactNode } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import { STATUS_LABELS, type BookStatus } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function StatusBadge({ status }: { status: BookStatus }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        status === "available"
          ? "bg-success-soft text-success-soft-foreground"
          : "bg-warning-soft text-warning-soft-foreground",
      )}
    >
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      {STATUS_LABELS[status]}
    </span>
  );
}

/** Cover image with a book-icon fallback when there is no image or it fails to load. */
export function BookCover({ url, title, className }: { url: string | null; title: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (url && !failed) {
    return (
      <img
        src={url}
        alt={`${title} muqovasi`}
        loading="lazy"
        onError={() => setFailed(true)}
        className={cn("rounded-md border bg-muted object-cover", className)}
      />
    );
  }
  return (
    <div
      aria-hidden
      className={cn("flex items-center justify-center rounded-md border bg-accent text-primary", className)}
    >
      <BookOpen className="size-1/2 max-h-10 max-w-10" />
    </div>
  );
}

export function AuthorAvatar({ url, name, className }: { url: string | null; name: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (url && !failed) {
    return (
      <img
        src={url}
        alt={name}
        loading="lazy"
        onError={() => setFailed(true)}
        className={cn("rounded-full border bg-muted object-cover", className)}
      />
    );
  }
  return (
    <div aria-hidden className={cn("flex items-center justify-center rounded-full bg-accent text-primary", className)}>
      <UserRound className="size-1/2" />
    </div>
  );
}

export function Field({
  id,
  label,
  required,
  error,
  hint,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  error?: string | undefined;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>
        {label}
        {required ? <span className="text-destructive"> *</span> : null}
      </Label>
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "O'chirish",
  pending,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: ReactNode;
  confirmLabel?: string;
  pending?: boolean;
  onConfirm: () => void;
}) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div>{description}</div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Bekor qilish</AlertDialogCancel>
          <AlertDialogAction
            disabled={pending}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            onClick={(event) => {
              event.preventDefault();
              onConfirm();
            }}
          >
            {pending ? "O'chirilmoqda..." : confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function PageCard({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cn("rounded-xl border bg-card shadow-card", className)}>{children}</section>;
}

export const fullName = (a: { first_name: string; last_name: string } | null | undefined) =>
  a ? `${a.first_name} ${a.last_name}` : "Noma'lum avtor";
