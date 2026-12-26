import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import connectDB from './config/db_connection.js';
import { SLA_TIME_LIMIT_MINUTES } from './config/env_config.js';
import { ROLES } from './config/rbac_config.js';
import AuditLog from './model/audit_log.model.js';
import BackgroundJob from './model/background_job.model.js';
import Comment from './model/comment.model.js';
import Membership from './model/membership.model.js';
import Organization from './model/organization.model.js';
import RolePermission from './model/role_permission.model.js';
import Ticket from './model/ticket.model.js';
import User from './model/user.model.js';
import {
  ensureRbacSeeded,
  seedUserRolePermissionsFromGroup,
} from './service/permission.service.js';

const DEMO_PASSWORD = 'Password123!';

const SEED_ORGS = [
  {
    name: 'Acme Support',
    slug: 'acme-support',
    users: [
      { name: 'Acme Admin', email: 'admin@acme.com', role: ROLES.ADMIN },
      { name: 'Acme Agent', email: 'agent@acme.com', role: ROLES.AGENT },
      { name: 'Acme Viewer', email: 'viewer@acme.com', role: ROLES.VIEWER },
    ],
    tickets: [
      {
        title: 'Production payment webhook failing',
        description: 'Stripe webhook endpoint returning 500 intermittently since morning deploy.',
        status: 'open',
        priority: 'urgent',
        assigneeRole: null,
        createdByRole: ROLES.ADMIN,
        comments: [],
      },
      {
        title: 'SSO login redirect loop on Safari',
        description: 'Enterprise customers using Safari 18 experience an endless redirect after SAML callback.',
        status: 'in_progress',
        priority: 'high',
        assigneeRole: ROLES.AGENT,
        createdByRole: ROLES.ADMIN,
        comments: [
          {
            authorRole: ROLES.AGENT,
            message: 'Reproduced locally; checking SameSite cookie attributes on the callback route.',
          },
        ],
      },
      {
        title: 'Export CSV encoding issue',
        description: 'Special UTF-8 characters appear garbled when opened in Excel.',
        status: 'resolved',
        priority: 'medium',
        assigneeRole: ROLES.AGENT,
        createdByRole: ROLES.AGENT,
        comments: [
          {
            authorRole: ROLES.AGENT,
            message: 'Added UTF-8 BOM prefix to exported CSV files.',
          },
        ],
      },
      {
        title: 'Update footer copyright year',
        description: 'Footer still shows previous year on customer portal.',
        status: 'closed',
        priority: 'low',
        assigneeRole: ROLES.AGENT,
        createdByRole: ROLES.ADMIN,
        comments: [
          {
            authorRole: ROLES.ADMIN,
            message: 'Updated and deployed to production.',
          },
        ],
      },
    ],
  },
  {
    name: 'Beta Cloud',
    slug: 'beta-cloud',
    users: [
      { name: 'Beta Admin', email: 'admin@betacloud.com', role: ROLES.ADMIN },
      { name: 'Beta Agent', email: 'agent@betacloud.com', role: ROLES.AGENT },
      { name: 'Beta Viewer', email: 'viewer@betacloud.com', role: ROLES.VIEWER },
    ],
    tickets: [
      {
        title: 'API rate limit burst error 429',
        description: 'Batch sync worker hits 429 rate limits during nightly imports.',
        status: 'open',
        priority: 'high',
        assigneeRole: null,
        createdByRole: ROLES.ADMIN,
        comments: [],
      },
      {
        title: 'Dashboard chart label overlap',
        description: 'Monthly ticket volume labels overlap on mobile screens.',
        status: 'in_progress',
        priority: 'medium',
        assigneeRole: ROLES.AGENT,
        createdByRole: ROLES.AGENT,
        comments: [
          {
            authorRole: ROLES.AGENT,
            message: 'Adjusting responsive breakpoint spacing on the chart axis.',
          },
        ],
      },
      {
        title: 'Add two-factor backup codes',
        description: 'Allow users to download recovery backup codes when enabling 2FA.',
        status: 'open',
        priority: 'low',
        assigneeRole: null,
        createdByRole: ROLES.ADMIN,
        comments: [],
      },
    ],
  },
];

async function cleanupPreviousSeed() {
  try {
    const slugs = SEED_ORGS.map((org) => org.slug);
    const emails = SEED_ORGS.flatMap((org) => org.users.map((u) => u.email));

    const existingOrgs = await Organization.find({ slug: { $in: slugs } }).select('_id');
    const orgIds = existingOrgs.map((o) => o._id);

    if (orgIds.length > 0) {
      await Promise.all([
        AuditLog.deleteMany({ organizationId: { $in: orgIds } }),
        BackgroundJob.deleteMany({ organizationId: { $in: orgIds } }),
        Comment.deleteMany({ organizationId: { $in: orgIds } }),
        Ticket.deleteMany({ organizationId: { $in: orgIds } }),
        RolePermission.deleteMany({ organizationId: { $in: orgIds } }),
        Membership.deleteMany({ organizationId: { $in: orgIds } }),
        Organization.deleteMany({ _id: { $in: orgIds } }),
      ]);
    }

    await User.deleteMany({ email: { $in: emails } });
  } catch (error) {
    throw error;
  }
}

async function seedDatabase() {
  try {
    await connectDB();
    const rbac = await ensureRbacSeeded();
    await cleanupPreviousSeed();

    const roleByName = new Map(rbac.roles.map((r) => [r.name, r]));
    const groupByRoleId = new Map(
      rbac.groupPermissions.map((gp) => [gp.roleId.toString(), gp])
    );

    const hashedPassword = await bcrypt.hash(DEMO_PASSWORD, 10);
    const now = new Date();

    for (const orgSeed of SEED_ORGS) {
      const organization = await Organization.create({
        name: orgSeed.name,
        slug: orgSeed.slug,
        settings: {
          slaTimeLimitMinutes: SLA_TIME_LIMIT_MINUTES,
        },
      });

      const userByRole = new Map();

      for (const userSeed of orgSeed.users) {
        const roleDoc = roleByName.get(userSeed.role);
        const groupDoc = groupByRoleId.get(roleDoc._id.toString());

        const user = await User.create({
          name: userSeed.name,
          email: userSeed.email,
          password: hashedPassword,
          roleId: roleDoc._id,
          groupPermissionId: groupDoc?._id || null,
        });

        await Membership.create({
          organizationId: organization._id,
          userId: user._id,
          roleId: roleDoc._id,
          groupPermissionId: groupDoc?._id || null,
          status: 'active',
          joinedAt: now,
        });

        await seedUserRolePermissionsFromGroup(organization._id, user._id, roleDoc._id);
        userByRole.set(userSeed.role, user);
      }

      for (const ticketSeed of orgSeed.tickets) {
        const creator = userByRole.get(ticketSeed.createdByRole);
        const assignee = ticketSeed.assigneeRole ? userByRole.get(ticketSeed.assigneeRole) : null;
        const isHighOrUrgent =
          ticketSeed.priority === 'high' || ticketSeed.priority === 'urgent';
        const isActive = ticketSeed.status === 'open' || ticketSeed.status === 'in_progress';
        const hasStaffComment = ticketSeed.comments.some(
          (c) => c.authorRole === ROLES.ADMIN || c.authorRole === ROLES.AGENT
        );

        const dueAt =
          isHighOrUrgent && isActive
            ? new Date(now.getTime() + SLA_TIME_LIMIT_MINUTES * 60 * 1000)
            : null;

        const ticket = await Ticket.create({
          organizationId: organization._id,
          title: ticketSeed.title,
          description: ticketSeed.description,
          status: ticketSeed.status,
          priority: ticketSeed.priority,
          assigneeId: assignee?._id || null,
          createdBy: creator._id,
          sla: {
            isOverdue: false,
            dueAt,
            lastActivityAt: now,
          },
          closedAt: ticketSeed.status === 'closed' ? now : null,
        });

        for (const commentSeed of ticketSeed.comments) {
          const author = userByRole.get(commentSeed.authorRole);
          await Comment.create({
            organizationId: organization._id,
            ticketId: ticket._id,
            userId: author._id,
            message: commentSeed.message,
          });
        }

        if (isHighOrUrgent && isActive && !hasStaffComment && dueAt) {
          await BackgroundJob.create({
            organizationId: organization._id,
            ticketId: ticket._id,
            type: 'SLA_ALERT',
            status: 'pending',
            scheduledAt: dueAt,
            attempts: 0,
          });
        }
      }
    }

    console.log('Database seeded successfully with 2 organizations, 6 users, and sample tickets.');
  } catch (error) {
    console.error('Seed failed:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedDatabase();
