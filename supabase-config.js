import { createClient } from
    "https://esm.sh/@supabase/supabase-js@2";

export const SUPABASE_URL =
    "https://qftkrjlsjenxygqnstbc.supabase.co";

export const SUPABASE_PUBLISHABLE_KEY =
    "sb_publishable_D5vpBDgPwE-RAsNZtv8fPQ_DLVQAMdz";

export const supabase = createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY,
    {
        auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: true
        }
    }
);