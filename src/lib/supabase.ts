
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://neexvcumkcjoieofhcvy.supabase.co';
const supabaseAnonKey = 'sb_publishable_DdwGZLtrg1Ih82CnvSKFFA_av1f5WHM';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});
