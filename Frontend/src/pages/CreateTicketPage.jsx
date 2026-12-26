import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ticketApi } from '../api/client';
import { TICKET_PRIORITY_OPTIONS } from '../constants/tickets';

export default function CreateTicketPage() {
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('medium');
  const [assigneeId, setAssigneeId] = useState('');
  const [assignees, setAssignees] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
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
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setErrorMsg('');

    if (!title.trim() || !description.trim()) {
      setErrorMsg('Title and description are required.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await ticketApi.create({
        title: title.trim(),
        description: description.trim(),
        priority,
        assigneeId: assigneeId || null,
      });
      navigate(`/tickets/${created.id}`);
    } catch (error) {
      setErrorMsg(error.message || 'Could not create ticket.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-orange-500/10 p-6 border border-orange-500/30 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-orange-400">
            Support Desk
          </p>
          <h1 className="mt-1 text-2xl font-bold text-white">Create Support Ticket</h1>
          <p className="mt-1 text-sm text-orange-200/75">
            New tickets start with status <span className="font-semibold text-orange-300">Open</span>.
          </p>
        </div>

        <Link
          to="/tickets"
          className="inline-flex items-center justify-center rounded-lg bg-black/70 hover:bg-black px-4 py-2 text-sm font-medium text-orange-300 border border-orange-500/30 transition"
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

      <section className="rounded-2xl bg-orange-500/10 p-6 border border-orange-500/30">
        <form onSubmit={handleSubmit} className="space-y-4 max-w-2xl">
          <div>
            <label htmlFor="ticket-title" className="block text-sm font-medium text-orange-200 mb-1">
              Title
            </label>
            <input
              id="ticket-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Unable to access billing invoice"
              className="w-full rounded-lg bg-black/70 px-3.5 py-2.5 text-sm text-white placeholder-neutral-500 border border-orange-500/30 focus:border-orange-400 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="ticket-description"
              className="block text-sm font-medium text-orange-200 mb-1"
            >
              Description
            </label>
            <textarea
              id="ticket-description"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the issue in detail..."
              className="w-full rounded-lg bg-black/70 px-3.5 py-2.5 text-sm text-white placeholder-neutral-500 border border-orange-500/30 focus:border-orange-400 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="ticket-priority"
                className="block text-sm font-medium text-orange-200 mb-1"
              >
                Priority
              </label>
              <select
                id="ticket-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full rounded-lg bg-black/70 px-3.5 py-2.5 text-sm text-white border border-orange-500/30 focus:border-orange-400 focus:outline-none"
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
                htmlFor="ticket-assignee"
                className="block text-sm font-medium text-orange-200 mb-1"
              >
                Assignee (Optional)
              </label>
              <select
                id="ticket-assignee"
                value={assigneeId}
                onChange={(e) => setAssigneeId(e.target.value)}
                className="w-full rounded-lg bg-black/70 px-3.5 py-2.5 text-sm text-white border border-orange-500/30 focus:border-orange-400 focus:outline-none"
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
          </div>

          <div className="pt-2 flex items-center gap-3">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-orange-600/80 hover:bg-orange-500/90 disabled:opacity-50 px-5 py-2.5 text-sm font-semibold text-white border border-orange-400/40 transition cursor-pointer"
            >
              {submitting ? 'Creating...' : 'Create Ticket'}
            </button>
            <Link
              to="/tickets"
              className="rounded-lg bg-black/70 hover:bg-black px-4 py-2.5 text-sm font-medium text-neutral-300 border border-neutral-800 transition"
            >
              Cancel
            </Link>
          </div>
        </form>
      </section>
    </div>
  );
}
