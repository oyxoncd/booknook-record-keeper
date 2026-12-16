import { useMutation } from "@tanstack/react-query";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { registerSchema, toFieldErrors } from "@/api/validators";
import { AuthShell } from "@/components/library/AuthShell";
import { Field } from "@/components/library/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/AuthContext";
import { toErrorMap, type FieldErrors } from "@/lib/form";
import { pageHead } from "@/lib/head";
import { ApiRequestError, errorMessage } from "@/services/api";
import { authApi } from "@/services/library";

export const Route = createFileRoute("/register")({
  head: () => pageHead("Ro'yxatdan o'tish", "Kutubxona boshqaruvi tizimida yangi hisob yarating."),
  component: RegisterPage,
});

function RegisterPage() {
  const { status, signIn } = useAuth();
  const navigate = useNavigate();
  const [values, setValues] = useState({ name: "", email: "", password: "", confirmPassword: "" });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (status === "authenticated") void navigate({ to: "/dashboard", replace: true });
  }, [status, navigate]);

  const register = useMutation({
    mutationFn: authApi.register,
    onSuccess: (result) => signIn(result),
    onError: (error) => {
      if (error instanceof ApiRequestError && error.errors.length > 0) setErrors(toErrorMap(error.errors));
      setFormError(errorMessage(error));
    },
  });

  const set = (key: keyof typeof values, value: string) => setValues((prev) => ({ ...prev, [key]: value }));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    const parsed = registerSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(toErrorMap(toFieldErrors(parsed.error)));
      return;
    }
    setErrors({});
    register.mutate(parsed.data);
  };

  return (
    <AuthShell title="Ro'yxatdan o'tish" subtitle="Yangi hisob yarating va kutubxonani boshqarishni boshlang.">
      <form onSubmit={submit} noValidate className="space-y-5">
        {formError ? (
          <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {formError}
          </p>
        ) : null}
        <Field id="name" label="Ism" required error={errors["name"]}>
          <Input id="name" autoComplete="name" value={values.name} onChange={(e) => set("name", e.target.value)} />
        </Field>
        <Field id="email" label="Email" required error={errors["email"]}>
          <Input id="email" type="email" autoComplete="email" value={values.email} onChange={(e) => set("email", e.target.value)} placeholder="siz@example.com" />
        </Field>
        <Field id="password" label="Parol" required error={errors["password"]} hint="Kamida 6 ta belgi">
          <Input id="password" type="password" autoComplete="new-password" value={values.password} onChange={(e) => set("password", e.target.value)} />
        </Field>
        <Field id="confirmPassword" label="Parolni qayta kiriting" required error={errors["confirmPassword"]}>
          <Input id="confirmPassword" type="password" autoComplete="new-password" value={values.confirmPassword} onChange={(e) => set("confirmPassword", e.target.value)} />
        </Field>
        <Button type="submit" className="w-full" size="lg" disabled={register.isPending || status === "loading"}>
          {register.isPending ? "Yuborilmoqda..." : "Ro'yxatdan o'tish"}
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Hisobingiz bormi?{" "}
        <Link to="/login" className="font-semibold text-primary underline-offset-4 hover:underline">
          Kirish
        </Link>
      </p>
    </AuthShell>
  );
}
