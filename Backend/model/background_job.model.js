import mongoose from 'mongoose';

const backgroundJobSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
    },
    ticketId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Ticket',
      required: true,
    },
    type: {
      type: String,
      enum: ['SLA_ALERT'],
      required: true,
      default: 'SLA_ALERT',
    },
    status: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'failed'],
      default: 'pending',
    },
    scheduledAt: {
      type: Date,
      required: true,
    },
    processedAt: {
      type: Date,
      default: null,
    },
    attempts: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

backgroundJobSchema.index({ status: 1, scheduledAt: 1 });
backgroundJobSchema.index({ organizationId: 1, ticketId: 1 });

const BackgroundJob = mongoose.model('BackgroundJob', backgroundJobSchema);

export default BackgroundJob;
