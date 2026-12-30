import { createClient } from "@supabase/supabase-js";
import { supabaseConfig } from "@/lib/supabase/config";

export function createBrowserClient() {
  if (!supabaseConfig.url || !supabaseConfig.anonKey) return null;
  return createClient(supabaseConfig.url, supabaseConfig.anonKey);
}

