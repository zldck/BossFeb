import { createClient } from "@supabase/supabase-js";
import { supabaseConfig } from "@/lib/supabase/config";

export function createServerClient() {
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    supabaseConfig.anonKey;

  if (!supabaseConfig.url || !key) return null;
  return createClient(supabaseConfig.url, key);
}

