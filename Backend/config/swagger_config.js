import { PORT } from './env_config.js';
import { VALID_PERMISSION_KEYS, VALID_ROLE_NAMES } from './rbac_config.js';
import { VALID_TICKET_PRIORITIES, VALID_TICKET_STATUSES } from './ticket_config.js';

const errorResponseRef = {
  $ref: '#/components/schemas/ErrorResponse',
};

const jsonContent = (schema) => ({
  'application/json': {
    schema,
  },
});

const protectedSecurity = [{ bearerAuth: [] }, { cookieAuth: [] }];

export const swaggerSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Tenant Management API',
    version: '1.0.0',
    description:
      'Multi-tenant support ticket management API with RBAC, per-user permissions, SSE real-time updates, and SLA background alerts.',
  },
  servers: [
    {
      url: `http://localhost:${PORT}`,
      description: 'Local Development Server',
    },
  ],
  tags: [
    { name: 'Health', description: 'Server health check' },
    { name: 'Auth', description: 'Signup, login, logout, and current session' },
    { name: 'Members', description: 'Admin member management and per-user permissions' },
    { name: 'Tickets', description: 'Ticket creation, filtering, pagination, and updates' },
    { name: 'Comments', description: 'Ticket comments' },
    { name: 'Organization', description: 'Organization SLA settings' },
    { name: 'Events', description: 'Real-time Server-Sent Events (SSE)' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
      cookieAuth: {
        type: 'apiKey',
        in: 'cookie',
        name: 'token',
      },
    },
    schemas: {
      SuccessResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          statusCode: { type: 'integer', example: 200 },
          message: { type: 'string', example: 'Request completed successfully' },
          data: { type: 'object', nullable: true },
          meta: { type: 'object', nullable: true },
        },
      },
      ErrorResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          statusCode: { type: 'integer', example: 400 },
          message: { type: 'string', example: 'Validation failed' },
          error: {
            type: 'object',
            properties: {
              code: { type: 'string', example: 'VALIDATION_ERROR' },
              details: { nullable: true },
            },
          },
        },
      },
      SignupRequest: {
        type: 'object',
        required: ['organizationName', 'name', 'email', 'password'],
        properties: {
          organizationName: { type: 'string', example: 'Gamma Tech' },
          name: { type: 'string', example: 'Gamma Admin' },
          email: { type: 'string', format: 'email', example: 'admin@gamma.com' },
          password: { type: 'string', minLength: 6, example: 'Password123!' },
        },
      },
      LoginRequest: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', format: 'email', example: 'admin@acme.com' },
          password: { type: 'string', example: 'Password123!' },
          organizationId: { type: 'string', example: '' },
        },
      },
      AddMemberRequest: {
        type: 'object',
        required: ['name', 'email', 'password', 'role'],
        properties: {
          name: { type: 'string', example: 'Support Agent' },
          email: { type: 'string', format: 'email', example: 'newagent@acme.com' },
          password: { type: 'string', minLength: 6, example: 'Password123!' },
          role: { type: 'string', enum: VALID_ROLE_NAMES, example: 'agent' },
        },
      },
      UpdateMemberRoleRequest: {
        type: 'object',
        required: ['role'],
        properties: {
          role: { type: 'string', enum: VALID_ROLE_NAMES, example: 'viewer' },
        },
      },
      UpdateMemberPermissionsRequest: {
        type: 'object',
        required: ['permissions'],
        properties: {
          permissions: {
            type: 'array',
            items: { type: 'string', enum: VALID_PERMISSION_KEYS },
            example: ['ticket:view', 'comment:view', 'ticket:create', 'comment:create'],
          },
        },
      },
      CreateTicketRequest: {
        type: 'object',
        required: ['title', 'description'],
        properties: {
          title: { type: 'string', example: 'Payment webhook timeout' },
          description: { type: 'string', example: 'Webhook requests time out after 10 seconds.' },
          priority: { type: 'string', enum: VALID_TICKET_PRIORITIES, example: 'high' },
          assigneeId: { type: 'string', nullable: true, example: null },
        },
      },
      UpdateTicketRequest: {
        type: 'object',
        properties: {
          status: { type: 'string', enum: VALID_TICKET_STATUSES, example: 'in_progress' },
          priority: { type: 'string', enum: VALID_TICKET_PRIORITIES, example: 'urgent' },
          assigneeId: { type: 'string', nullable: true, example: null },
          title: { type: 'string' },
          description: { type: 'string' },
        },
      },
      CreateCommentRequest: {
        type: 'object',
        required: ['message'],
        properties: {
          message: { type: 'string', example: 'Investigating this ticket now.' },
        },
      },
      UpdateOrgSettingsRequest: {
        type: 'object',
        required: ['slaTimeLimitMinutes'],
        properties: {
          slaTimeLimitMinutes: { type: 'number', minimum: 0.1, maximum: 10080, example: 1 },
        },
      },
    },
  },
  paths: {
    '/': {
      get: {
        tags: ['Health'],
        summary: 'API health check',
        responses: {
          200: {
            description: 'API is running',
            content: jsonContent({ $ref: '#/components/schemas/SuccessResponse' }),
          },
        },
      },
    },
    '/api/auth/signup': {
      post: {
        tags: ['Auth'],
        summary: 'Sign up and create a new organization with the user as Admin',
        requestBody: {
          required: true,
          content: jsonContent({ $ref: '#/components/schemas/SignupRequest' }),
        },
        responses: {
          201: {
            description: 'Organization and admin created',
            content: jsonContent({ $ref: '#/components/schemas/SuccessResponse' }),
          },
          400: { description: 'Validation error', content: jsonContent(errorResponseRef) },
          409: { description: 'Email already registered', content: jsonContent(errorResponseRef) },
        },
      },
    },
    '/api/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Log in with email and password',
        requestBody: {
          required: true,
          content: jsonContent({ $ref: '#/components/schemas/LoginRequest' }),
        },
        responses: {
          200: {
            description: 'Logged in successfully (sets token cookie and returns JWT)',
            content: jsonContent({ $ref: '#/components/schemas/SuccessResponse' }),
          },
          401: { description: 'Invalid credentials', content: jsonContent(errorResponseRef) },
          403: { description: 'No active membership', content: jsonContent(errorResponseRef) },
        },
      },
    },
    '/api/auth/logout': {
      post: {
        tags: ['Auth'],
        summary: 'Log out and clear auth cookie',
        responses: {
          200: {
            description: 'Logged out successfully',
            content: jsonContent({ $ref: '#/components/schemas/SuccessResponse' }),
          },
        },
      },
    },
    '/api/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Get current authenticated user, organization, role, and permissions',
        security: protectedSecurity,
        responses: {
          200: {
            description: 'Current session fetched',
            content: jsonContent({ $ref: '#/components/schemas/SuccessResponse' }),
          },
          401: {
            description: 'Unauthorized or session expired',
            content: jsonContent(errorResponseRef),
          },
        },
      },
    },
    '/api/members': {
      get: {
        tags: ['Members'],
        summary: 'List organization members, roles, and permissions (Admin only: member:manage)',
        security: protectedSecurity,
        responses: {
          200: {
            description: 'Members fetched',
            content: jsonContent({ $ref: '#/components/schemas/SuccessResponse' }),
          },
          401: { description: 'Unauthorized', content: jsonContent(errorResponseRef) },
          403: { description: 'Forbidden', content: jsonContent(errorResponseRef) },
        },
      },
      post: {
        tags: ['Members'],
        summary: 'Add a member with a role (Admin only: member:manage)',
        security: protectedSecurity,
        requestBody: {
          required: true,
          content: jsonContent({ $ref: '#/components/schemas/AddMemberRequest' }),
        },
        responses: {
          201: {
            description: 'Member added',
            content: jsonContent({ $ref: '#/components/schemas/SuccessResponse' }),
          },
          400: { description: 'Validation error', content: jsonContent(errorResponseRef) },
          403: { description: 'Forbidden', content: jsonContent(errorResponseRef) },
          409: { description: 'Member already exists', content: jsonContent(errorResponseRef) },
        },
      },
    },
    '/api/members/{memberId}/role': {
      patch: {
        tags: ['Members'],
        summary: 'Change a member role (Admin only: member:manage)',
        security: protectedSecurity,
        parameters: [
          {
            name: 'memberId',
            in: 'path',
            required: true,
            schema: { type: 'string' },
          },
        ],
        requestBody: {
          required: true,
          content: jsonContent({ $ref: '#/components/schemas/UpdateMemberRoleRequest' }),
        },
        responses: {
          200: {
            description: 'Role updated',
            content: jsonContent({ $ref: '#/components/schemas/SuccessResponse' }),
          },
          400: { description: 'Validation error', content: jsonContent(errorResponseRef) },
          403: {
            description: 'Forbidden or role transition disallowed',
            content: jsonContent(errorResponseRef),
          },
          404: { description: 'Member not found', content: jsonContent(errorResponseRef) },
        },
      },
    },
    '/api/members/{memberId}/permissions': {
      put: {
        tags: ['Members'],
        summary: 'Update per-user assigned permissions (Admin only: member:manage)',
        security: protectedSecurity,
        parameters: [
          {
            name: 'memberId',
            in: 'path',
            required: true,
            schema: { type: 'string' },
          },
        ],
        requestBody: {
          required: true,
          content: jsonContent({ $ref: '#/components/schemas/UpdateMemberPermissionsRequest' }),
        },
        responses: {
          200: {
            description: 'Permissions updated',
            content: jsonContent({ $ref: '#/components/schemas/SuccessResponse' }),
          },
          400: { description: 'Validation error', content: jsonContent(errorResponseRef) },
          403: { description: 'Forbidden', content: jsonContent(errorResponseRef) },
          404: { description: 'Member not found', content: jsonContent(errorResponseRef) },
        },
      },
    },
    '/api/members/{memberId}': {
      delete: {
        tags: ['Members'],
        summary: 'Remove a member from the organization (Admin only: member:manage)',
        security: protectedSecurity,
        parameters: [
          {
            name: 'memberId',
            in: 'path',
            required: true,
            schema: { type: 'string' },
          },
        ],
        responses: {
          200: {
            description: 'Member removed',
            content: jsonContent({ $ref: '#/components/schemas/SuccessResponse' }),
          },
          400: {
            description: 'Cannot remove self or last admin',
            content: jsonContent(errorResponseRef),
          },
          403: { description: 'Forbidden', content: jsonContent(errorResponseRef) },
          404: { description: 'Member not found', content: jsonContent(errorResponseRef) },
        },
      },
    },
    '/api/tickets/assignees': {
      get: {
        tags: ['Tickets'],
        summary: 'List active organization members for ticket assignment/filtering (ticket:view)',
        security: protectedSecurity,
        responses: {
          200: {
            description: 'Assignees fetched',
            content: jsonContent({ $ref: '#/components/schemas/SuccessResponse' }),
          },
          403: { description: 'Forbidden', content: jsonContent(errorResponseRef) },
        },
      },
    },
    '/api/tickets': {
      get: {
        tags: ['Tickets'],
        summary:
          'List tickets with status, priority, assignee filters and pagination (ticket:view)',
        security: protectedSecurity,
        parameters: [
          {
            name: 'status',
            in: 'query',
            required: false,
            schema: { type: 'string', enum: VALID_TICKET_STATUSES },
          },
          {
            name: 'priority',
            in: 'query',
            required: false,
            schema: { type: 'string', enum: VALID_TICKET_PRIORITIES },
          },
          {
            name: 'assigneeId',
            in: 'query',
            required: false,
            description: 'User ObjectId or "unassigned"',
            schema: { type: 'string' },
          },
          {
            name: 'page',
            in: 'query',
            required: false,
            schema: { type: 'integer', minimum: 1, default: 1 },
          },
          {
            name: 'limit',
            in: 'query',
            required: false,
            schema: { type: 'integer', minimum: 1, maximum: 100, default: 10 },
          },
        ],
        responses: {
          200: {
            description: 'Paginated tickets fetched',
            content: jsonContent({ $ref: '#/components/schemas/SuccessResponse' }),
          },
          400: { description: 'Invalid query parameters', content: jsonContent(errorResponseRef) },
          403: { description: 'Forbidden', content: jsonContent(errorResponseRef) },
        },
      },
      post: {
        tags: ['Tickets'],
        summary: 'Create a new ticket (ticket:create)',
        security: protectedSecurity,
        requestBody: {
          required: true,
          content: jsonContent({ $ref: '#/components/schemas/CreateTicketRequest' }),
        },
        responses: {
          201: {
            description: 'Ticket created',
            content: jsonContent({ $ref: '#/components/schemas/SuccessResponse' }),
          },
          400: { description: 'Validation error', content: jsonContent(errorResponseRef) },
          403: { description: 'Forbidden', content: jsonContent(errorResponseRef) },
        },
      },
    },
    '/api/tickets/{ticketId}': {
      get: {
        tags: ['Tickets'],
        summary: 'Get a ticket and its comments if permitted (ticket:view)',
        security: protectedSecurity,
        parameters: [
          {
            name: 'ticketId',
            in: 'path',
            required: true,
            schema: { type: 'string' },
          },
        ],
        responses: {
          200: {
            description: 'Ticket details fetched',
            content: jsonContent({ $ref: '#/components/schemas/SuccessResponse' }),
          },
          403: { description: 'Forbidden', content: jsonContent(errorResponseRef) },
          404: { description: 'Ticket not found', content: jsonContent(errorResponseRef) },
        },
      },
      patch: {
        tags: ['Tickets'],
        summary:
          'Update ticket status, priority, or assignee (ticket:update_status / _priority / _assignee)',
        security: protectedSecurity,
        parameters: [
          {
            name: 'ticketId',
            in: 'path',
            required: true,
            schema: { type: 'string' },
          },
        ],
        requestBody: {
          required: true,
          content: jsonContent({ $ref: '#/components/schemas/UpdateTicketRequest' }),
        },
        responses: {
          200: {
            description: 'Ticket updated',
            content: jsonContent({ $ref: '#/components/schemas/SuccessResponse' }),
          },
          400: {
            description: 'Closed ticket or invalid transition',
            content: jsonContent(errorResponseRef),
          },
          403: { description: 'Forbidden', content: jsonContent(errorResponseRef) },
          404: { description: 'Ticket not found', content: jsonContent(errorResponseRef) },
        },
      },
    },
    '/api/tickets/{ticketId}/comments': {
      get: {
        tags: ['Comments'],
        summary: 'List comments on a ticket (comment:view)',
        security: protectedSecurity,
        parameters: [
          {
            name: 'ticketId',
            in: 'path',
            required: true,
            schema: { type: 'string' },
          },
        ],
        responses: {
          200: {
            description: 'Comments fetched',
            content: jsonContent({ $ref: '#/components/schemas/SuccessResponse' }),
          },
          403: { description: 'Forbidden', content: jsonContent(errorResponseRef) },
          404: { description: 'Ticket not found', content: jsonContent(errorResponseRef) },
        },
      },
      post: {
        tags: ['Comments'],
        summary: 'Add a comment to a ticket (comment:create)',
        security: protectedSecurity,
        parameters: [
          {
            name: 'ticketId',
            in: 'path',
            required: true,
            schema: { type: 'string' },
          },
        ],
        requestBody: {
          required: true,
          content: jsonContent({ $ref: '#/components/schemas/CreateCommentRequest' }),
        },
        responses: {
          201: {
            description: 'Comment added',
            content: jsonContent({ $ref: '#/components/schemas/SuccessResponse' }),
          },
          400: { description: 'Validation error', content: jsonContent(errorResponseRef) },
          403: { description: 'Forbidden', content: jsonContent(errorResponseRef) },
          404: { description: 'Ticket not found', content: jsonContent(errorResponseRef) },
        },
      },
    },
    '/api/organization/settings': {
      get: {
        tags: ['Organization'],
        summary: 'Get organization SLA settings (ticket:view)',
        security: protectedSecurity,
        responses: {
          200: {
            description: 'Settings fetched',
            content: jsonContent({ $ref: '#/components/schemas/SuccessResponse' }),
          },
          403: { description: 'Forbidden', content: jsonContent(errorResponseRef) },
        },
      },
      patch: {
        tags: ['Organization'],
        summary: 'Update organization SLA time limit in minutes (Admin only: member:manage)',
        security: protectedSecurity,
        requestBody: {
          required: true,
          content: jsonContent({ $ref: '#/components/schemas/UpdateOrgSettingsRequest' }),
        },
        responses: {
          200: {
            description: 'Settings updated',
            content: jsonContent({ $ref: '#/components/schemas/SuccessResponse' }),
          },
          400: { description: 'Validation error', content: jsonContent(errorResponseRef) },
          403: { description: 'Forbidden', content: jsonContent(errorResponseRef) },
        },
      },
    },
    '/api/events': {
      get: {
        tags: ['Events'],
        summary: 'Subscribe to organization-scoped real-time SSE stream',
        security: protectedSecurity,
        parameters: [
          {
            name: 'token',
            in: 'query',
            required: false,
            description: 'Optional JWT fallback when connecting via EventSource',
            schema: { type: 'string' },
          },
        ],
        responses: {
          200: {
            description: 'SSE stream opened (text/event-stream)',
            content: {
              'text/event-stream': {
                schema: { type: 'string' },
              },
            },
          },
          401: { description: 'Unauthorized', content: jsonContent(errorResponseRef) },
        },
      },
    },
  },
};

export default swaggerSpec;
