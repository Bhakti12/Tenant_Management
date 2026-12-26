export const PERMISSIONS = {
  TICKET_VIEW: 'ticket:view',
  COMMENT_VIEW: 'comment:view',
  TICKET_CREATE: 'ticket:create',
  COMMENT_CREATE: 'comment:create',
  TICKET_UPDATE_STATUS: 'ticket:update_status',
  TICKET_UPDATE_PRIORITY: 'ticket:update_priority',
  TICKET_UPDATE_ASSIGNEE: 'ticket:update_assignee',
  MEMBER_MANAGE: 'member:manage',
};

export const PERMISSION_DEFINITIONS = [
  {
    key: PERMISSIONS.TICKET_VIEW,
    description: 'View tickets',
    module: 'ticket',
  },
  {
    key: PERMISSIONS.COMMENT_VIEW,
    description: 'View comments on tickets',
    module: 'comment',
  },
  {
    key: PERMISSIONS.TICKET_CREATE,
    description: 'Create tickets',
    module: 'ticket',
  },
  {
    key: PERMISSIONS.COMMENT_CREATE,
    description: 'Add comments to tickets',
    module: 'comment',
  },
  {
    key: PERMISSIONS.TICKET_UPDATE_STATUS,
    description: 'Update ticket status',
    module: 'ticket',
  },
  {
    key: PERMISSIONS.TICKET_UPDATE_PRIORITY,
    description: 'Update ticket priority',
    module: 'ticket',
  },
  {
    key: PERMISSIONS.TICKET_UPDATE_ASSIGNEE,
    description: 'Update ticket assignee',
    module: 'ticket',
  },
  {
    key: PERMISSIONS.MEMBER_MANAGE,
    description: 'Manage organization members and permissions',
    module: 'member',
  },
];

export const ROLES = {
  ADMIN: 'admin',
  AGENT: 'agent',
  VIEWER: 'viewer',
};

export const ROLE_DEFINITIONS = [
  {
    name: ROLES.ADMIN,
    description: 'Full access to organization tickets, comments, members, and permissions',
    isSystemRole: true,
    permissions: [
      PERMISSIONS.TICKET_VIEW,
      PERMISSIONS.COMMENT_VIEW,
      PERMISSIONS.TICKET_CREATE,
      PERMISSIONS.COMMENT_CREATE,
      PERMISSIONS.TICKET_UPDATE_STATUS,
      PERMISSIONS.TICKET_UPDATE_PRIORITY,
      PERMISSIONS.TICKET_UPDATE_ASSIGNEE,
      PERMISSIONS.MEMBER_MANAGE,
    ],
  },
  {
    name: ROLES.AGENT,
    description:
      'View tickets/comments, create tickets/comments, and update status, priority, or assignee on assigned/unassigned tickets',
    isSystemRole: true,
    permissions: [
      PERMISSIONS.TICKET_VIEW,
      PERMISSIONS.COMMENT_VIEW,
      PERMISSIONS.TICKET_CREATE,
      PERMISSIONS.COMMENT_CREATE,
      PERMISSIONS.TICKET_UPDATE_STATUS,
      PERMISSIONS.TICKET_UPDATE_PRIORITY,
      PERMISSIONS.TICKET_UPDATE_ASSIGNEE,
    ],
  },
  {
    name: ROLES.VIEWER,
    description: 'Read-only access to view tickets and comments',
    isSystemRole: true,
    permissions: [PERMISSIONS.TICKET_VIEW, PERMISSIONS.COMMENT_VIEW],
  },
];

export const VALID_PERMISSION_KEYS = PERMISSION_DEFINITIONS.map((item) => item.key);
export const VALID_ROLE_NAMES = ROLE_DEFINITIONS.map((item) => item.name);

export const ALLOWED_ROLE_CHANGES = {
  [ROLES.ADMIN]: [ROLES.ADMIN, ROLES.AGENT, ROLES.VIEWER],
  [ROLES.AGENT]: [ROLES.AGENT, ROLES.VIEWER],
  [ROLES.VIEWER]: [ROLES.VIEWER],
};
