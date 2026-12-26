export const PERMISSION_LABELS = [
  {
    key: 'ticket:view',
    label: 'View tickets',
    description: 'Read tickets and filter the ticket list.',
  },
  {
    key: 'comment:view',
    label: 'View comments',
    description: 'Read comments posted on tickets.',
  },
  {
    key: 'ticket:create',
    label: 'Create tickets',
    description: 'Open new support tickets.',
  },
  {
    key: 'comment:create',
    label: 'Add comments',
    description: 'Post replies and updates on tickets.',
  },
  {
    key: 'ticket:update_status',
    label: 'Update ticket status',
    description: 'Transition tickets between open, in progress, resolved, and closed.',
  },
  {
    key: 'ticket:update_priority',
    label: 'Update ticket priority',
    description: 'Change ticket priority (low, medium, high, urgent).',
  },
  {
    key: 'ticket:update_assignee',
    label: 'Update ticket assignee',
    description: 'Assign or unassign tickets within the organization.',
  },
  {
    key: 'member:manage',
    label: 'Manage members & permissions',
    description: 'Add/remove members, change roles, and customize permissions.',
  },
];

export const ROLE_OPTIONS = ['admin', 'agent', 'viewer'];

export const ALLOWED_ROLE_CHANGES = {
  admin: ['admin', 'agent', 'viewer'],
  agent: ['agent', 'viewer'],
  viewer: ['viewer'],
};
