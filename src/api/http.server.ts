// Shared response helpers: every API answer has the same JSON shape and status codes.
import type { z } from "zod";
import { toFieldErrors, type FieldError } from "./validators";

export class ApiError extends Error {
  status: number;
  errors: FieldError[];
  constructor(status: number, message: string, errors: FieldError[] = []) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

function corsHeaders(request: Request): Record<string, string> {
  // Same-origin by default. CLIENT_URL allows one extra origin (a frontend hosted elsewhere).
  const allowed = process.env["CLIENT_URL"];
  const origin = request.headers.get("origin");
  if (!allowed || !origin || origin !== allowed) return {};
  return {
    "Access-Control-Allow-Origin": allowed,
    "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    Vary: "Origin",
  };
}

function json(request: Request, status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      ...corsHeaders(request),
    },
  });
}

export type ApiResult = { status?: number; message?: string; data?: unknown; extra?: Record<string, unknown> };

/** Runs a handler and turns its result or any thrown error into the standard JSON answer. */
export async function handle(request: Request, fn: () => Promise<ApiResult>): Promise<Response> {
  try {
    const result = await fn();
    return json(request, result.status ?? 200, {
      success: true,
      ...(result.message ? { message: result.message } : {}),
      data: result.data ?? null,
      ...(result.extra ?? {}),
    });
  } catch (error) {
    if (error instanceof ApiError) {
      return json(request, error.status, {
        success: false,
        message: error.message,
        errors: error.errors,
      });
    }
    // Never log request bodies, passwords or tokens: only the error text.
    console.error("[api] kutilmagan xato:", error instanceof Error ? error.message : "unknown");
    return json(request, 500, {
      success: false,
      message: "Serverda kutilmagan xatolik yuz berdi",
      errors: [],
    });
  }
}

export function preflight(request: Request): Response {
  return new Response(null, { status: 204, headers: corsHeaders(request) });
}

export async function readBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new ApiError(400, "So'rov tanasi to'g'ri JSON formatida bo'lishi kerak");
  }
}

export function validate<T extends z.ZodType>(schema: T, body: unknown): z.output<T> {
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    throw new ApiError(400, "Kiritilgan ma'lumotlarni tekshiring", toFieldErrors(parsed.error));
  }
  return parsed.data;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (value: string | undefined): value is string => !!value && UUID_RE.test(value);

/** Postgres error codes the handlers translate into HTTP statuses. */
export const PG_UNIQUE_VIOLATION = "23505";
export const PG_FOREIGN_KEY_VIOLATION = "23503";
