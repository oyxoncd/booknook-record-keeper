// Register, login, current user, and the Bearer-token check every protected handler runs.
import bcrypt from "bcryptjs";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { ApiError, PG_UNIQUE_VIOLATION, handle, isUuid, readBody, validate } from "./http.server";
import { signToken, verifyToken } from "./jwt.server";
import { loginSchema, registerSchema } from "./validators";

const USER_COLUMNS = "id, name, email, role, created_at";
const BCRYPT_ROUNDS = 10;

export type PublicUser = { id: string; name: string; email: string; role: string; created_at: string };

/** Throws 401 unless the request carries a valid `Authorization: Bearer <token>` for an existing user. */
export async function requireAuth(request: Request): Promise<PublicUser> {
  const header = request.headers.get("authorization") ?? "";
  const match = /^Bearer\s+(.+)$/i.exec(header);
  const token = match?.[1];
  if (!token) throw new ApiError(401, "Tizimga kirish talab qilinadi");
  const userId = await verifyToken(token);
  if (!isUuid(userId ?? undefined)) {
    throw new ApiError(401, "Token noto'g'ri yoki muddati tugagan");
  }
  const { data, error } = await supabaseAdmin
    .from("users")
    .select(USER_COLUMNS)
    .eq("id", userId as string)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new ApiError(401, "Foydalanuvchi topilmadi");
  return data;
}

export function register(request: Request): Promise<Response> {
  return handle(request, async () => {
    const input = validate(registerSchema, await readBody(request));
    const password_hash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
    const { data, error } = await supabaseAdmin
      .from("users")
      .insert({ name: input.name, email: input.email, password_hash })
      .select(USER_COLUMNS)
      .single();
    if (error) {
      if (error.code === PG_UNIQUE_VIOLATION) {
        throw new ApiError(409, "Bu email bilan foydalanuvchi allaqachon ro'yxatdan o'tgan", [
          { field: "email", message: "Bu email band" },
        ]);
      }
      throw new Error(error.message);
    }
    return {
      status: 201,
      message: "Ro'yxatdan o'tish muvaffaqiyatli yakunlandi",
      data: { token: await signToken(data.id), user: data },
    };
  });
}

export function login(request: Request): Promise<Response> {
  return handle(request, async () => {
    const input = validate(loginSchema, await readBody(request));
    const { data, error } = await supabaseAdmin
      .from("users")
      .select(`${USER_COLUMNS}, password_hash`)
      .eq("email", input.email)
      .maybeSingle();
    if (error) throw new Error(error.message);
    const valid = data ? await bcrypt.compare(input.password, data.password_hash) : false;
    if (!data || !valid) throw new ApiError(401, "Email yoki parol noto'g'ri");
    const { password_hash: _hash, ...user } = data;
    return {
      message: "Tizimga muvaffaqiyatli kirdingiz",
      data: { token: await signToken(user.id), user },
    };
  });
}

export function me(request: Request): Promise<Response> {
  return handle(request, async () => ({ data: await requireAuth(request) }));
}
