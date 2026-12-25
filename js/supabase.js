import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = "https://ezgnjccqhqgomiopdokd.supabase.co";
const SUPABASE_KEY = "sb_publishable_V7p3d_IRzLHbr7JlG3dYwg_CnwBqYdi";

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true
  }
});
