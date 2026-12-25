export const PERMISSIONS = {
  TICKET_VIEW: 'ticket:view',
  TICKET_CREATE: 'ticket:create',
  TICKET_UPDATE: 'ticket:update',
  MEMBER_MANAGE: 'member:manage',
};

export const PERMISSION_DEFINITIONS = [
  {
    key: PERMISSIONS.TICKET_VIEW,
    description: 'View tickets and comments',
    module: 'ticket',
  },
  {
    key: PERMISSIONS.TICKET_CREATE,
    description: 'Create tickets and add comments',
    module: 'ticket',
  },
  {
    key: PERMISSIONS.TICKET_UPDATE,
    description: 'Update status, priority and assignee',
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
    description: 'Full access to organization tickets, members, and permissions',
    isSystemRole: true,
    permissions: [
      PERMISSIONS.TICKET_VIEW,
      PERMISSIONS.TICKET_CREATE,
      PERMISSIONS.TICKET_UPDATE,
      PERMISSIONS.MEMBER_MANAGE,
    ],
  },
  {
    name: ROLES.AGENT,
    description: 'View tickets, create tickets/comments, and update assigned or unassigned tickets',
    isSystemRole: true,
    permissions: [
      PERMISSIONS.TICKET_VIEW,
      PERMISSIONS.TICKET_CREATE,
      PERMISSIONS.TICKET_UPDATE,
    ],
  },
  {
    name: ROLES.VIEWER,
    description: 'Read-only access to view tickets and comments',
    isSystemRole: true,
    permissions: [PERMISSIONS.TICKET_VIEW],
  },
];

export const VALID_PERMISSION_KEYS = PERMISSION_DEFINITIONS.map((item) => item.key);
export const VALID_ROLE_NAMES = ROLE_DEFINITIONS.map((item) => item.name);
