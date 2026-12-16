import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { requireAuth } from "./auth.server";
import { handle } from "./http.server";

export function stats(request: Request): Promise<Response> {
  return handle(request, async () => {
    await requireAuth(request);
    const { data, error } = await supabaseAdmin.rpc("dashboard_stats");
    if (error) throw new Error(error.message);
    return { data };
  });
}
