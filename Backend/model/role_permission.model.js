import mongoose from 'mongoose';

const rolePermissionSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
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
  },
  {
    timestamps: {
      createdAt: true,
      updatedAt: false,
    },
  }
);

rolePermissionSchema.index(
  { organizationId: 1, roleId: 1, permissionId: 1 },
  { unique: true }
);

const RolePermission = mongoose.model('RolePermission', rolePermissionSchema);

export default RolePermission;
