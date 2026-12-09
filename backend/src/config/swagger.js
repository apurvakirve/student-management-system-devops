const swaggerDocument = {
  openapi: '3.0.0',
  info: {
    title: 'Student Management System API',
    version: '1.0.0',
    description: 'REST API for Student Management System (Phases 1-7)',
  },
  servers: [{ url: 'http://localhost:5000', description: 'Local Development Server' }],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
  },
  security: [{ bearerAuth: [] }],
  paths: {
    '/health': {
      get: { summary: 'Health check', responses: { 200: { description: 'Server is running' } } },
    },
    '/api/auth/login': {
      post: { summary: 'Login (Admin, Faculty, Student)', responses: { 200: { description: 'JWT token returned' } } },
    },
    '/api/students': {
      get: { summary: 'List/search/filter students (Admin)', responses: { 200: { description: 'Paginated students' } } },
      post: { summary: 'Register student (Admin)', responses: { 201: { description: 'Student registered' } } },
    },
    '/api/courses': {
      get: { summary: 'List courses (Role-filtered)', responses: { 200: { description: 'Course list' } } },
      post: { summary: 'Create course (Admin)', responses: { 201: { description: 'Course created' } } },
    },
    '/api/enrolments': {
      get: { summary: 'List enrolments (Role-filtered)', responses: { 200: { description: 'Enrolment list' } } },
      post: { summary: 'Enrol student in course (Admin)', responses: { 201: { description: 'Enrolled' } } },
    },
    '/api/academic-records': {
      get: { summary: 'List academic records (Role-filtered)', responses: { 200: { description: 'Academic records' } } },
      post: { summary: 'Create academic record (Admin/Faculty)', responses: { 201: { description: 'Record created' } } },
    },
    '/api/dashboard/admin': {
      get: { summary: 'Admin dashboard summary', responses: { 200: { description: 'Admin metrics' } } },
    },
    '/api/dashboard/faculty': {
      get: { summary: 'Faculty dashboard summary', responses: { 200: { description: 'Faculty metrics' } } },
    },
    '/api/dashboard/student': {
      get: { summary: 'Student dashboard summary', responses: { 200: { description: 'Student metrics' } } },
    },
  },
};

module.exports = swaggerDocument;
