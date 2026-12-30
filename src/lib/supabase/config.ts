export const supabaseConfig = {
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, ""),
  url:
    process.env.NEXT_PUBLIC_SUPABASE_URL ??
    "https://yjttwjfebqtnlpdtkrdu.supabase.co",
  anonKey:
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    "sb_publishable_t2MSGrwSQD4zU4ku8a3dFw_JKorM7v7",
};
