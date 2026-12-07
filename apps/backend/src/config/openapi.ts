export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'LocalLink Marketplace API',
    version: '1.0.0',
    description:
      'REST API for LocalLink — Hyperlocal Service Discovery and Booking Marketplace (Maharashtra, India).',
  },
  servers: [{ url: '/api/v1', description: 'API v1' }],
  components: {
    securitySchemes: {
      cookieAuth: { type: 'apiKey', in: 'cookie', name: 'll_access_token' },
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
  },
  paths: {
    '/health': {
      get: {
        summary: 'Health check',
        responses: { '200': { description: 'Service and database healthy' } },
      },
    },
    '/auth/register/customer': {
      post: { summary: 'Register customer account', responses: { '201': { description: 'Created' } } },
    },
    '/auth/register/provider': {
      post: { summary: 'Register service provider account', responses: { '201': { description: 'Created' } } },
    },
    '/auth/login': {
      post: { summary: 'Sign in with email and password', responses: { '200': { description: 'Authenticated' } } },
    },
    '/auth/me': {
      get: { summary: 'Get authenticated user profile', responses: { '200': { description: 'Current user' } } },
    },
    '/categories': {
      get: { summary: 'List active service categories', responses: { '200': { description: 'Category list' } } },
    },
    '/providers': {
      get: { summary: 'Search and filter service providers', responses: { '200': { description: 'Paginated providers' } } },
    },
    '/services': {
      get: { summary: 'Search services', responses: { '200': { description: 'Paginated services' } } },
      post: { summary: 'Create service listing (PROVIDER)', responses: { '201': { description: 'Created' } } },
    },
    '/bookings': {
      get: { summary: 'List user bookings', responses: { '200': { description: 'Paginated bookings' } } },
      post: { summary: 'Create booking (CUSTOMER)', responses: { '201': { description: 'Created' } } },
    },
    '/subscriptions/plans': {
      get: { summary: 'List active subscription plans', responses: { '200': { description: 'Plans' } } },
    },
    '/subscriptions/order': {
      post: { summary: 'Create subscription payment order (PROVIDER)', responses: { '201': { description: 'Order created' } } },
    },
    '/admin/dashboard': {
      get: { summary: 'Admin KPI dashboard and charts (ADMIN)', responses: { '200': { description: 'Dashboard data' } } },
    },
  },
};
