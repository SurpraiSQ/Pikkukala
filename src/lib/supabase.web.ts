import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';

// Publishable values only. Database permissions are enforced by Supabase RLS.
// The shared project keeps existing accounts and records available.
const url = process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://tcsswqrcasoitoeatimc.supabase.co';
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_LrpgK5ud4aSvpZNfpDBq4A_dNYAeV-c';
export const configured = /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url) &&
  (key.startsWith('sb_publishable_') || key.startsWith('eyJ'));
export const supabase = configured ? createClient(url, key, {
  auth: { autoRefreshToken:true, persistSession:true, detectSessionInUrl:true },
}) : null;
