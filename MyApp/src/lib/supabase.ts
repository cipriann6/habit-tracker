import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

// The anon/publishable key is intentionally public — security is enforced by Row Level Security on the DB.
export const SUPABASE_URL = 'https://mjntdnzcbolkbjqslkze.supabase.co';
export const SUPABASE_ANON_KEY = 'sb_publishable_CjY1bZt0UR8yhhUrZW3Cjw_Tx2jjhiz';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
