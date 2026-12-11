const endpoint = (summary, statusCode, description) => ({
  summary,
  responses: { [statusCode]: { description } },
});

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
      get: endpoint('Health check', 200, 'Server is running'),
    },
    '/api/auth/login': {
      post: endpoint('Login (Admin, Faculty, Student)', 200, 'JWT token returned'),
    },
    '/api/students': {
      get: endpoint('List/search/filter students (Admin)', 200, 'Paginated students'),
      post: endpoint('Register student (Admin)', 201, 'Student registered'),
    },
    '/api/courses': {
      get: endpoint('List courses (Role-filtered)', 200, 'Course list'),
      post: endpoint('Create course (Admin)', 201, 'Course created'),
    },
    '/api/enrolments': {
      get: endpoint('List enrolments (Role-filtered)', 200, 'Enrolment list'),
      post: endpoint('Enrol student in course (Admin)', 201, 'Enrolled'),
    },
    '/api/academic-records': {
      get: endpoint('List academic records (Role-filtered)', 200, 'Academic records'),
      post: endpoint('Create academic record (Admin/Faculty)', 201, 'Record created'),
    },
    '/api/dashboard/admin': {
      get: endpoint('Admin dashboard summary', 200, 'Admin metrics'),
    },
    '/api/dashboard/faculty': {
      get: endpoint('Faculty dashboard summary', 200, 'Faculty metrics'),
    },
    '/api/dashboard/student': {
      get: endpoint('Student dashboard summary', 200, 'Student metrics'),
    },
  },
};

module.exports = swaggerDocument;
