import mongoose from 'mongoose';

const ticketSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ['open', 'in_progress', 'resolved', 'closed'],
      default: 'open',
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'urgent'],
      default: 'medium',
    },
    assigneeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    sla: {
      isOverdue: {
        type: Boolean,
        default: false,
      },
      dueAt: {
        type: Date,
        default: null,
      },
      lastActivityAt: {
        type: Date,
        default: null,
      },
    },
    closedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

ticketSchema.index({ organizationId: 1, status: 1, priority: 1 });
ticketSchema.index({ organizationId: 1, assigneeId: 1 });
ticketSchema.index({ organizationId: 1, 'sla.isOverdue': 1, 'sla.dueAt': 1 });

const Ticket = mongoose.model('Ticket', ticketSchema);

export default Ticket;
