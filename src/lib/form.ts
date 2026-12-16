import type { FieldError } from "@/api/validators";

export type FieldErrors = Record<string, string>;

/** Keeps the first message for each field. */
export function toErrorMap(errors: FieldError[]): FieldErrors {
  const map: FieldErrors = {};
  for (const item of errors) {
    if (!(item.field in map)) map[item.field] = item.message;
  }
  return map;
}
