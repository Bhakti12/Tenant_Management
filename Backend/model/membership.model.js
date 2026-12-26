import mongoose from 'mongoose';

const membershipSchema = new mongoose.Schema({
  organizationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: true,
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  roleId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Role',
    required: true,
  },
  groupPermissionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'GroupPermission',
    default: null,
  },
  status: {
    type: String,
    enum: ['active', 'invited', 'removed'],
    default: 'active',
  },
  joinedAt: {
    type: Date,
    default: null,
  },
  sessionVersion: {
    type: Number,
    default: 1,
  },
});

membershipSchema.index({ organizationId: 1, userId: 1 }, { unique: true });
membershipSchema.index({ userId: 1 });

const Membership = mongoose.model('Membership', membershipSchema);

export default Membership;
