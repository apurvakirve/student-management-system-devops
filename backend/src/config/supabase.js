const { createClient } = require('@supabase/supabase-js');
const { supabaseUrl, supabaseAnonKey } = require('./environment');

// Validate required Supabase environment variables before creating the client
if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Missing Supabase configuration. Please set SUPABASE_URL and SUPABASE_ANON_KEY in your .env file.'
  );
}

// Initialize the Supabase client using the public anon/publishable key
const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Optional admin client for user provisioning (requires SUPABASE_SERVICE_ROLE_KEY)
const supabaseAdmin = process.env.SUPABASE_SERVICE_ROLE_KEY
  ? createClient(supabaseUrl, process.env.SUPABASE_SERVICE_ROLE_KEY)
  : null;

/**
 * Safely verifies Supabase connectivity without exposing credentials
 * or requiring any database tables to exist yet.
 *
 * Note: createClient() only constructs a local JS object; it does not
 * make a network request. Calling getSession() performs a lightweight
 * HTTP request to the Supabase project to confirm reachability.
 */
const verifySupabaseConnection = async () => {
  try {
    const { error } = await supabase.auth.getSession();
    if (error) {
      console.warn(`Supabase connectivity check warning: ${error.message}`);
      return false;
    }
    console.log('Supabase client initialized and reachable.');
    return true;
  } catch (err) {
    console.warn(`Supabase connectivity check failed: ${err.message}`);
    return false;
  }
};

module.exports = {
  supabase,
  supabaseAdmin,
  verifySupabaseConnection,
};
