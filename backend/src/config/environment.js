const dotenv = require('dotenv');

// Load environment variables from .env file into process.env
dotenv.config();

const environment = {
  port: process.env.PORT || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  corsOrigins: (process.env.CORS_ORIGINS || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  supabaseUrl: process.env.SUPABASE_URL,
  supabaseAnonKey: process.env.SUPABASE_ANON_KEY,
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
  initialStudentPassword: process.env.INITIAL_STUDENT_PASSWORD,
  initialFacultyPassword: process.env.INITIAL_FACULTY_PASSWORD,
};

module.exports = environment;
