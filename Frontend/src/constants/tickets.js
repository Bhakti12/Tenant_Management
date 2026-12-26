export const TICKET_STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'closed'];

export const TICKET_PRIORITY_OPTIONS = ['low', 'medium', 'high', 'urgent'];

export const ALLOWED_STATUS_TRANSITIONS = {
  open: ['in_progress', 'resolved', 'closed'],
  in_progress: ['open', 'resolved', 'closed'],
  resolved: ['open', 'in_progress', 'closed'],
  closed: [],
};

export const STATUS_LABELS = {
  open: 'Open',
  in_progress: 'In Progress',
  resolved: 'Resolved',
  closed: 'Closed',
};

export const STATUS_BADGE_STYLES = {
  open: 'bg-orange-500/20 text-orange-300 border-orange-500/40',
  in_progress: 'bg-amber-500/20 text-amber-200 border-amber-500/40',
  resolved: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
  closed: 'bg-neutral-800 text-neutral-400 border-neutral-700',
};

export const PRIORITY_BADGE_STYLES = {
  low: 'bg-neutral-900 text-neutral-300 border-neutral-700',
  medium: 'bg-orange-500/10 text-orange-200 border-orange-500/30',
  high: 'bg-orange-500/25 text-orange-300 border-orange-500/50',
  urgent: 'bg-red-950/70 text-red-200 border-red-500/50',
};
