import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ticketApi } from '../api/client';
import {
  ALLOWED_STATUS_TRANSITIONS,
  PRIORITY_BADGE_STYLES,
  STATUS_BADGE_STYLES,
  STATUS_LABELS,
  TICKET_PRIORITY_OPTIONS,
} from '../constants/tickets';
import { useOrganizationAssignees } from '../hooks/useOrganizationAssignees';
import { useRealtimeEvents } from '../hooks/useRealtimeEvents';
import { useTimedMessage } from '../hooks/useTimedMessage';

function appendUniqueComment(prev, comment) {
  if (!comment) return prev;
  return prev.some((item) => item.id === comment.id) ? prev : [...prev, comment];
}

export default function TicketDetailPage({ session }) {
  const { ticketId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, role, permissions } = session;

  const canViewComments = permissions.includes('comment:view');
  const canUpdateStatus = permissions.includes('ticket:update_status');
  const canUpdatePriority = permissions.includes('ticket:update_priority');
  const canUpdateAssignee = permissions.includes('ticket:update_assignee');
  const canUpdate = canUpdateStatus || canUpdatePriority || canUpdateAssignee;
  const canComment = permissions.includes('comment:create');

  const [ticket, setTicket] = useState(null);
  const [comments, setComments] = useState([]);
  const assignees = useOrganizationAssignees(canUpdate);

  const [status, setStatus] = useState('open');
  const [priority, setPriority] = useState('medium');
  const [assigneeId, setAssigneeId] = useState('');

  const [commentMessage, setCommentMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [postingComment, setPostingComment] = useState(false);
  const [feedback, showFeedback] = useTimedMessage(location.state?.feedback || '');
  const [errorMsg, setErrorMsg] = useState('');

  const { connected } = useRealtimeEvents({
    enabled: true,
    onTicketUpdated: (payload) => {
      const updated = payload?.ticket;
      if (!updated || updated.id !== ticketId) return;
      setTicket(updated);
      setStatus(updated.status);
      setPriority(updated.priority);
      setAssigneeId(updated.assignee?.id || '');
    },
    onCommentCreated: (payload) => {
      if (payload?.ticketId !== ticketId || !payload?.comment) return;
      setComments((prev) => appendUniqueComment(prev, payload.comment));
    },
  });

  useEffect(() => {
    let cancelled = false;

    ticketApi
      .getById(ticketId)
      .then((detail) => {
        if (cancelled) return;
        setTicket(detail.ticket);
        setComments(detail.comments || []);
        setStatus(detail.ticket.status);
        setPriority(detail.ticket.priority);
        setAssigneeId(detail.ticket.assignee?.id || '');
        setErrorMsg('');
      })
      .catch((error) => {
        if (!cancelled) {
          setErrorMsg(error.message || 'Failed to load ticket.');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [ticketId]);

  const isClosed = ticket?.status === 'closed';
  const isAssignedToOther =
    role.name !== 'admin' && Boolean(ticket?.assignee?.id) && ticket.assignee.id !== user.id;
  const updateDisabled = !canUpdate || isClosed || isAssignedToOther || updating;

  const availableStatuses = ticket
    ? [ticket.status, ...(ALLOWED_STATUS_TRANSITIONS[ticket.status] || [])]
    : [];

  async function handleUpdateTicket(e) {
    e.preventDefault();
    if (!ticket || updateDisabled) return;

    setUpdating(true);
    showFeedback('');
    setErrorMsg('');

    try {
      const payload = {};
      if (canUpdateStatus) payload.status = status;
      if (canUpdatePriority) payload.priority = priority;
      if (canUpdateAssignee) payload.assigneeId = assigneeId || null;

      await ticketApi.update(ticket.id, payload);
      navigate('/tickets', {
        state: { feedback: 'Ticket updated successfully.' },
      });
    } catch (error) {
      setErrorMsg(error.message || 'Could not update ticket.');
    } finally {
      setUpdating(false);
    }
  }

  async function handleAddComment(e) {
    e.preventDefault();
    if (!ticket || !canComment) return;

    showFeedback('');
    setErrorMsg('');

    if (!commentMessage.trim()) {
      setErrorMsg('Comment message cannot be empty.');
      return;
    }

    setPostingComment(true);
    try {
      const created = await ticketApi.addComment(ticket.id, commentMessage.trim());
      setComments((prev) => appendUniqueComment(prev, created));
      setCommentMessage('');
      showFeedback('Comment added.');
    } catch (error) {
      setErrorMsg(error.message || 'Could not add comment.');
    } finally {
      setPostingComment(false);
    }
  }

  if (loading) {
    return (
      <div className="rounded-2xl bg-orange-500/10 p-6 border border-orange-500/30 text-sm text-orange-200/75">
        Loading ticket...
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="space-y-4">
        {errorMsg && (
          <div
            role="alert"
            className="rounded-xl bg-red-950/60 px-4 py-3 text-sm font-medium text-red-200 border border-red-500/40"
          >
            {errorMsg}
          </div>
        )}
        <Link
          to="/tickets"
          className="inline-flex rounded-lg bg-black/70 hover:bg-black px-4 py-2 text-sm font-medium text-orange-300 border border-orange-500/30"
        >
          Back to Tickets
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-orange-500/10 p-6 border border-orange-500/30 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            {ticket.sla?.isOverdue && (
              <span className="rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase bg-red-950/80 text-red-200 border-red-500/60">
                SLA Overdue
              </span>
            )}
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                STATUS_BADGE_STYLES[ticket.status] || ''
              }`}
            >
              {STATUS_LABELS[ticket.status] || ticket.status}
            </span>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                PRIORITY_BADGE_STYLES[ticket.priority] || ''
              }`}
            >
              {ticket.priority}
            </span>
            {connected && (
              <span className="inline-flex items-center gap-1 rounded-full bg-orange-500/20 border border-orange-500/40 px-2 py-0.5 text-[10px] font-bold uppercase text-orange-300">
                <span className="h-1.5 w-1.5 rounded-full bg-orange-400 animate-pulse" />
                Live
              </span>
            )}
          </div>
          <h1 className="text-2xl font-bold text-white">{ticket.title}</h1>
          <p className="text-sm text-orange-100/85 whitespace-pre-wrap">{ticket.description}</p>
          <div className="pt-2 flex flex-wrap gap-4 text-xs text-orange-200/70">
            <span>
              Assignee:{' '}
              <strong className="text-white">
                {ticket.assignee ? ticket.assignee.name : 'Unassigned'}
              </strong>
            </span>
            <span>
              Created by:{' '}
              <strong className="text-white">
                {ticket.createdBy ? ticket.createdBy.name : 'Unknown'}
              </strong>
            </span>
            <span>Created: {new Date(ticket.createdAt).toLocaleString()}</span>
            {ticket.closedAt && <span>Closed: {new Date(ticket.closedAt).toLocaleString()}</span>}
          </div>
        </div>

        <Link
          to="/tickets"
          className="shrink-0 inline-flex items-center justify-center rounded-lg bg-black/70 hover:bg-black px-4 py-2 text-sm font-medium text-orange-300 border border-orange-500/30 transition"
        >
          Back to Tickets
        </Link>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl bg-red-950/60 px-4 py-3 text-sm font-medium text-red-200 border border-red-500/40"
        >
          {errorMsg}
        </div>
      )}

      {feedback && (
        <div className="rounded-xl bg-orange-500/15 px-4 py-3 text-sm font-medium text-orange-200 border border-orange-500/35">
          {feedback}
        </div>
      )}

      {canUpdate && (
        <section className="rounded-2xl bg-orange-500/10 p-6 border border-orange-500/30 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-white">Update Ticket</h2>
            {isClosed && (
              <p className="mt-1 text-xs font-medium text-red-300">
                This ticket is closed and cannot be changed.
              </p>
            )}
            {!isClosed && isAssignedToOther && (
              <p className="mt-1 text-xs font-medium text-orange-300">
                Only admins or the assigned agent can update a ticket assigned to someone else.
              </p>
            )}
          </div>

          <form
            onSubmit={handleUpdateTicket}
            className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
          >
            <div>
              <label
                htmlFor="detail-status"
                className="block text-xs font-medium text-orange-200 mb-1"
              >
                Status
              </label>
              <select
                id="detail-status"
                value={status}
                disabled={updateDisabled || !canUpdateStatus}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full rounded-lg bg-black/70 px-3 py-2 text-sm text-white border border-orange-500/30 focus:border-orange-400 focus:outline-none disabled:opacity-45 disabled:cursor-not-allowed"
              >
                {availableStatuses.map((opt) => (
                  <option key={opt} value={opt} className="bg-neutral-900">
                    {STATUS_LABELS[opt] || opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="detail-priority"
                className="block text-xs font-medium text-orange-200 mb-1"
              >
                Priority
              </label>
              <select
                id="detail-priority"
                value={priority}
                disabled={updateDisabled || !canUpdatePriority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full rounded-lg bg-black/70 px-3 py-2 text-sm text-white border border-orange-500/30 focus:border-orange-400 focus:outline-none disabled:opacity-45 disabled:cursor-not-allowed"
              >
                {TICKET_PRIORITY_OPTIONS.map((opt) => (
                  <option key={opt} value={opt} className="bg-neutral-900">
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="detail-assignee"
                className="block text-xs font-medium text-orange-200 mb-1"
              >
                Assignee
              </label>
              <select
                id="detail-assignee"
                value={assigneeId}
                disabled={updateDisabled || !canUpdateAssignee}
                onChange={(e) => setAssigneeId(e.target.value)}
                className="w-full rounded-lg bg-black/70 px-3 py-2 text-sm text-white border border-orange-500/30 focus:border-orange-400 focus:outline-none disabled:opacity-45 disabled:cursor-not-allowed"
              >
                <option value="" className="bg-neutral-900">
                  Unassigned
                </option>
                {assignees.map((member) => (
                  <option key={member.id} value={member.id} className="bg-neutral-900">
                    {member.name} ({member.role})
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              disabled={updateDisabled}
              className="rounded-lg bg-orange-600/80 hover:bg-orange-500/90 disabled:opacity-40 disabled:cursor-not-allowed px-4 py-2 text-sm font-semibold text-white border border-orange-400/40 transition cursor-pointer"
            >
              {updating ? 'Saving...' : 'Save Update'}
            </button>
          </form>
        </section>
      )}

      {(canViewComments || canComment) && (
        <section className="rounded-2xl bg-orange-500/10 p-6 border border-orange-500/30 space-y-5">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-base font-semibold text-white">Comments</h2>
            {canViewComments && (
              <span className="text-xs font-semibold text-orange-300">
                {comments.length} {comments.length === 1 ? 'comment' : 'comments'}
              </span>
            )}
          </div>

          {!canViewComments ? (
            <p className="text-sm text-orange-200/70">
              You do not have permission to view comments.
            </p>
          ) : comments.length === 0 ? (
            <p className="text-sm text-orange-200/70">No comments yet.</p>
          ) : (
            <div className="space-y-3">
              {comments.map((comment) => (
                <div
                  key={comment.id}
                  className="rounded-xl bg-black/70 p-4 border border-orange-500/20 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-orange-300">
                      {comment.author ? comment.author.name : 'Unknown'}
                    </span>
                    <span className="text-neutral-500">
                      {new Date(comment.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-sm text-neutral-200 whitespace-pre-wrap">{comment.message}</p>
                </div>
              ))}
            </div>
          )}

          {canComment && (
            <form
              onSubmit={handleAddComment}
              className="pt-3 border-t border-orange-500/20 space-y-3"
            >
              <label
                htmlFor="comment-message"
                className="block text-sm font-medium text-orange-200"
              >
                Add a Comment
              </label>
              <textarea
                id="comment-message"
                rows={3}
                value={commentMessage}
                onChange={(e) => setCommentMessage(e.target.value)}
                placeholder="Write your reply..."
                className="w-full rounded-lg bg-black/70 px-3.5 py-2.5 text-sm text-white placeholder-neutral-500 border border-orange-500/30 focus:border-orange-400 focus:outline-none"
              />
              <button
                type="submit"
                disabled={postingComment}
                className="rounded-lg bg-orange-600/80 hover:bg-orange-500/90 disabled:opacity-50 px-5 py-2 text-sm font-semibold text-white border border-orange-400/40 transition cursor-pointer"
              >
                {postingComment ? 'Posting...' : 'Post Comment'}
              </button>
            </form>
          )}
        </section>
      )}
    </div>
  );
}
