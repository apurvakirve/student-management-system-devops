const { createClient } = require('@supabase/supabase-js');
const { AsyncLocalStorage } = require('async_hooks');
const { supabaseUrl, supabaseAnonKey, supabaseServiceRoleKey } = require('./environment');

// Validate required Supabase environment variables before creating the client
if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Missing Supabase configuration. Please set SUPABASE_URL and SUPABASE_ANON_KEY in your .env file.'
  );
}

const clientOptions = {
  auth: {
    autoRefreshToken: false,
    detectSessionInUrl: false,
    persistSession: false,
  },
};
const anonymousClient = createClient(supabaseUrl, supabaseAnonKey, clientOptions);
const requestClients = new AsyncLocalStorage();

const supabase = new Proxy(anonymousClient, {
  get(target, property) {
    const requestClient = requestClients.getStore();
    const client = requestClient && ['from', 'rpc', 'storage'].includes(property)
      ? requestClient
      : target;
    const value = Reflect.get(client, property, client);
    return typeof value === 'function' ? value.bind(client) : value;
  },
});

const createUserSupabaseClient = (accessToken) =>
  createClient(supabaseUrl, supabaseAnonKey, {
    ...clientOptions,
    global: {
      headers: { Authorization: `Bearer ${accessToken}` },
    },
  });

let adminClient;
const getAdminSupabaseClient = () => {
  if (!supabaseServiceRoleKey) {
    const error = new Error('SUPABASE_SERVICE_ROLE_KEY is required for account provisioning and password updates.');
    error.statusCode = 503;
    throw error;
  }
  if (!adminClient) {
    adminClient = createClient(supabaseUrl, supabaseServiceRoleKey, clientOptions);
  }
  return adminClient;
};

const runWithSupabaseClient = (client, callback) => requestClients.run(client, callback);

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
    const { error } = await anonymousClient.auth.getSession();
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
  createUserSupabaseClient,
  getAdminSupabaseClient,
  runWithSupabaseClient,
  verifySupabaseConnection,
};
