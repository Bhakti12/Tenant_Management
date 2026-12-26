import { useEffect, useRef, useState } from 'react';
import { createOrganizationEventSource } from '../api/client';

export function useRealtimeEvents({
  enabled = true,
  onTicketCreated,
  onTicketUpdated,
  onCommentCreated,
  onSlaOverdue,
  onMemberAdded,
  onMemberUpdated,
  onMemberRemoved,
  onSessionRevoked,
} = {}) {
  const [connected, setConnected] = useState(false);
  const handlersRef = useRef({
    onTicketCreated,
    onTicketUpdated,
    onCommentCreated,
    onSlaOverdue,
    onMemberAdded,
    onMemberUpdated,
    onMemberRemoved,
    onSessionRevoked,
  });

  useEffect(() => {
    handlersRef.current = {
      onTicketCreated,
      onTicketUpdated,
      onCommentCreated,
      onSlaOverdue,
      onMemberAdded,
      onMemberUpdated,
      onMemberRemoved,
      onSessionRevoked,
    };
  }, [
    onTicketCreated,
    onTicketUpdated,
    onCommentCreated,
    onSlaOverdue,
    onMemberAdded,
    onMemberUpdated,
    onMemberRemoved,
    onSessionRevoked,
  ]);

  useEffect(() => {
    if (!enabled) {
      return undefined;
    }

    const eventSource = createOrganizationEventSource();

    function handleConnected() {
      setConnected(true);
    }

    function handleError() {
      setConnected(false);
    }

    function parsePayload(event) {
      try {
        return JSON.parse(event.data);
      } catch {
        return null;
      }
    }

    function createListener(handlerKey) {
      return (event) => {
        const data = parsePayload(event);
        if (data) {
          handlersRef.current[handlerKey]?.(data);
        }
      };
    }

    const listeners = {
      'ticket:created': createListener('onTicketCreated'),
      'ticket:updated': createListener('onTicketUpdated'),
      'comment:created': createListener('onCommentCreated'),
      'ticket:sla_overdue': createListener('onSlaOverdue'),
      'member:added': createListener('onMemberAdded'),
      'member:updated': createListener('onMemberUpdated'),
      'member:removed': createListener('onMemberRemoved'),
      'session:revoked': createListener('onSessionRevoked'),
    };

    eventSource.addEventListener('connected', handleConnected);
    for (const [eventName, fn] of Object.entries(listeners)) {
      eventSource.addEventListener(eventName, fn);
    }
    eventSource.onopen = handleConnected;
    eventSource.onerror = handleError;

    return () => {
      eventSource.removeEventListener('connected', handleConnected);
      for (const [eventName, fn] of Object.entries(listeners)) {
        eventSource.removeEventListener(eventName, fn);
      }
      eventSource.close();
      setConnected(false);
    };
  }, [enabled]);

  return { connected };
}
