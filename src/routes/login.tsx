import { useMutation } from "@tanstack/react-query";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { loginSchema, toFieldErrors } from "@/api/validators";
import { AuthShell } from "@/components/library/AuthShell";
import { Field } from "@/components/library/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/AuthContext";
import { toErrorMap, type FieldErrors } from "@/lib/form";
import { pageHead } from "@/lib/head";
import { ApiRequestError, errorMessage } from "@/services/api";
import { authApi } from "@/services/library";

export const Route = createFileRoute("/login")({
  head: () => pageHead("Tizimga kirish", "Kutubxona boshqaruvi tizimiga email va parol bilan kiring."),
  component: LoginPage,
});

function LoginPage() {
  const { status, signIn } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (status === "authenticated") void navigate({ to: "/dashboard", replace: true });
  }, [status, navigate]);

  const login = useMutation({
    mutationFn: authApi.login,
    onSuccess: (result) => signIn(result),
    onError: (error) => {
      if (error instanceof ApiRequestError && error.errors.length > 0) setErrors(toErrorMap(error.errors));
      setFormError(errorMessage(error));
    },
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setErrors(toErrorMap(toFieldErrors(parsed.error)));
      return;
    }
    setErrors({});
    login.mutate(parsed.data);
  };

  return (
    <AuthShell title="Tizimga kirish" subtitle="Davom etish uchun email va parolingizni kiriting.">
      <form onSubmit={submit} noValidate className="space-y-5">
        {formError ? (
          <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {formError}
          </p>
        ) : null}
        <Field id="email" label="Email" required error={errors["email"]}>
          <Input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="siz@example.com" />
        </Field>
        <Field id="password" label="Parol" required error={errors["password"]}>
          <Input id="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        <Button type="submit" className="w-full" size="lg" disabled={login.isPending || status === "loading"}>
          {login.isPending ? "Kirilmoqda..." : "Kirish"}
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Hisobingiz yo'qmi?{" "}
        <Link to="/register" className="font-semibold text-primary underline-offset-4 hover:underline">
          Ro'yxatdan o'tish
        </Link>
      </p>
    </AuthShell>
  );
}
