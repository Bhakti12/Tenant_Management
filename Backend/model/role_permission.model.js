import mongoose from 'mongoose';

const rolePermissionSchema = new mongoose.Schema(
  {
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
    permissionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Permission',
      required: true,
    },
    assigned: {
      type: Number,
      enum: [0, 1],
      default: 0,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

rolePermissionSchema.index(
  { organizationId: 1, userId: 1, permissionId: 1 },
  { unique: true }
);
rolePermissionSchema.index({ organizationId: 1, userId: 1, assigned: 1 });

const RolePermission = mongoose.model('RolePermission', rolePermissionSchema);

export default RolePermission;
