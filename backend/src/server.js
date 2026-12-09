const express = require('express');
const cors = require('cors');
const { port, nodeEnv } = require('./config/environment');
const { verifySupabaseConnection } = require('./config/supabase');
const healthRoutes = require('./routes/health.routes');
const authRoutes = require('./routes/auth.routes');
const studentRoutes = require('./routes/student.routes');
const personalDetailsRoutes = require('./routes/personal-details.routes');
const courseRoutes = require('./routes/course.routes');
const facultyCourseRoutes = require('./routes/faculty-course.routes');
const enrolmentRoutes = require('./routes/enrolment.routes');
const academicRecordRoutes = require('./routes/academic-record.routes');
const errorHandler = require('./middleware/error.middleware');

const app = express();

// Core middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/students/:id', personalDetailsRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/faculty-courses', facultyCourseRoutes);
app.use('/api/enrolments', enrolmentRoutes);
app.use('/api/academic-records', academicRecordRoutes);

// Handle undefined routes
app.use((req, res, next) => {
  const error = new Error(`Route not found: ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
});

// Centralized error-handling middleware (must be registered last)
app.use(errorHandler);

// Start server only when run directly (allows Supertest to import app cleanly)
if (require.main === module) {
  app.listen(port, async () => {
    console.log(`Server running in ${nodeEnv} mode on http://localhost:${port}`);
    await verifySupabaseConnection();
  });
}

module.exports = app;
