/* Deployment settings, filled in by tools/build-site.js from the environment (SUPABASE_URL, SUPABASE_ANON_KEY).
 * The anon key is meant to be public: access control is Row Level Security (supabase/migrations). Never put the service-role key here. */
window.HNX_CONFIG = {
  supabaseUrl: 'https://ygpvvbvsjoumaquelafd.supabase.co',
  supabaseAnonKey: 'sb_publishable_Mr8-2o6HCYk9sqFNJW8EsA_3VXCeBMo',
  storageKey: 'hnx-auth',
  staticBase: '/site-data',
  emailDomain: 'hanzii-app.invalid',   // accounts are created as <username>@<emailDomain> in Supabase Auth
  timeZone: 'Asia/Ho_Chi_Minh'         // day boundary for hearts / reward chest
};
