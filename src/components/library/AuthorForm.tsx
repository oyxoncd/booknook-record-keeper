import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { authorSchema, toFieldErrors } from "@/api/validators";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toErrorMap, type FieldErrors } from "@/lib/form";
import { ApiRequestError, errorMessage } from "@/services/api";
import { authorsApi, queryKeys } from "@/services/library";
import type { Author } from "@/types";
import { Field } from "./bits";

export function AuthorForm({ author, onSaved, onCancel }: { author?: Author; onSaved: (saved: Author) => void; onCancel: () => void }) {
  const queryClient = useQueryClient();
  const [values, setValues] = useState({
    first_name: author?.first_name ?? "",
    last_name: author?.last_name ?? "",
    birth_year: author?.birth_year?.toString() ?? "",
    country: author?.country ?? "",
    biography: author?.biography ?? "",
    photo_url: author?.photo_url ?? "",
  });
  const [errors, setErrors] = useState<FieldErrors>({});

  const set = (key: keyof typeof values, value: string) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!(key in prev)) return prev;
      const { [key]: _removed, ...rest } = prev;
      return rest;
    });
  };

  const save = useMutation({
    mutationFn: (payload: unknown) => (author ? authorsApi.update(author.id, payload) : authorsApi.create(payload)),
    onSuccess: async (result) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.authors }),
        queryClient.invalidateQueries({ queryKey: queryKeys.books }),
        queryClient.invalidateQueries({ queryKey: queryKeys.stats }),
      ]);
      toast.success(result.message ?? "Avtor saqlandi");
      onSaved(result.data);
    },
    onError: (error) => {
      if (error instanceof ApiRequestError && error.errors.length > 0) setErrors(toErrorMap(error.errors));
      toast.error(errorMessage(error));
    },
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const parsed = authorSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(toErrorMap(toFieldErrors(parsed.error)));
      toast.error("Kiritilgan ma'lumotlarni tekshiring");
      return;
    }
    setErrors({});
    save.mutate(parsed.data);
  };

  const invalid = (key: string) => (errors[key] ? { "aria-invalid": true, "aria-describedby": `${key}-error` } : {});

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <div className="grid gap-5 md:grid-cols-2">
        <Field id="first_name" label="Ism" required error={errors["first_name"]}>
          <Input id="first_name" value={values.first_name} onChange={(e) => set("first_name", e.target.value)} maxLength={100} {...invalid("first_name")} />
        </Field>
        <Field id="last_name" label="Familiya" required error={errors["last_name"]}>
          <Input id="last_name" value={values.last_name} onChange={(e) => set("last_name", e.target.value)} maxLength={100} {...invalid("last_name")} />
        </Field>
        <Field id="birth_year" label="Tug'ilgan yil" error={errors["birth_year"]}>
          <Input id="birth_year" inputMode="numeric" value={values.birth_year} onChange={(e) => set("birth_year", e.target.value)} placeholder="Masalan, 1894" {...invalid("birth_year")} />
        </Field>
        <Field id="country" label="Davlati" error={errors["country"]}>
          <Input id="country" value={values.country} onChange={(e) => set("country", e.target.value)} maxLength={100} {...invalid("country")} />
        </Field>
        <div className="md:col-span-2">
          <Field id="photo_url" label="Profil rasmi URL" error={errors["photo_url"]} hint="Ixtiyoriy. Rasmning internetdagi manzili">
            <Input id="photo_url" type="url" value={values.photo_url} onChange={(e) => set("photo_url", e.target.value)} placeholder="https://..." {...invalid("photo_url")} />
          </Field>
        </div>
        <div className="md:col-span-2">
          <Field id="biography" label="Biografiya" error={errors["biography"]}>
            <Textarea id="biography" rows={5} value={values.biography} onChange={(e) => set("biography", e.target.value)} {...invalid("biography")} />
          </Field>
        </div>
      </div>
      <div className="flex flex-wrap justify-end gap-3 border-t pt-5">
        <Button type="button" variant="outline" onClick={onCancel} disabled={save.isPending}>
          Bekor qilish
        </Button>
        <Button type="submit" variant="success" disabled={save.isPending}>
          {save.isPending ? "Saqlanmoqda..." : "Saqlash"}
        </Button>
      </div>
    </form>
  );
}
