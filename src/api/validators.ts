// Request schemas shared by the API handlers and the forms, so both sides apply the same rules.
import { z } from "zod";
import { BOOK_STATUSES, MIN_PUBLICATION_YEAR } from "@/lib/constants";

const currentYear = () => new Date().getFullYear();

const emptyToNull = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? null : value;

const optionalText = (max: number, label: string) =>
  z.preprocess(
    emptyToNull,
    z.string().trim().max(max, `${label} ${max} belgidan oshmasligi kerak`).nullable().optional(),
  );

const optionalUrl = (label: string) =>
  z.preprocess(
    emptyToNull,
    z
      .string()
      .trim()
      .max(2000, `${label} juda uzun`)
      .regex(/^https?:\/\/\S+$/i, `${label} http:// yoki https:// bilan boshlanishi kerak`)
      .nullable()
      .optional(),
  );

const optionalYear = (label: string, min: number, maxOffset: number) =>
  z.preprocess(
    (value) => {
      const v = emptyToNull(value);
      return typeof v === "string" && /^-?\d+$/.test(v.trim()) ? Number(v) : v;
    },
    z
      .number({ error: `${label} raqam bo'lishi kerak` })
      .int(`${label} butun son bo'lishi kerak`)
      .refine((y) => y >= min && y <= currentYear() + maxOffset, {
        error: () => `${label} ${min} va ${currentYear() + maxOffset} oralig'ida bo'lishi kerak`,
      })
      .nullable()
      .optional(),
  );

export const registerSchema = z
  .object({
    name: z.string({ error: "Ismni kiriting" }).trim().min(2, "Ism kamida 2 ta belgidan iborat bo'lsin").max(120),
    email: z
      .string({ error: "Emailni kiriting" })
      .trim()
      .toLowerCase()
      .min(1, "Emailni kiriting")
      .max(255)
      .regex(/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, "Email formati noto'g'ri"),
    password: z
      .string({ error: "Parolni kiriting" })
      .min(6, "Parol kamida 6 ta belgidan iborat bo'lsin")
      .max(72, "Parol 72 belgidan oshmasligi kerak"),
    confirmPassword: z.string({ error: "Parolni qayta kiriting" }).min(1, "Parolni qayta kiriting"),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ["confirmPassword"],
    error: "Parollar bir xil emas",
  });

export const loginSchema = z.object({
  email: z
    .string({ error: "Emailni kiriting" })
    .trim()
    .toLowerCase()
    .min(1, "Emailni kiriting")
    .regex(/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, "Email formati noto'g'ri"),
  password: z.string({ error: "Parolni kiriting" }).min(1, "Parolni kiriting").max(72),
});

export const authorSchema = z.object({
  first_name: z.string({ error: "Ismni kiriting" }).trim().min(1, "Ismni kiriting").max(100),
  last_name: z.string({ error: "Familiyani kiriting" }).trim().min(1, "Familiyani kiriting").max(100),
  birth_year: optionalYear("Tug'ilgan yil", 1, 0),
  country: optionalText(100, "Davlat nomi"),
  biography: optionalText(5000, "Biografiya"),
  photo_url: optionalUrl("Rasm manzili"),
});

export const bookSchema = z.object({
  title: z.string({ error: "Kitob nomini kiriting" }).trim().min(1, "Kitob nomini kiriting").max(255),
  author_id: z.uuid({ error: "Avtorni tanlang" }),
  isbn: z.preprocess(
    emptyToNull,
    z
      .string()
      .trim()
      .regex(/^(?=(?:[^0-9Xx]*[0-9Xx]){10}(?:(?:[^0-9Xx]*[0-9Xx]){3})?[^0-9Xx]*$)[0-9Xx-]+$/, {
        error: "ISBN 10 yoki 13 ta raqamdan iborat bo'lishi kerak",
      })
      .nullable()
      .optional(),
  ),
  genre: optionalText(100, "Janr"),
  publication_year: optionalYear("Nashr yili", MIN_PUBLICATION_YEAR, 1),
  description: optionalText(5000, "Tavsif"),
  cover_url: optionalUrl("Muqova manzili"),
  status: z.enum(BOOK_STATUSES, { error: "Holat noto'g'ri" }).default("available"),
});

export type FieldError = { field: string; message: string };

export function toFieldErrors(error: z.ZodError): FieldError[] {
  return error.issues.map((issue) => ({
    field: issue.path.map(String).join(".") || "body",
    message: issue.message,
  }));
}
