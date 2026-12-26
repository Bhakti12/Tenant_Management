import { useEffect, useState } from 'react';
import { ticketApi } from '../api/client';
import { useRealtimeEvents } from './useRealtimeEvents';

export function useOrganizationAssignees(enabled = true) {
  const [assignees, setAssignees] = useState([]);
  const [version, setVersion] = useState(0);

  useRealtimeEvents({
    enabled,
    onMemberAdded: () => setVersion((v) => v + 1),
    onMemberUpdated: () => setVersion((v) => v + 1),
    onMemberRemoved: () => setVersion((v) => v + 1),
  });

  useEffect(() => {
    if (!enabled) {
      return undefined;
    }

    let cancelled = false;

    ticketApi
      .assignees()
      .then((data) => {
        if (!cancelled) {
          setAssignees(data.assignees || []);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [enabled, version]);

  return assignees;
}
