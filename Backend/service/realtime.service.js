import { PERMISSIONS } from '../config/rbac_config.js';

const orgClients = new Map();

function formatSseMessage(eventName, data) {
  try {
    return `event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`;
  } catch (error) {
    throw error;
  }
}

function shouldDeliverEvent(client, eventName) {
  try {
    if (eventName.startsWith('ticket:') || eventName.startsWith('comment:')) {
      return client.canViewTickets;
    }

    if (eventName.startsWith('member:')) {
      return client.canManageMembers || client.canViewTickets;
    }

    return true;
  } catch (error) {
    throw error;
  }
}

export function subscribeToOrganization(organizationId, userId, permissions = [], req, res) {
  try {
    const orgKey = organizationId.toString();
    const userKey = userId.toString();

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    if (!orgClients.has(orgKey)) {
      orgClients.set(orgKey, new Set());
    }

    const client = {
      res,
      userId: userKey,
      canViewTickets: permissions.includes(PERMISSIONS.TICKET_VIEW),
      canManageMembers: permissions.includes(PERMISSIONS.MEMBER_MANAGE),
    };
    orgClients.get(orgKey).add(client);

    res.write(formatSseMessage('connected', { organizationId: orgKey }));

    const heartbeat = setInterval(() => {
      try {
        res.write(': keepalive\n\n');
      } catch {
        clearInterval(heartbeat);
      }
    }, 25000);

    req.on('close', () => {
      try {
        clearInterval(heartbeat);
        const clients = orgClients.get(orgKey);
        if (clients) {
          clients.delete(client);
          if (clients.size === 0) {
            orgClients.delete(orgKey);
          }
        }
      } catch (error) {
        console.error('SSE cleanup error:', error.message);
      }
    });
  } catch (error) {
    throw error;
  }
}

export function emitToOrganization(organizationId, eventName, data) {
  try {
    const orgKey = organizationId.toString();
    const clients = orgClients.get(orgKey);
    if (!clients || clients.size === 0) {
      return;
    }

    const message = formatSseMessage(eventName, data);
    for (const client of clients) {
      if (!shouldDeliverEvent(client, eventName)) {
        continue;
      }
      try {
        client.res.write(message);
      } catch {
        clients.delete(client);
      }
    }
  } catch (error) {
    console.error('SSE emit error:', error.message);
  }
}

export function disconnectUserFromOrganization(
  organizationId,
  userId,
  reasonMessage = 'Your session has expired. Please log in again.'
) {
  try {
    const orgKey = organizationId.toString();
    const userKey = userId.toString();
    const clients = orgClients.get(orgKey);
    if (!clients) {
      return;
    }

    const revokedPayload = formatSseMessage('session:revoked', {
      message: reasonMessage,
    });

    for (const client of clients) {
      if (client.userId === userKey) {
        try {
          client.res.write(revokedPayload);
          client.res.end();
        } catch {
        }
        clients.delete(client);
      }
    }

    if (clients.size === 0) {
      orgClients.delete(orgKey);
    }
  } catch (error) {
    console.error('SSE disconnect error:', error.message);
  }
}
