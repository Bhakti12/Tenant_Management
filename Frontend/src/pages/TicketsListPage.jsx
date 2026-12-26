import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ticketApi } from '../api/client';
import {
  PRIORITY_BADGE_STYLES,
  STATUS_BADGE_STYLES,
  STATUS_LABELS,
  TICKET_PRIORITY_OPTIONS,
  TICKET_STATUS_OPTIONS,
} from '../constants/tickets';
import { useOrganizationAssignees } from '../hooks/useOrganizationAssignees';
import { useRealtimeEvents } from '../hooks/useRealtimeEvents';
import { useTimedMessage } from '../hooks/useTimedMessage';

const PAGE_LIMIT = 8;

export default function TicketsListPage({ session }) {
  const location = useLocation();
  const canCreate = session.permissions.includes('ticket:create');

  const [feedback] = useTimedMessage(location.state?.feedback || '');
  const [tickets, setTickets] = useState([]);
  const assignees = useOrganizationAssignees(true);
  const [meta, setMeta] = useState({
    page: 1,
    limit: PAGE_LIMIT,
    total: 0,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  });

  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [assigneeFilter, setAssigneeFilter] = useState('');
  const [page, setPage] = useState(1);
  const [liveVersion, setLiveVersion] = useState(0);

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const { connected } = useRealtimeEvents({
    enabled: true,
    onTicketCreated: () => setLiveVersion((v) => v + 1),
    onTicketUpdated: () => setLiveVersion((v) => v + 1),
  });

  useEffect(() => {
    let cancelled = false;

    ticketApi
      .list({
        status: statusFilter,
        priority: priorityFilter,
        assigneeId: assigneeFilter,
        page,
        limit: PAGE_LIMIT,
      })
      .then((data) => {
        if (!cancelled) {
          setTickets(data.tickets || []);
          if (data.meta) {
            setMeta(data.meta);
          }
          setErrorMsg('');
        }
      })
      .catch((error) => {
        if (!cancelled) {
          setErrorMsg(error.message || 'Failed to load tickets.');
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
  }, [statusFilter, priorityFilter, assigneeFilter, page, liveVersion]);

  function handleFilterChange(setter, value) {
    setLoading(true);
    setPage(1);
    setter(value);
  }

  function handlePageChange(nextPage) {
    setLoading(true);
    setPage(nextPage);
  }

  function resetFilters() {
    setLoading(true);
    setStatusFilter('');
    setPriorityFilter('');
    setAssigneeFilter('');
    setPage(1);
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-orange-500/10 p-6 border border-orange-500/30 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <p className="text-xs font-semibold uppercase tracking-widest text-orange-400">
              Support Desk
            </p>
            {connected && (
              <span className="inline-flex items-center gap-1 rounded-full bg-orange-500/20 border border-orange-500/40 px-2 py-0.5 text-[10px] font-bold uppercase text-orange-300">
                <span className="h-1.5 w-1.5 rounded-full bg-orange-400 animate-pulse" />
                Live
              </span>
            )}
          </div>
          <h1 className="mt-1 text-2xl font-bold text-white">Tickets</h1>
        </div>

        {canCreate && (
          <Link
            to="/tickets/new"
            className="inline-flex items-center justify-center rounded-lg bg-orange-600/80 hover:bg-orange-500/90 px-4 py-2.5 text-sm font-semibold text-white border border-orange-400/40 transition"
          >
            + Create Ticket
          </Link>
        )}
      </div>

      {feedback && (
        <div className="rounded-xl bg-orange-500/15 px-4 py-3 text-sm font-medium text-orange-200 border border-orange-500/35">
          {feedback}
        </div>
      )}

      <section className="rounded-2xl bg-orange-500/10 p-5 border border-orange-500/30">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div>
            <label
              htmlFor="filter-status"
              className="block text-xs font-medium text-orange-200 mb-1"
            >
              Status
            </label>
            <select
              id="filter-status"
              value={statusFilter}
              onChange={(e) => handleFilterChange(setStatusFilter, e.target.value)}
              className="w-full rounded-lg bg-black/70 px-3 py-2 text-sm text-white border border-orange-500/30 focus:border-orange-400 focus:outline-none"
            >
              <option value="" className="bg-neutral-900">
                All statuses
              </option>
              {TICKET_STATUS_OPTIONS.map((opt) => (
                <option key={opt} value={opt} className="bg-neutral-900">
                  {STATUS_LABELS[opt]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="filter-priority"
              className="block text-xs font-medium text-orange-200 mb-1"
            >
              Priority
            </label>
            <select
              id="filter-priority"
              value={priorityFilter}
              onChange={(e) => handleFilterChange(setPriorityFilter, e.target.value)}
              className="w-full rounded-lg bg-black/70 px-3 py-2 text-sm text-white border border-orange-500/30 focus:border-orange-400 focus:outline-none"
            >
              <option value="" className="bg-neutral-900">
                All priorities
              </option>
              {TICKET_PRIORITY_OPTIONS.map((opt) => (
                <option key={opt} value={opt} className="bg-neutral-900">
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="filter-assignee"
              className="block text-xs font-medium text-orange-200 mb-1"
            >
              Assignee
            </label>
            <select
              id="filter-assignee"
              value={assigneeFilter}
              onChange={(e) => handleFilterChange(setAssigneeFilter, e.target.value)}
              className="w-full rounded-lg bg-black/70 px-3 py-2 text-sm text-white border border-orange-500/30 focus:border-orange-400 focus:outline-none"
            >
              <option value="" className="bg-neutral-900">
                All assignees
              </option>
              <option value="unassigned" className="bg-neutral-900">
                Unassigned
              </option>
              {assignees.map((member) => (
                <option key={member.id} value={member.id} className="bg-neutral-900">
                  {member.name} ({member.role})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end">
            <button
              type="button"
              onClick={resetFilters}
              className="w-full rounded-lg bg-black/70 hover:bg-black px-3 py-2 text-sm font-medium text-orange-300 border border-orange-500/30 transition cursor-pointer"
            >
              Clear Filters
            </button>
          </div>
        </div>
      </section>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl bg-red-950/60 px-4 py-3 text-sm font-medium text-red-200 border border-red-500/40"
        >
          {errorMsg}
        </div>
      )}

      <section className="rounded-2xl bg-orange-500/10 p-6 border border-orange-500/30 space-y-4">
        {loading ? (
          <p className="text-sm text-orange-200/70">Loading tickets...</p>
        ) : tickets.length === 0 ? (
          <p className="text-sm text-orange-200/70">No tickets match your filters.</p>
        ) : (
          <div className="space-y-3">
            {tickets.map((ticket) => (
              <Link
                key={ticket.id}
                to={`/tickets/${ticket.id}`}
                className="block rounded-xl bg-black/70 hover:bg-black/90 p-4 border border-orange-500/25 hover:border-orange-500/50 transition"
              >
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <h2 className="text-base font-bold text-white truncate">{ticket.title}</h2>
                    <p className="text-xs text-neutral-400 line-clamp-2">{ticket.description}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {ticket.sla?.isOverdue && (
                      <span className="rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase bg-red-950/80 text-red-200 border-red-500/60">
                        Overdue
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
                  </div>
                </div>

                <div className="mt-3 pt-2.5 border-t border-orange-500/15 flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-400">
                  <span>
                    Assignee:{' '}
                    <span className="text-orange-200 font-medium">
                      {ticket.assignee ? ticket.assignee.name : 'Unassigned'}
                    </span>
                  </span>
                  <span>
                    Created by{' '}
                    <span className="text-neutral-200">
                      {ticket.createdBy ? ticket.createdBy.name : 'Unknown'}
                    </span>{' '}
                    &middot; {new Date(ticket.createdAt).toLocaleString()}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}

        <div className="pt-3 border-t border-orange-500/20 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-orange-200/80">
          <span>
            Page <strong className="text-white">{meta.page}</strong> of{' '}
            <strong className="text-white">{meta.totalPages}</strong> ({meta.total}{' '}
            {meta.total === 1 ? 'ticket' : 'tickets'})
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!meta.hasPrevPage || loading}
              onClick={() => handlePageChange(page - 1)}
              className="rounded-lg bg-black/70 hover:bg-black disabled:opacity-40 disabled:cursor-not-allowed px-3 py-1.5 font-semibold text-orange-300 border border-orange-500/30 transition cursor-pointer"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={!meta.hasNextPage || loading}
              onClick={() => handlePageChange(page + 1)}
              className="rounded-lg bg-black/70 hover:bg-black disabled:opacity-40 disabled:cursor-not-allowed px-3 py-1.5 font-semibold text-orange-300 border border-orange-500/30 transition cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
